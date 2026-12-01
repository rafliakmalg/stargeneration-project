import type { Database } from "@/types/database";

export type UserRole = Database["public"]["Enums"]["enum_user_role"];

export type NavigationItem = {
  href: string;
  label: string;
};

// Menu ditambah seiring halaman fiturnya dibuat.
export const navigationByRole: Record<UserRole, NavigationItem[]> = {
  admin: [
    {
      href: "/admin/dashboard",
      label: "Dashboard",
    },
    {
      href: "/admin/courses",
      label: "Kelas",
    },
    {
      href: "/admin/student-courses",
      label: "Siswa",
    },
    {
      href: "/admin/student-payments",
      label: "Invoice",
    },
    {
      href: "/admin/schedules",
      label: "Jadwal",
    },
    {
      href: "/admin/logbooks",
      label: "Logbook",
    },
    {
      href: "/admin/tutor-payments",
      label: "Bayaran Tutor",
    },
    {
      href: "/admin/logs",
      label: "Audit Log",
    },
  ],
  student: [
    {
      href: "/student/dashboard",
      label: "Dashboard",
    },
    {
      href: "/student/courses",
      label: "Kelas",
    },
    {
      href: "/student/schedules",
      label: "Jadwal",
    },
    {
      href: "/student/logbooks",
      label: "Logbook",
    },
    {
      href: "/student/student-payments",
      label: "Invoice",
    },
  ],
  tutor: [
    {
      href: "/tutor/dashboard",
      label: "Dashboard",
    },
    {
      href: "/tutor/schedules",
      label: "Les",
    },
    {
      href: "/tutor/logbooks",
      label: "Logbook",
    },
    {
      href: "/tutor/tutor-payments",
      label: "Bayaran",
    },
  ],
};

export const homeByRole: Record<UserRole, string> = {
  admin: "/admin/dashboard",
  student: "/student/dashboard",
  tutor: "/tutor/dashboard",
};

export const roleLabels: Record<UserRole, string> = {
  admin: "Admin",
  student: "Siswa",
  tutor: "Tutor",
};
