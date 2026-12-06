import { z } from 'zod';

export const emailSchema = z
  .string()
  .min(1, 'Email is required')
  .email('Please enter a valid email address')
  .max(254, 'Email address is too long')
  .transform((v) => v.toLowerCase().trim());

export const otpSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, 'OTP must be a 6-digit code');

/**
 * Login request schema
 */
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
});

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

export const registerSchema = z.object({
  firstName: z
    .string()
    .min(1, 'First name is required')
    .max(50, 'First name must be at most 50 characters')
    .regex(/^[A-Za-z\s'-]+$/, 'First name contains invalid characters')
    .transform((v) => v.trim()),
  lastName: z
    .string()
    .min(1, 'Last name is required')
    .max(50, 'Last name must be at most 50 characters')
    .regex(/^[A-Za-z\s'-]+$/, 'Last name contains invalid characters')
    .transform((v) => v.trim()),
  email: emailSchema,
  phone: z
    .string()
    .min(7, 'Phone number is too short')
    .max(20, 'Phone number is too long')
    .regex(/^\+?[0-9\s\-().]+$/, 'Phone number contains invalid characters'),
  password: passwordSchema,
  role: z.enum(['user']).optional().default('user'),
});

/**
 * Verify email OTP request schema (completes pending registration)
 */
export const verifyEmailOtpSchema = z.object({
  email: emailSchema,
  otp: otpSchema,
});

/**
 * Resend verification OTP request schema
 */
export const resendVerificationOtpSchema = z.object({
  email: emailSchema,
});

/**
 * Forgot password request schema (triggers password reset OTP)
 */
export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

/**
 * Verify password reset OTP request schema
 */
export const verifyResetOtpSchema = z.object({
  email: emailSchema,
  otp: otpSchema,
});

/**
 * Reset password request schema (verifies OTP and sets new password)
 */
export const resetPasswordSchema = z.object({
  email: emailSchema,
  otp: otpSchema,
  newPassword: passwordSchema,
});

/**
 * Refresh token request schema (empty body, optional)
 */

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type VerifyEmailOtpInput = z.infer<typeof verifyEmailOtpSchema>;
export type ResendVerificationOtpInput = z.infer<typeof resendVerificationOtpSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type VerifyResetOtpInput = z.infer<typeof verifyResetOtpSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;


