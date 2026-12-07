import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import SignupForm from './SignupForm';
import { useAuth } from '../hooks/useAuth';

vi.mock('../hooks/useAuth', () => ({ useAuth: vi.fn() }));

const mockRegister = vi.fn();
const mockUseAuth = vi.mocked(useAuth);

describe('SignupForm', () => {
  beforeEach(() => {
    mockRegister.mockReset();
    mockUseAuth.mockReturnValue({ register: mockRegister, isRegisterLoading: false } as ReturnType<typeof useAuth>);
  });

  it('rejects mismatched passwords before sending a registration request', async () => {
    render(<SignupForm />);
    fireEvent.change(screen.getByLabelText(/first name/i), { target: { value: 'Asha' } });
    fireEvent.change(screen.getByLabelText(/last name/i), { target: { value: 'Rai' } });
    fireEvent.change(screen.getByRole('textbox', { name: /email address/i }), {
      target: { value: 'asha@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/phone number/i), { target: { value: '+9779800000000' } });
    fireEvent.change(screen.getByLabelText(/^create password$/i), { target: { value: 'StrongPass123!' } });
    fireEvent.change(screen.getByLabelText(/confirm password/i), { target: { value: 'DifferentPass123!' } });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText("Passwords don't match")).toBeInTheDocument();
    expect(mockRegister).not.toHaveBeenCalled();
  });

  it('sends the validated public user registration payload and completes signup', async () => {
    mockRegister.mockResolvedValue({ user: { email: 'asha@example.com' } });
    const onSuccess = vi.fn();

    render(<SignupForm onSuccess={onSuccess} />);
    fireEvent.change(screen.getByLabelText(/first name/i), { target: { value: 'Asha' } });
    fireEvent.change(screen.getByLabelText(/last name/i), { target: { value: 'Rai' } });
    fireEvent.change(screen.getByRole('textbox', { name: /email address/i }), {
      target: { value: 'asha@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/phone number/i), { target: { value: '+9779800000000' } });
    fireEvent.change(screen.getByLabelText(/^create password$/i), { target: { value: 'StrongPass123!' } });
    fireEvent.change(screen.getByLabelText(/confirm password/i), { target: { value: 'StrongPass123!' } });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => expect(mockRegister).toHaveBeenCalledWith({
      firstName: 'Asha',
      lastName: 'Rai',
      email: 'asha@example.com',
      phone: '+9779800000000',
      role: 'user',
      password: 'StrongPass123!',
    }));
    expect(onSuccess).toHaveBeenCalledOnce();
  });

  it('surfaces a server rejection without reporting successful signup', async () => {
    mockRegister.mockRejectedValue({ status: 409, data: { message: 'Email is already registered' } });
    const onSuccess = vi.fn();

    render(<SignupForm onSuccess={onSuccess} />);
    fireEvent.change(screen.getByLabelText(/first name/i), { target: { value: 'Asha' } });
    fireEvent.change(screen.getByLabelText(/last name/i), { target: { value: 'Rai' } });
    fireEvent.change(screen.getByRole('textbox', { name: /email address/i }), {
      target: { value: 'asha@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/phone number/i), { target: { value: '+9779800000000' } });
    fireEvent.change(screen.getByLabelText(/^create password$/i), { target: { value: 'StrongPass123!' } });
    fireEvent.change(screen.getByLabelText(/confirm password/i), { target: { value: 'StrongPass123!' } });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Email is already registered');
    expect(onSuccess).not.toHaveBeenCalled();
  });
});
