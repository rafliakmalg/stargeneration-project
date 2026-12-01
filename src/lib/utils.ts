// Helper umum. Nama diawali kata kerja: format…, calculate…, is…
import type { UserRole } from "@/lib/navigation";
import type { Database } from "@/types/database";

const courseModeLabels: Record<Database["public"]["Enums"]["enum_course_mode"], string> = {
  hybrid: "Hybrid",
  offline: "Offline",
  online: "Online",
};

export function formatCourseMode(mode: Database["public"]["Enums"]["enum_course_mode"]): string {
  return courseModeLabels[mode];
}

const rupiahFormatter = new Intl.NumberFormat("id-ID", {
  currency: "IDR",
  maximumFractionDigits: 0,
  style: "currency",
});

export function formatRupiah(amount: number): string {
  return rupiahFormatter.format(amount);
}

const dateWIBFormatter = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

export function formatDateWIB(date: Date | string): string {
  return `${dateWIBFormatter.format(new Date(date))} WIB`;
}

// Pesan dari `raise exception` di fungsi database (kode P0001) sudah ditulis untuk pengguna;
// error lain (constraint, tipe data) berbahasa teknis, jadi diganti pesan umum.
export function formatActionError(error: {
  code: string;
  message: string;
}): string {
  if (error.code === "P0001") {
    return error.message;
  }
  return "Data tidak valid. Periksa kembali isian Anda.";
}

export function isUserRole(value: unknown): value is UserRole {
  return value === "admin" || value === "student" || value === "tutor";
}
