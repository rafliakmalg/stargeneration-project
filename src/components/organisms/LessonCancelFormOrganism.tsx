"use client";

import { useActionState, useState } from "react";
import { AlertAtom } from "@/components/atoms/AlertAtom";
import { ButtonAtom } from "@/components/atoms/ButtonAtom";
import { ButtonLinkAtom } from "@/components/atoms/ButtonLinkAtom";
import { CardAtom } from "@/components/atoms/CardAtom";
import { RadioCardAtom } from "@/components/atoms/RadioCardAtom";
import { TextareaAtom } from "@/components/atoms/TextareaAtom";
import { FormFieldMolecule } from "@/components/molecules/FormFieldMolecule";
import { formatCancellationReason } from "@/lib/utils";
import type { Database } from "@/types/database";

export type LessonCancelFormState = {
  error: string | null;
  note: string;
  reason: string;
};

type LessonCancelFormOrganismProps = {
  cancelHref: string;
  lesson: {
    courseName: string;
    dayLabel: string;
    timeLabel: string;
  };
  onSubmit: (state: LessonCancelFormState, formData: FormData) => Promise<LessonCancelFormState>;
};

// "Tidak ada peserta" hanya dipakai sistem, jadi tidak ditawarkan.
const reasons: Database["public"]["Enums"]["enum_cancellation_reason"][] = [
  "tutor_unavailable",
  "class_agreement",
  "force_majeure",
  "public_holiday",
  "other",
];

export function LessonCancelFormOrganism({
  cancelHref,
  lesson,
  onSubmit,
}: LessonCancelFormOrganismProps) {
  // `attempt` sebagai key agar form dipasang ulang dengan nilai yang baru dikirim setelah gagal.
  const [state, formAction, pending] = useActionState(
    async (previous: LessonCancelFormState & { attempt: number }, formData: FormData) => ({
      ...(await onSubmit(previous, formData)),
      attempt: previous.attempt + 1,
    }),
    {
      attempt: 0,
      error: null,
      note: "",
      reason: "",
    },
  );
  const [reason, setReason] = useState(state.reason);

  return (
    <form
      action={formAction}
      className="flex flex-col gap-6"
      key={state.attempt}
    >
      <CardAtom>
        <p className="text-xs text-cloud-dark">{lesson.dayLabel}</p>
        <p className="text-lg font-bold">{lesson.courseName}</p>
        <p className="text-sm tabular-nums">{lesson.timeLabel} WIB</p>
      </CardAtom>

      <CardAtom>
        <div className="flex flex-col gap-4">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1.5 text-base font-bold">Alasan pembatalan</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {reasons.map((option) => (
                <RadioCardAtom
                  checked={reason === option}
                  key={option}
                  name="reason"
                  onChange={setReason}
                  required
                  value={option}
                >
                  <span className="font-semibold">{formatCancellationReason(option)}</span>
                </RadioCardAtom>
              ))}
            </div>
          </fieldset>
          <FormFieldMolecule
            hint={reason === "other" ? "Wajib diisi untuk alasan Lainnya." : "Opsional. Ditampilkan ke siswa bersama alasannya."}
            htmlFor="note"
            label="Catatan"
          >
            <TextareaAtom
              defaultValue={state.note}
              id="note"
              name="note"
              required={reason === "other"}
            />
          </FormFieldMolecule>
          <p className="text-xs text-cloud-dark">
            Les tidak dihapus: statusnya menjadi Dibatalkan, jam siswa tidak terpotong, dan slot jadwalnya kosong lagi.
          </p>
        </div>
      </CardAtom>

      {state.error && <AlertAtom>{state.error}</AlertAtom>}
      <div className="flex justify-end gap-2">
        <ButtonLinkAtom
          href={cancelHref}
          variant="secondary"
        >
          Kembali
        </ButtonLinkAtom>
        <ButtonAtom
          disabled={pending}
          type="submit"
          variant="danger"
        >
          {pending ? "Memproses…" : "Batalkan les"}
        </ButtonAtom>
      </div>
    </form>
  );
}
