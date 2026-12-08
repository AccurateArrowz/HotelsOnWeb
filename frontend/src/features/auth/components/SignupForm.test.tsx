import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SignupForm from './SignupForm';
import { useAuth } from '../hooks/useAuth';

vi.mock('../hooks/useAuth', () => ({ useAuth: vi.fn() }));
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

const mockRegister = vi.fn();
const mockUseAuth = vi.mocked(useAuth);

describe('SignupForm', () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    mockRegister.mockReset();
    mockNavigate.mockReset();
    mockUseAuth.mockReturnValue({ register: mockRegister, isRegisterLoading: false } as ReturnType<typeof useAuth>);
  });

  it('rejects mismatched passwords before sending a registration request', async () => {
    render(
      <MemoryRouter>
        <SignupForm />
      </MemoryRouter>
    );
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

  it('sends the validated public user registration payload and redirects to verify-email', async () => {
    mockRegister.mockResolvedValue({ email: 'asha@example.com', expiresInSeconds: 600 });
    const onSuccess = vi.fn();

    render(
      <MemoryRouter>
        <SignupForm onSuccess={onSuccess} />
      </MemoryRouter>
    );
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
    expect(mockNavigate).toHaveBeenCalledWith(
      '/verify-email?email=asha%40example.com',
      { state: { email: 'asha@example.com', expiresInSeconds: 600 } }
    );
  });

  it('surfaces a server rejection without reporting successful signup', async () => {
    mockRegister.mockRejectedValue({ status: 409, data: { message: 'Email is already registered' } });
    const onSuccess = vi.fn();

    render(
      <MemoryRouter>
        <SignupForm onSuccess={onSuccess} />
      </MemoryRouter>
    );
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
