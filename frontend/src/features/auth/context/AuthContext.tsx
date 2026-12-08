import { createContext } from 'react';
import type { AuthResponse, OtpChallengeResponse, User } from '@hotelsonweb/shared';

export interface AuthContextValue {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoginLoading: boolean;
  isRegisterLoading: boolean;
  isVerifyEmailLoading: boolean;
  isResendOtpLoading: boolean;
  isRestoringSession: boolean;
  login: (email: string, password: string) => Promise<AuthResponse>;
  register: (userData: any) => Promise<OtpChallengeResponse>;
  verifyEmail: (email: string, otp: string) => Promise<AuthResponse>;
  resendVerificationOtp: (email: string) => Promise<OtpChallengeResponse>;
  logout: () => Promise<void>;
  // TODO: hasPermission is called in RoleBasedComponents but not defined here
  hasPermission?: (permission: string) => boolean;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
