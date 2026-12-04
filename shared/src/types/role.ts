/**
 * User roles constants
 */
export const USER_ROLE = {
  CUSTOMER: 'user',
  ADMIN: 'admin',
} as const;

export type UserRole = (typeof USER_ROLE)[keyof typeof USER_ROLE];


