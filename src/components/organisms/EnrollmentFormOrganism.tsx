"use client";

import { useActionState, useState } from "react";
import { AlertAtom } from "@/components/atoms/AlertAtom";
import { BadgeAtom } from "@/components/atoms/BadgeAtom";
import { ButtonAtom } from "@/components/atoms/ButtonAtom";
import { ButtonLinkAtom } from "@/components/atoms/ButtonLinkAtom";
import { CardAtom } from "@/components/atoms/CardAtom";
import { RadioCardAtom } from "@/components/atoms/RadioCardAtom";
import { formatCourseMode, formatRupiah } from "@/lib/utils";
import type { Database } from "@/types/database";

export type EnrollmentFormState = {
  error: string | null;
  hours: string;
};

type EnrollmentFormOrganismProps = {
  // Alasan kelas tidak bisa didaftari (penuh, sudah terdaftar); tombol daftar dimatikan.
  blockedReason: string | null;
  cancelHref: string;
  course: {
    level: string;
    mode: Database["public"]["Enums"]["enum_course_mode"];
    name: string;
    studentHourlyRate: number;
    tutorName: string;
  };
  // Info tambahan di ringkasan kelas, mis. sisa jam saat perpanjang paket.
  info?: string;
  onSubmit: (state: EnrollmentFormState, formData: FormData) => Promise<EnrollmentFormState>;
  submitLabel: string;
};

const packageHours = [
  "4",
  "8",
  "12",
  "24",
];

export function EnrollmentFormOrganism({
  blockedReason,
  cancelHref,
  course,
  info,
  onSubmit,
  submitLabel,
}: EnrollmentFormOrganismProps) {
  const [state, formAction, pending] = useActionState(onSubmit, {
    error: null,
    hours: "",
  });
  const [hours, setHours] = useState(state.hours);
  const total = hours ? Number(hours) * course.studentHourlyRate : null;

  return (
    <form
      action={formAction}
      className="flex flex-col gap-6"
    >
      <CardAtom>
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            <BadgeAtom tone="navy">{course.level}</BadgeAtom>
            <BadgeAtom tone="muted">{formatCourseMode(course.mode)}</BadgeAtom>
          </div>
          <div>
            <h2 className="text-lg font-bold">{course.name}</h2>
            <p className="text-sm text-cloud-dark">Tutor: {course.tutorName}</p>
          </div>
          <p className="text-sm">
            Tarif
            {" "}
            <span className="font-semibold tabular-nums">{formatRupiah(course.studentHourlyRate)}</span>
            {" "}
            per jam
          </p>
          {info && <p className="text-sm font-semibold">{info}</p>}
        </div>
      </CardAtom>

      <CardAtom>
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-base font-bold">Pilih paket jam</legend>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {packageHours.map((option) => (
              <RadioCardAtom
                checked={hours === option}
                key={option}
                name="hours"
                onChange={setHours}
                required
                value={option}
              >
                <span className="text-lg font-bold">{option} jam</span>
                <span className="text-xs tabular-nums text-cloud-dark">{formatRupiah(Number(option) * course.studentHourlyRate)}</span>
              </RadioCardAtom>
            ))}
          </div>
          <p className="text-xs text-cloud-dark">
            Jam terpotong setiap les selesai. Sisa jam tidak hangus dan bisa ditambah dengan perpanjang paket.
          </p>
        </fieldset>
      </CardAtom>

      <div className="flex flex-col gap-1 rounded-card bg-navy px-5 py-4 text-white">
        <p className="text-sm text-white/75">Total tagihan</p>
        <p className="text-2xl font-bold tabular-nums">{total === null ? "-" : formatRupiah(total)}</p>
        <p className="text-xs text-white/75">Invoice jatuh tempo 7 hari setelah dibuat.</p>
      </div>

      {blockedReason && <AlertAtom>{blockedReason}</AlertAtom>}
      {state.error && <AlertAtom>{state.error}</AlertAtom>}
      <div className="flex justify-end gap-2">
        <ButtonLinkAtom
          href={cancelHref}
          variant="secondary"
        >
          Batal
        </ButtonLinkAtom>
        <ButtonAtom
          disabled={pending || Boolean(blockedReason)}
          type="submit"
        >
          {pending ? "Memproses…" : submitLabel}
        </ButtonAtom>
      </div>
    </form>
  );
}
