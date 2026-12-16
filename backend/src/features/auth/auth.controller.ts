import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { AuthService } from './auth.service';
import { OtpService } from './otp.service';
import { ApiResponseHandler, asyncHandler, AuthenticatedRequest } from '@/common';
import { HttpError } from '@/common/http-error';
import { getSequelize } from '@/config/database';
import { EmailService } from '@/services/email.service';
import {
  AuthResponse,
  ForgotPasswordInput,
  LoginInput,
  OtpChallengeResponse,
  RegisterInput,
  ResendVerificationOtpInput,
  ResetPasswordInput,
  VerifyEmailOtpInput,
  VerifyResetOtpInput,
} from '@hotelsonweb/shared';
import User from '@/features/auth/models/User';
import { OtpPurpose } from '@/features/auth/models/OtpCode';

/**
 * Auth controller for authentication endpoints
 */
const REFRESH_TOKEN_COOKIE_NAME = process.env.REFRESH_TOKEN_COOKIE_NAME || 'refreshToken';
const REFRESH_TOKEN_COOKIE_SAME_SITE = (process.env.REFRESH_TOKEN_COOKIE_SAME_SITE || 'lax') as 'lax' | 'strict' | 'none';
const REFRESH_TOKEN_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days, matches auth.service refresh token expiry

export class AuthController {
  private authService: AuthService;
  private otpService: OtpService;

  constructor() {
    this.authService = new AuthService();
    this.otpService = new OtpService();
  }

  private toAuthUser(user: User): AuthResponse['user'] {
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      isEmailVerified: user.isEmailVerified,
      emailVerifiedAt: user.emailVerifiedAt?.toISOString() ?? null,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
      role: user.role?.name === 'admin' ? 'admin' : 'user',
      managesHotels: (user.hotelOwners?.length ?? 0) > 0,
    };
  }

  private async deliverOtpEmail(
    sendFn: () => Promise<{ success: boolean; error?: string }>,
    email: string,
    otp: string,
    label: string
  ): Promise<void> {
    const result = await sendFn();
    if (!result.success) {
      if (!process.env.RESEND_API_KEY && process.env.NODE_ENV !== 'production') {
        console.warn(`[DEV][AuthController] RESEND_API_KEY missing; ${label} OTP for ${email}: ${otp}`);
        return;
      }
      throw HttpError.internalServerError(`Failed to send ${label} email. Please try again later.`);
    }
  }

  private setRefreshTokenCookie(res: Response, token: string) {
    res.cookie(REFRESH_TOKEN_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: REFRESH_TOKEN_COOKIE_SAME_SITE,
      maxAge: REFRESH_TOKEN_COOKIE_MAX_AGE_MS,
      path: '/',
    });
  }

  private clearRefreshTokenCookie(res: Response) {
    res.clearCookie(REFRESH_TOKEN_COOKIE_NAME, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: REFRESH_TOKEN_COOKIE_SAME_SITE,
      path: '/',
    });
  }

  /**
   * Step 1 of registration: validate input, store pending registration with OTP, and send verification email
   */
  register = asyncHandler(async (req: Request, res: Response) => {
    const { email, password, firstName, lastName, phone, role } = req.body as RegisterInput;

    // Check if user already exists
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      throw HttpError.conflict('Email already registered');
    }

    // Map role string to roleId (user=1) //admin would not be registered from the ui
    const roleMap: Record<string, number> = {
      user: 1,
    };
    const roleId = roleMap[role || 'user'];

    // Hash password before storing in pending OTP payload so plaintext is never persisted
    const passwordHash = await bcrypt.hash(password, 12);

    const { otp, expiresInSeconds } = await this.otpService.issueOtp({
      email,
      purpose: OtpPurpose.EMAIL_VERIFICATION,
      payload: {
        firstName,
        lastName,
        phone: phone ?? null,
        passwordHash,
        roleId,
      },
      enforceCooldown: true,
    });

    await this.deliverOtpEmail(
      () => EmailService.sendVerificationOtpEmail(email, firstName, otp, Math.ceil(expiresInSeconds / 60)),
      email,
      otp,
      'verification'
    );

    return ApiResponseHandler.created<OtpChallengeResponse>(
      res,
      { email, expiresInSeconds },
      'Verification OTP sent to your email'
    );
  });

  /**
   * Step 2 of registration: verify OTP and create the verified user account
   */
  verifyEmail = asyncHandler(async (req: Request, res: Response) => {
    const { email, otp } = req.body as VerifyEmailOtpInput;
    const sequelize = getSequelize();

    const user = await sequelize.transaction(async (transaction) => {
      const otpRecord = await this.otpService.verifyOtp({
        email,
        purpose: OtpPurpose.EMAIL_VERIFICATION,
        otp,
        consume: true,
        transaction,
      });

      const payload = otpRecord.payload;
      if (!payload) {
        throw HttpError.badRequest('Invalid registration state. Please register again.');
      }

      const existingUser = await User.findOne({ where: { email }, transaction });
      if (existingUser) {
        throw HttpError.conflict('Email already registered');
      }

      return User.create(
        {
          email,
          password: payload.passwordHash,
          firstName: payload.firstName,
          lastName: payload.lastName,
          phone: payload.phone,
          roleId: payload.roleId,
          isEmailVerified: true,
          emailVerifiedAt: new Date(),
        },
        { transaction }
      );
    });

    // Generate tokens after verification succeeds
    const accessToken = this.authService.generateToken(user);
    const refreshToken = await this.authService.generateRefreshToken(user.id);
    this.setRefreshTokenCookie(res, refreshToken);

    return ApiResponseHandler.created(
      res,
      {
        user: this.toAuthUser(user),
        accessToken,
      },
      'Email verified and account created successfully'
    );
  });

  /**
   * Resend email verification OTP for a pending registration
   */
  resendVerificationOtp = asyncHandler(async (req: Request, res: Response) => {
    const { email } = req.body as ResendVerificationOtpInput;

    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      throw HttpError.conflict('Email is already registered');
    }

    const payload = await this.otpService.getLatestPendingRegistrationPayload(email);
    if (!payload) {
      throw HttpError.badRequest('No pending registration found for this email. Please register again.');
    }

    const { otp, expiresInSeconds } = await this.otpService.issueOtp({
      email,
      purpose: OtpPurpose.EMAIL_VERIFICATION,
      payload,
      enforceCooldown: true,
    });

    await this.deliverOtpEmail(
      () => EmailService.sendVerificationOtpEmail(email, payload.firstName, otp, Math.ceil(expiresInSeconds / 60)),
      email,
      otp,
      'verification'
    );

    return ApiResponseHandler.success<OtpChallengeResponse>(
      res,
      { email, expiresInSeconds },
      'Verification OTP resent to your email'
    );
  });

  /**
   * Initiate forgot password flow by sending an OTP (anti-enumeration: always returns 200)
   */
  forgotPassword = asyncHandler(async (req: Request, res: Response) => {
    const { email } = req.body as ForgotPasswordInput;
    const genericMessage = 'If an account with that email exists, a password reset OTP has been sent.';

    const user = await User.findOne({ where: { email } });
    if (!user) {
      return ApiResponseHandler.success(res, null, genericMessage);
    }

    const cooldownRemaining = await this.otpService.getRemainingCooldownSeconds(
      email,
      OtpPurpose.PASSWORD_RESET
    );
    if (cooldownRemaining > 0) {
      return ApiResponseHandler.success(res, null, genericMessage);
    }

    const { otp, expiresInSeconds } = await this.otpService.issueOtp({
      email,
      purpose: OtpPurpose.PASSWORD_RESET,
      userId: user.id,
      enforceCooldown: false,
    });

    await this.deliverOtpEmail(
      () => EmailService.sendPasswordResetOtpEmail(email, user.firstName, otp, Math.ceil(expiresInSeconds / 60)),
      email,
      otp,
      'password reset'
    );

    return ApiResponseHandler.success(res, null, genericMessage);
  });

  /**
   * Validate a password reset OTP without consuming it
   */
  verifyResetOtp = asyncHandler(async (req: Request, res: Response) => {
    const { email, otp } = req.body as VerifyResetOtpInput;

    await this.otpService.verifyOtp({
      email,
      purpose: OtpPurpose.PASSWORD_RESET,
      otp,
      consume: false,
    });

    return ApiResponseHandler.success(res, { valid: true }, 'OTP verified');
  });

  /**
   * Reset password using a valid OTP and revoke all active sessions
   */
  resetPassword = asyncHandler(async (req: Request, res: Response) => {
    const { email, otp, newPassword } = req.body as ResetPasswordInput;
    const sequelize = getSequelize();

    const user = await sequelize.transaction(async (transaction) => {
      const otpRecord = await this.otpService.verifyOtp({
        email,
        purpose: OtpPurpose.PASSWORD_RESET,
        otp,
        consume: true,
        transaction,
      });

      const foundUser = otpRecord.userId
        ? await User.findByPk(otpRecord.userId, { transaction })
        : await User.findOne({ where: { email }, transaction });

      if (!foundUser) {
        throw HttpError.notFound('User not found');
      }

      foundUser.password = newPassword;
      if (!foundUser.isEmailVerified) {
        foundUser.isEmailVerified = true;
        foundUser.emailVerifiedAt = new Date();
      }
      await foundUser.save({ transaction });

      return foundUser;
    });

    // Invalidate all existing refresh tokens after password reset
    await this.authService.revokeAllUserTokens(user.id);
    this.clearRefreshTokenCookie(res);

    return ApiResponseHandler.success(
      res,
      null,
      'Password reset successfully. Please log in with your new password.'
    );
  });

  /**
   * Login user
   */
  login = asyncHandler(async (req: Request, res: Response) => {
    const { email, password } = req.body as LoginInput;

    // Load role and ownership together so the auth response needs one user query.
    const user = await User.findOne({
      where: { email },
      include: [
        { association: 'role' },
        { association: 'hotelOwners', attributes: ['id'], required: false },
      ],
    });
    if (!user) {
      throw HttpError.unauthorized('Invalid credentials');
    }

    // Verify password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      throw HttpError.unauthorized('Invalid credentials');
    }

    // Generate tokens
    const accessToken = this.authService.generateToken(user);
    const refreshToken = await this.authService.generateRefreshToken(user.id);
    this.setRefreshTokenCookie(res, refreshToken);
    return ApiResponseHandler.success<AuthResponse>(res, {
      user: this.toAuthUser(user),
      accessToken,
    });
  });

  /**
   * Refresh access token
   */
  refresh = asyncHandler(async (req: Request, res: Response) => {
    const refreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE_NAME] || req.body?.refreshToken;

    if (!refreshToken) {
      throw HttpError.badRequest('Refresh token required');
    }

    // Verify refresh token
    const decoded = await this.authService.verifyRefreshToken(refreshToken);

    // Get user
    const user = await User.findByPk(decoded.userId, {
      include: [
        { association: 'role' },
        { association: 'hotelOwners', attributes: ['id'], required: false },
      ],
    });
    if (!user) {
      throw HttpError.unauthorized('User not found');
    }

    // Generate new access token
    const newAccessToken = this.authService.generateToken(user);

    return ApiResponseHandler.success<AuthResponse>(res, {
      user: this.toAuthUser(user),
      accessToken: newAccessToken,
    });
  });

  /**
   * Logout user
   */
  logout = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const refreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE_NAME] || req.body?.refreshToken;

    if (refreshToken) {
      await this.authService.revokeRefreshToken(refreshToken);
    }

    this.clearRefreshTokenCookie(res);

    return ApiResponseHandler.success(res, null, 'Logged out successfully');
  });

  /**
   * Logout from all devices
   */
  logoutAll = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.userId) {
      throw HttpError.unauthorized();
    }

    await this.authService.revokeAllUserTokens(req.userId);

    return ApiResponseHandler.success(res, null, 'Logged out from all devices');
  });

  /**
   * Get current user profile
   */
  getProfile = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.userId) {
      throw HttpError.unauthorized();
    }

    const user = await User.findByPk(req.userId, {
      include: [{ association: 'role' }],
    });

    if (!user) {
      throw HttpError.notFound('User not found');
    }

    return ApiResponseHandler.success(res, {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      isEmailVerified: user.isEmailVerified,
      role: user.role?.name || 'user',
    });
  });
}
