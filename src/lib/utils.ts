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

// Kolom date (mis. due_date) tanpa jam; dibaca sebagai tanggal kalender WIB.
const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeZone: "Asia/Jakarta",
});

export function formatDate(date: string): string {
  return dateFormatter.format(new Date(`${date}T00:00:00+07:00`));
}

// Tanggal WIB dalam format YYYY-MM-DD, untuk <input type="date"> dan perbandingan tanggal.
export function formatDateInputWIB(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
  }).format(date);
}

const paymentMethodLabels: Record<Database["public"]["Enums"]["enum_payment_method"], string> = {
  cash: "Tunai",
  transfer: "Transfer",
};

export function formatPaymentMethod(method: Database["public"]["Enums"]["enum_payment_method"]): string {
  return paymentMethodLabels[method];
}

const paymentStatusLabels: Record<Database["public"]["Enums"]["enum_payment_status"], string> = {
  paid: "Lunas",
  pending_verification: "Menunggu verifikasi",
  unpaid: "Belum dibayar",
  void: "Void",
};

export function formatPaymentStatus(status: Database["public"]["Enums"]["enum_payment_status"]): string {
  return paymentStatusLabels[status];
}

// Alasan admin saat menolak bukti: catatan terakhir yang mengembalikan status ke `unpaid`.
export function formatRejectionNote(statusHistory: unknown): string | null {
  if (!Array.isArray(statusHistory)) {
    return null;
  }
  for (let index = statusHistory.length - 1; index >= 0; index--) {
    const entry = statusHistory[index] as {
      note?: string | null;
      status?: string;
    };
    if (entry.status === "unpaid" && entry.note) {
      return entry.note;
    }
  }
  return null;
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

// "Lewat jatuh tempo" tidak disimpan: belum dibayar dan jatuh tempo sebelum hari ini (WIB).
export function isInvoiceOverdue(
  dueDate: string,
  status: Database["public"]["Enums"]["enum_payment_status"],
): boolean {
  return status === "unpaid" && dueDate < formatDateInputWIB(new Date());
}

export function isUserRole(value: unknown): value is UserRole {
  return value === "admin" || value === "student" || value === "tutor";
}
