// Helper umum. Nama diawali kata kerja: format…, calculate…, is…
import type { LessonItem } from "@/components/organisms/LessonListOrganism";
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

const dayWIBFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  timeZone: "Asia/Jakarta",
  weekday: "long",
  year: "numeric",
});

export function formatDayWIB(date: Date | string): string {
  return dayWIBFormatter.format(new Date(date));
}

const timeWIBFormatter = new Intl.DateTimeFormat("id-ID", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

export function formatTimeWIB(date: Date | string): string {
  return timeWIBFormatter.format(new Date(date));
}

// Jam WIB dalam format HH:MM, untuk <input type="time">.
export function formatTimeInputWIB(date: Date | string): string {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    hour12: false,
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date(date));
}

// Jam selesai dari jam mulai "HH:MM" + durasi (jam), mis. "20.30" atau "00.30 (besok)".
export function formatEndTime(startTime: string, duration: string): string | null {
  const [hours, minutes] = startTime.split(":").map(Number);
  if (!startTime || Number.isNaN(hours) || Number.isNaN(minutes) || !duration) {
    return null;
  }
  const total = hours * 60 + minutes + Number(duration) * 60;
  const endHours = Math.floor(total / 60);
  const endMinutes = String(total % 60).padStart(2, "0");
  return endHours >= 24
    ? `${String(endHours - 24).padStart(2, "0")}.${endMinutes} (besok)`
    : `${String(endHours).padStart(2, "0")}.${endMinutes}`;
}

export function formatHours(hours: number): string {
  return `${hours.toLocaleString("id-ID")} jam`;
}

const scheduleStatusLabels: Record<Database["public"]["Enums"]["enum_schedule_status"], string> = {
  cancelled: "Dibatalkan",
  completed: "Selesai",
  ongoing: "Berlangsung",
  scheduled: "Terjadwal",
};

export function formatScheduleStatus(status: Database["public"]["Enums"]["enum_schedule_status"]): string {
  return scheduleStatusLabels[status];
}

const logbookStatusLabels: Record<Database["public"]["Enums"]["enum_logbook_status"], string> = {
  approved: "Approved",
  draft: "Draft",
  revision: "Perlu revisi",
  submitted: "Menunggu review",
};

export function formatLogbookStatus(status: Database["public"]["Enums"]["enum_logbook_status"]): string {
  return logbookStatusLabels[status];
}

const monthFormatter = new Intl.DateTimeFormat("id-ID", {
  month: "long",
  timeZone: "Asia/Jakarta",
  year: "numeric",
});

// Kolom logbooks.month selalu tanggal 1, mis. "2026-11-01" → "November 2026".
export function formatMonth(month: string): string {
  return monthFormatter.format(new Date(`${month}T00:00:00+07:00`));
}

const cancellationReasonLabels: Record<Database["public"]["Enums"]["enum_cancellation_reason"], string> = {
  class_agreement: "Permintaan atau kesepakatan kelas",
  force_majeure: "Force majeure (cuaca, bencana, listrik)",
  no_participants: "Tidak ada peserta",
  other: "Lainnya",
  public_holiday: "Libur nasional",
  tutor_unavailable: "Tutor berhalangan",
};

export function formatCancellationReason(reason: Database["public"]["Enums"]["enum_cancellation_reason"]): string {
  return cancellationReasonLabels[reason];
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

// Satu baris jadwal → item tampilan LessonListOrganism. Tombol hanya bila `canManage`
// (tutor kelas); Mulai/Selesai hanya untuk tutor les itu sendiri.
export function formatLessonItem({
  canManage,
  courseName,
  now,
  participantNames,
  schedule,
  userId,
}: {
  canManage: boolean;
  courseName: string;
  now: Date;
  participantNames: string[];
  schedule: {
    cancellation_reason: Database["public"]["Enums"]["enum_cancellation_reason"] | null;
    duration_hours: number | null;
    ends_at: string;
    id: string;
    starts_at: string;
    status: Database["public"]["Enums"]["enum_schedule_status"];
    status_history: unknown;
    tutor_id: string;
  };
  userId: string;
}): LessonItem {
  const isOwn = canManage && schedule.tutor_id === userId;
  const isUpcoming = canManage && schedule.status === "scheduled" && now < new Date(schedule.starts_at);

  let detail: string | null = null;
  if (schedule.status === "cancelled" && schedule.cancellation_reason) {
    const history = Array.isArray(schedule.status_history) ? schedule.status_history : [];
    const note = (history.at(-1) as { note?: string | null } | undefined)?.note;
    detail = [formatCancellationReason(schedule.cancellation_reason), note].filter(Boolean).join(": ");
  } else if (schedule.status === "completed") {
    detail = participantNames.length > 0 ? `Peserta: ${participantNames.join(", ")}` : "Tanpa peserta";
  } else if (canManage && !isOwn) {
    detail = "Diajar tutor pengganti";
  }

  return {
    canCancel: isUpcoming,
    canEdit: isUpcoming,
    canFinish: isOwn && schedule.status === "ongoing" && isScheduleFinishOpen(now, schedule.ends_at),
    canStart: isOwn && schedule.status === "scheduled" && isScheduleStartOpen(now, schedule.starts_at),
    courseName,
    dayLabel: formatDayWIB(schedule.starts_at),
    detail,
    durationLabel: formatHours(schedule.duration_hours ?? 0),
    id: schedule.id,
    isMissed: schedule.status === "scheduled" && isScheduleMissed(now, schedule.starts_at),
    status: schedule.status,
    timeLabel: `${formatTimeWIB(schedule.starts_at)}–${formatTimeWIB(schedule.ends_at)}`,
  };
}

const thirtyMinutes = 30 * 60 * 1000;

// Jendela tombol Mulai: 30 menit sebelum sampai 30 menit sesudah jam mulai.
// Hanya untuk menampilkan tombol; database tetap menolak di luar jendela.
export function isScheduleStartOpen(now: Date, startsAt: string): boolean {
  const start = new Date(startsAt).getTime();
  return now.getTime() >= start - thirtyMinutes && now.getTime() <= start + thirtyMinutes;
}

// Jendela tombol Selesai (tutor): 30 menit sebelum sampai 30 menit sesudah jam selesai.
export function isScheduleFinishOpen(now: Date, endsAt: string): boolean {
  const end = new Date(endsAt).getTime();
  return now.getTime() >= end - thirtyMinutes && now.getTime() <= end + thirtyMinutes;
}

// "Terlewat" tidak disimpan: masih terjadwal padahal jendela Mulai sudah lewat.
export function isScheduleMissed(now: Date, startsAt: string): boolean {
  return now.getTime() > new Date(startsAt).getTime() + thirtyMinutes;
}

export function isUserRole(value: unknown): value is UserRole {
  return value === "admin" || value === "student" || value === "tutor";
}

// Proyeksi peserta sebuah les: sisa jam tiap siswa dikurangi les-les terjadwal sebelumnya
// (urut waktu, hanya bila jamnya cukup), lalu dibandingkan dengan durasi les ini.
// Aturannya sama dengan pemotongan saat les selesai; hanya perkiraan, database tetap yang memutuskan.
export function calculateLessonProjection({
  durationHours,
  lessons,
  startsAt,
  students,
}: {
  durationHours: number;
  lessons: {
    durationHours: number;
    startsAt: string;
  }[];
  startsAt: string;
  students: {
    name: string;
    remainingHours: number;
  }[];
}): {
  isParticipant: boolean;
  name: string;
  remainingHours: number;
}[] {
  const earlierLessons = lessons
    .filter((lesson) => lesson.startsAt < startsAt)
    .toSorted((first, second) => first.startsAt.localeCompare(second.startsAt));
  return students.map((student) => {
    let remainingHours = student.remainingHours;
    for (const lesson of earlierLessons) {
      if (remainingHours >= lesson.durationHours) {
        remainingHours -= lesson.durationHours;
      }
    }
    return {
      isParticipant: remainingHours >= durationHours,
      name: student.name,
      remainingHours,
    };
  });
}

const logRefLabels: Record<string, string> = {
  courses: "Kelas",
  documents: "Dokumen",
  logbook_item_notes: "Catatan pribadi logbook",
  logbook_items: "Entri logbook",
  logbooks: "Logbook",
  schedules: "Les",
  student_courses: "Pendaftaran",
  student_payments: "Invoice siswa",
  student_schedules: "Pemotongan jam",
  tutor_earnings: "Bayaran per les",
  tutor_payments: "Tagihan tutor",
  users: "Pengguna",
};

// Nama tabel di log → label tampilan; tabel yang tidak dikenal ditampilkan apa adanya.
export function formatLogRef(ref: string): string {
  return logRefLabels[ref] ?? ref;
}

// Kolom jejak yang berubah di setiap update, jadi tidak perlu ditampilkan sebagai perubahan.
const ignoredLogKeys = new Set([
  "created_at",
  "created_by_id",
  "status_history",
  "updated_at",
  "updated_by_id",
]);

function formatLogValue(value: unknown): string {
  if (value === null || value === undefined || value === "") {
    return "–";
  }
  const text = typeof value === "string" ? value : JSON.stringify(value);
  return text.length > 60 ? `${text.slice(0, 57)}…` : text;
}

// Ringkasan perubahan satu baris log, mis. ["status: unpaid → paid"].
export function formatLogChanges(before: unknown, after: unknown): string[] {
  const beforeRow = (before ?? {}) as Record<string, unknown>;
  const afterRow = (after ?? {}) as Record<string, unknown>;
  return Object.keys({
    ...beforeRow,
    ...afterRow,
  })
    .filter((key) => !ignoredLogKeys.has(key))
    .filter((key) => JSON.stringify(beforeRow[key]) !== JSON.stringify(afterRow[key]))
    .sort()
    .map((key) => `${key}: ${formatLogValue(beforeRow[key])} → ${formatLogValue(afterRow[key])}`);
}
