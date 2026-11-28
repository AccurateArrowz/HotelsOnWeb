/**
 * User roles constants
 */
export const USER_ROLE = {
  CUSTOMER: 'user',
  ADMIN: 'admin',
  OWNER: 'owner',
  MANAGER: 'manager',
  RECEPTIONIST: 'receptionist',
} as const;

export type UserRole = (typeof USER_ROLE)[keyof typeof USER_ROLE];


