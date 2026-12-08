import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import VerifyEmailPage from './VerifyEmailPage';
import { useAuth } from '../hooks/useAuth';

vi.mock('../hooks/useAuth', () => ({ useAuth: vi.fn() }));
vi.mock('@shared/utils/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

const mockVerifyEmail = vi.fn();
const mockResendOtp = vi.fn();
const mockUseAuth = vi.mocked(useAuth);

describe('VerifyEmailPage', () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    mockVerifyEmail.mockReset();
    mockResendOtp.mockReset();
    mockNavigate.mockReset();
    mockUseAuth.mockReturnValue({
      verifyEmail: mockVerifyEmail,
      resendVerificationOtp: mockResendOtp,
      isVerifyEmailLoading: false,
      isResendOtpLoading: false,
    } as unknown as ReturnType<typeof useAuth>);
  });

  it('validates that OTP must be 6 digits before submitting', async () => {
    render(
      <MemoryRouter initialEntries={['/verify-email?email=asha@example.com']}>
        <VerifyEmailPage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/6-digit verification code/i), {
      target: { value: '123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /verify & create account/i }));

    expect(await screen.findByText(/otp must be a 6-digit code/i)).toBeInTheDocument();
    expect(mockVerifyEmail).not.toHaveBeenCalled();
  });

  it('verifies OTP and navigates home on success', async () => {
    mockVerifyEmail.mockResolvedValue({ user: { email: 'asha@example.com' }, accessToken: 'tok' });

    render(
      <MemoryRouter initialEntries={['/verify-email?email=asha@example.com']}>
        <VerifyEmailPage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/6-digit verification code/i), {
      target: { value: '123456' },
    });
    fireEvent.click(screen.getByRole('button', { name: /verify & create account/i }));

    await waitFor(() => expect(mockVerifyEmail).toHaveBeenCalledWith('asha@example.com', '123456'));
    expect(mockNavigate).toHaveBeenCalledWith('/', { replace: true });
  });

  it('surfaces server error when OTP verification fails', async () => {
    mockVerifyEmail.mockRejectedValue({ status: 400, data: { message: 'Invalid or expired OTP' } });

    render(
      <MemoryRouter initialEntries={['/verify-email?email=asha@example.com']}>
        <VerifyEmailPage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/6-digit verification code/i), {
      target: { value: '999999' },
    });
    fireEvent.click(screen.getByRole('button', { name: /verify & create account/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid or expired OTP');
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('allows resending OTP when no cooldown is active', async () => {
    mockResendOtp.mockResolvedValue({ email: 'asha@example.com', expiresInSeconds: 600 });

    render(
      <MemoryRouter initialEntries={['/verify-email']}>
        <VerifyEmailPage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'asha@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: /resend code/i }));

    await waitFor(() => expect(mockResendOtp).toHaveBeenCalledWith('asha@example.com'));
    expect(await screen.findByRole('status')).toHaveTextContent(/new 6-digit verification code/i);
  });
});
