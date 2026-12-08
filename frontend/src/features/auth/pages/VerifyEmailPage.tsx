import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { verifyEmailOtpSchema, type VerifyEmailOtpInput } from '@hotelsonweb/shared';
import { useAuth } from '../hooks/useAuth';
import { getAuthErrorMessage } from '../getAuthErrorMessage';
import Spinner from '@shared/components/Spinner';
import { toast } from '@shared/utils/toast';
import '../components/authForms.css';

interface VerifyEmailLocationState {
  email?: string;
  expiresInSeconds?: number;
}

const RESEND_COOLDOWN_SECONDS = 60;

const VerifyEmailPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { verifyEmail, resendVerificationOtp, isVerifyEmailLoading, isResendOtpLoading } = useAuth();

  const locationState = (location.state as VerifyEmailLocationState | null) ?? null;
  const initialEmail = (locationState?.email || searchParams.get('email') || '').trim().toLowerCase();

  const [cooldown, setCooldown] = useState<number>(initialEmail ? RESEND_COOLDOWN_SECONDS : 0);
  const [resendMessage, setResendMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<VerifyEmailOtpInput>({
    resolver: zodResolver(verifyEmailOtpSchema),
    mode: 'onTouched',
    defaultValues: {
      email: initialEmail,
      otp: '',
    },
  });

  const currentEmail = watch('email');

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const onSubmit = async (data: VerifyEmailOtpInput) => {
    setResendMessage(null);
    try {
      await verifyEmail(data.email, data.otp);
      toast.success('Email verified! Your account has been created.');
      navigate('/', { replace: true });
    } catch (err: any) {
      const message = getAuthErrorMessage(
        err,
        'Invalid or expired verification code. Please try again.'
      );
      setError('root.serverError', { message });
    }
  };

  const handleResend = async () => {
    clearErrors('root.serverError');
    setResendMessage(null);

    const trimmedEmail = currentEmail?.trim();
    if (!trimmedEmail) {
      setError('email', { message: 'Email is required to resend the verification code' });
      return;
    }

    try {
      await resendVerificationOtp(trimmedEmail);
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setResendMessage('A new 6-digit verification code has been sent to your email.');
    } catch (err: any) {
      const retryAfter = err?.data?.details?.retryAfterSeconds;
      if (typeof retryAfter === 'number' && retryAfter > 0) {
        setCooldown(retryAfter);
      }
      const message = getAuthErrorMessage(
        err,
        'Failed to resend verification code. Please try again.'
      );
      setError('root.serverError', { message });
    }
  };

  return (
    <div className="verify-email-page">
      <div className="verify-email-card">
        <div className="form-header-container">
          <h1 className="form-title" style={{ marginBottom: '0.35rem' }}>
            Verify Your Email
          </h1>
          <p className="verify-email-subtitle">
            {initialEmail
              ? `We sent a 6-digit verification code to ${initialEmail}. Enter it below to complete your registration.`
              : 'Enter your email address and the 6-digit verification code sent to your inbox.'}
          </p>
        </div>

        {errors.root?.serverError && (
          <div className="error-message" role="alert">
            {errors.root.serverError.message}
          </div>
        )}

        {resendMessage && (
          <div className="verify-success-message" role="status">
            {resendMessage}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="auth-form" style={{ padding: 0 }} noValidate>
          <div className="form-group">
            <label htmlFor="verify-email">Email Address</label>
            <input
              id="verify-email"
              type="email"
              placeholder="Enter your email address"
              autoComplete="email"
              aria-required="true"
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? 'verify-email-error' : undefined}
              {...register('email')}
            />
            {errors.email && (
              <p id="verify-email-error" className="field-error" role="alert">
                {errors.email.message}
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="verify-otp">6-Digit Verification Code</label>
            <input
              id="verify-otp"
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="000000"
              autoComplete="one-time-code"
              className="otp-code-input"
              aria-required="true"
              aria-invalid={!!errors.otp}
              aria-describedby={errors.otp ? 'verify-otp-error' : undefined}
              {...register('otp')}
            />
            {errors.otp && (
              <p id="verify-otp-error" className="field-error" role="alert">
                {errors.otp.message}
              </p>
            )}
          </div>

          <div className="form-actions">
            <button
              type="submit"
              className="primary-button"
              disabled={isVerifyEmailLoading}
            >
              {isVerifyEmailLoading ? (
                <div className="flex items-center justify-center gap-2">
                  <Spinner size="small" />
                  <span>Verifying...</span>
                </div>
              ) : (
                'Verify & Create Account'
              )}
            </button>
          </div>
        </form>

        <div className="verify-resend-container">
          <span>Didn&apos;t receive the code?</span>
          <button
            type="button"
            className="link-button"
            onClick={handleResend}
            disabled={cooldown > 0 || isResendOtpLoading}
          >
            {isResendOtpLoading
              ? 'Sending...'
              : cooldown > 0
                ? `Resend code in ${cooldown}s`
                : 'Resend code'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default VerifyEmailPage;
