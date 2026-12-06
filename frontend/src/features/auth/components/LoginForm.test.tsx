import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import LoginForm from './LoginForm';
import { useAuth } from '../hooks/useAuth';

vi.mock('../hooks/useAuth', () => ({ useAuth: vi.fn() }));

const mockLogin = vi.fn();
const mockUseAuth = vi.mocked(useAuth);

describe('LoginForm', () => {
  beforeEach(() => {
    mockLogin.mockReset();
    mockUseAuth.mockReturnValue({ login: mockLogin, isLoginLoading: false } as ReturnType<typeof useAuth>);
  });

  it('submits valid credentials and completes the login flow', async () => {
    mockLogin.mockResolvedValue({ user: { email: 'guest@example.com' } });
    const onSuccess = vi.fn();

    render(<LoginForm onSuccess={onSuccess} />);
    fireEvent.change(screen.getByRole('textbox', { name: /email address/i }), {
      target: { value: 'guest@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'correct-horse-battery' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));

    await waitFor(() => expect(mockLogin).toHaveBeenCalledWith('guest@example.com', 'correct-horse-battery'));
    expect(onSuccess).toHaveBeenCalledOnce();
  });

  it('does not call the auth flow with invalid credentials', async () => {
    render(<LoginForm />);
    fireEvent.change(screen.getByRole('textbox', { name: /email address/i }), {
      target: { value: 'not-an-email' },
    });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));

    expect(await screen.findAllByRole('alert')).toHaveLength(2);
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it('shows a safe error and keeps the user in the form when login fails', async () => {
    mockLogin.mockRejectedValue({ status: 401, data: { message: 'Invalid email or password' } });
    const onSuccess = vi.fn();

    render(<LoginForm onSuccess={onSuccess} />);
    fireEvent.change(screen.getByRole('textbox', { name: /email address/i }), {
      target: { value: 'guest@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'wrong-password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(onSuccess).not.toHaveBeenCalled();
  });
});
