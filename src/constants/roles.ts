export const USER_ROLES = {
  USER: "user",
  OPERATOR: "operator",
  ADMIN: "admin",
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];
