// Per-role sidebar menu (admin / tutor / student). Filled in later.
export type UserRole = "admin" | "tutor" | "student";

export type NavigationItem = {
  href: string;
  label: string;
};

export const navigationByRole: Record<UserRole, NavigationItem[]> = {
  admin: [],
  student: [],
  tutor: [],
};
