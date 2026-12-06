import { Router } from 'express';
import { AuthController } from './auth.controller';
import { authenticateToken } from '@/middleware/auth.middleware';
import { validate } from '@/middleware/validate.middleware';
import {
  ForgotPasswordSchema,
  loginSchema,
  registerSchema,
  ResendVerificationOtpSchema,
  ResetPasswordSchema,
  VerifyEmailOtpSchema,
  VerifyResetOtpSchema,
} from '@hotelsonweb/shared';

const router = Router();
const authController = new AuthController();

router.post('/register', validate({ body: registerSchema }), authController.register);
router.post('/verify-email', validate({ body: VerifyEmailOtpSchema }), authController.verifyEmail);
router.post('/resend-verification-otp', validate({ body: ResendVerificationOtpSchema }), authController.resendVerificationOtp);

router.post('/forgot-password', validate({ body: ForgotPasswordSchema }), authController.forgotPassword);
router.post('/verify-reset-otp', validate({ body: VerifyResetOtpSchema }), authController.verifyResetOtp);
router.post('/reset-password', validate({ body: ResetPasswordSchema }), authController.resetPassword);

router.post('/login', validate({ body: loginSchema }), authController.login);

router.post('/refresh', authController.refresh);

router.post('/logout', authenticateToken, authController.logout);

router.post('/logout-all', authenticateToken, authController.logoutAll);

router.get('/profile', authenticateToken, authController.getProfile);

export default router;