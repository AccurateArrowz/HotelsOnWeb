
export type UserRole = "user" | "admin";

export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  isEmailVerified?: boolean;
  emailVerifiedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  role: UserRole;
  managesHotels: boolean;
}

export type AuthResponse = {
  user: User;
  accessToken: string;
};

export interface OtpChallengeResponse {
  email: string;
  expiresInSeconds: number;
}
