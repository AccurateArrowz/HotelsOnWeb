import { baseApi } from '@app/store/baseApi';
import {
  type SignupFormValues,
} from '../schemas/signupForm.schema';
import type {
  AuthResponse,
  OtpChallengeResponse,
  ResendVerificationOtpInput,
  VerifyEmailOtpInput,
} from '@hotelsonweb/shared';

interface LoginRequest {
  email: string;
  password: string;
}

type SignupRequest = Omit<SignupFormValues, "confirmPassword">

interface ProfileResponse {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  isEmailVerified?: boolean;
  role: string;
}

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation<AuthResponse, LoginRequest>({
      query: (body) => ({
        url: '/auth/login',
        method: 'POST',
        body,
      }),
      transformResponse: (response: { data: AuthResponse }) => response.data,
    }),
    register: builder.mutation<OtpChallengeResponse, SignupRequest>({
      query: (body) => ({
        url: '/auth/register',
        method: 'POST',
        body,
      }),
      transformResponse: (response: { data: OtpChallengeResponse }) => response.data,
    }),
    verifyEmail: builder.mutation<AuthResponse, VerifyEmailOtpInput>({
      query: (body) => ({
        url: '/auth/verify-email',
        method: 'POST',
        body,
      }),
      transformResponse: (response: { data: AuthResponse }) => response.data,
    }),
    resendVerificationOtp: builder.mutation<OtpChallengeResponse, ResendVerificationOtpInput>({
      query: (body) => ({
        url: '/auth/resend-verification-otp',
        method: 'POST',
        body,
      }),
      transformResponse: (response: { data: OtpChallengeResponse }) => response.data,
    }),
    refresh: builder.mutation<AuthResponse, void>({
      query: () => ({
        url: '/auth/refresh',
        method: 'POST',
      }),
      transformResponse: (response: { data: AuthResponse }) => response.data,
    }),
    getProfile: builder.mutation<ProfileResponse, void>({
      query: () => ({
        url: '/auth/profile',
        method: 'GET',
      }),
      transformResponse: (response: { data: ProfileResponse }) => response.data,
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useVerifyEmailMutation,
  useResendVerificationOtpMutation,
  useRefreshMutation,
  useGetProfileMutation,
} = authApi;
