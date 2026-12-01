// Helper umum. Nama diawali kata kerja: format…, calculate…, is…
import type { UserRole } from "@/lib/navigation";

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

export function isUserRole(value: unknown): value is UserRole {
  return value === "admin" || value === "student" || value === "tutor";
}
