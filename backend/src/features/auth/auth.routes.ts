import { Router } from 'express';
import { AuthController } from './auth.controller';
import { authenticateToken } from '@/middleware/auth.middleware';
import { validate } from '@/middleware/validate.middleware';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resendVerificationOtpSchema,
  resetPasswordSchema,
  verifyEmailOtpSchema,
  verifyResetOtpSchema,
} from '@hotelsonweb/shared';

const router = Router();
const authController = new AuthController();

router.post('/register', validate({ body: registerSchema }), authController.register);
router.post('/verify-email', validate({ body: verifyEmailOtpSchema }), authController.verifyEmail);
router.post('/resend-verification-otp', validate({ body: resendVerificationOtpSchema }), authController.resendVerificationOtp);

router.post('/forgot-password', validate({ body: forgotPasswordSchema }), authController.forgotPassword);
router.post('/verify-reset-otp', validate({ body: verifyResetOtpSchema }), authController.verifyResetOtp);
router.post('/reset-password', validate({ body: resetPasswordSchema }), authController.resetPassword);

router.post('/login', validate({ body: loginSchema }), authController.login);

router.post('/refresh', authController.refresh);

router.post('/logout', authenticateToken, authController.logout);

router.post('/logout-all', authenticateToken, authController.logoutAll);

router.get('/profile', authenticateToken, authController.getProfile);

export default router;
