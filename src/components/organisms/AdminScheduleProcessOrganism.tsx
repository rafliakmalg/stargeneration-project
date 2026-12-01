"use client";

import { useActionState, useState } from "react";
import { AlertAtom } from "@/components/atoms/AlertAtom";
import { ButtonAtom } from "@/components/atoms/ButtonAtom";
import { ButtonLinkAtom } from "@/components/atoms/ButtonLinkAtom";
import { CardAtom } from "@/components/atoms/CardAtom";
import { InputAtom } from "@/components/atoms/InputAtom";
import { RadioCardAtom } from "@/components/atoms/RadioCardAtom";
import { SelectAtom } from "@/components/atoms/SelectAtom";
import { TextareaAtom } from "@/components/atoms/TextareaAtom";
import { FormFieldMolecule } from "@/components/molecules/FormFieldMolecule";
import { StatusHistoryMolecule } from "@/components/molecules/StatusHistoryMolecule";
import { formatCancellationReason, formatEndTime } from "@/lib/utils";
import type { Database } from "@/types/database";

export type AdminScheduleAction = "cancel" | "change_tutor" | "complete" | "reschedule";

export type AdminScheduleProcessValues = {
  date: string;
  duration: string;
  note: string;
  reason: string;
  startTime: string;
  tutorId: string;
};

export type AdminScheduleProcessState = {
  error: string | null;
  values: AdminScheduleProcessValues;
};

type AdminScheduleProcessOrganismProps = {
  // Aksi yang diterima database untuk keadaan les saat ini; kosong = hanya dilihat.
  actions: AdminScheduleAction[];
  cancelHref: string;
  history: {
    actorName: string;
    at: string;
    label: string;
    note: string | null;
  }[];
  initialValues: AdminScheduleProcessValues;
  lesson: {
    courseName: string;
    dayLabel: string;
    detail: string | null;
    statusLabel: string;
    timeLabel: string;
    tutorName: string;
  };
  minDate: string;
  onSubmit: (state: AdminScheduleProcessState, formData: FormData) => Promise<AdminScheduleProcessState>;
  tutors: {
    id: string;
    name: string;
  }[];
};

const actionTexts: Record<AdminScheduleAction, {
  description: string;
  label: string;
}> = {
  cancel: {
    description: "Jam siswa tidak terpotong (atau dikembalikan), tutor tidak dibayar, les tidak masuk logbook.",
    label: "Batalkan les",
  },
  change_tutor: {
    description: "Les tetap terjadi; bayaran dan entri logbook menjadi milik tutor pengganti.",
    label: "Ganti tutor",
  },
  complete: {
    description: "Les benar terjadi walau tidak ditekan Mulai: jam siswa dipotong dan tutor dibayar.",
    label: "Tandai terlaksana",
  },
  reschedule: {
    description: "Ubah waktu, durasi, atau tutor selama les belum dimulai.",
    label: "Ubah les",
  },
};

const durations = [
  "1",
  "1.5",
  "2",
  "2.5",
  "3",
];

// "Tidak ada peserta" hanya dipakai sistem.
const reasons: Database["public"]["Enums"]["enum_cancellation_reason"][] = [
  "tutor_unavailable",
  "class_agreement",
  "force_majeure",
  "public_holiday",
  "other",
];

export function AdminScheduleProcessOrganism({
  actions,
  cancelHref,
  history,
  initialValues,
  lesson,
  minDate,
  onSubmit,
  tutors,
}: AdminScheduleProcessOrganismProps) {
  // `attempt` sebagai key agar form dipasang ulang dengan nilai yang baru dikirim setelah gagal.
  const [state, formAction, pending] = useActionState(
    async (previous: AdminScheduleProcessState & { attempt: number }, formData: FormData) => ({
      ...(await onSubmit(previous, formData)),
      attempt: previous.attempt + 1,
    }),
    {
      attempt: 0,
      error: null,
      values: initialValues,
    },
  );
  const [selectedAction, setSelectedAction] = useState<AdminScheduleAction | undefined>(actions[0]);
  const [startTime, setStartTime] = useState(initialValues.startTime);
  const [duration, setDuration] = useState(initialValues.duration);
  const [reason, setReason] = useState(initialValues.reason);
  const values = state.values;
  const endTime = formatEndTime(startTime, duration);
  const tutorOptions = tutors.map((tutor) => ({
    label: tutor.name,
    value: tutor.id,
  }));

  return (
    <div className="flex flex-col gap-6">
      <CardAtom>
        <div className="flex flex-col gap-1">
          <p className="text-xs text-cloud-dark">{lesson.dayLabel} · {lesson.statusLabel}</p>
          <h2 className="text-lg font-bold">{lesson.courseName}</h2>
          <p className="text-sm tabular-nums">{lesson.timeLabel} WIB · Tutor: {lesson.tutorName}</p>
          {lesson.detail && <p className="text-sm text-cloud-dark">{lesson.detail}</p>}
        </div>
      </CardAtom>

      <CardAtom>
        <div className="flex flex-col gap-3">
          <h2 className="text-base font-bold">Riwayat status</h2>
          <StatusHistoryMolecule items={history} />
        </div>
      </CardAtom>

      {actions.length === 0 && (
        <p className="text-sm text-cloud-dark">Les ini tidak bisa diubah lagi.</p>
      )}

      {selectedAction && (
        <form
          action={formAction}
          className="flex flex-col gap-6"
          key={state.attempt}
        >
          <CardAtom>
            <fieldset className="flex flex-col gap-4">
              <legend className="mb-3 text-base font-bold">Aksi</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {actions.map((action) => (
                  <RadioCardAtom
                    checked={selectedAction === action}
                    key={action}
                    name="action"
                    onChange={(value) => setSelectedAction(value as AdminScheduleAction)}
                    value={action}
                  >
                    <span className="font-bold">{actionTexts[action].label}</span>
                    <span className="text-xs text-cloud-dark">{actionTexts[action].description}</span>
                  </RadioCardAtom>
                ))}
              </div>

              {selectedAction === "reschedule" && (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormFieldMolecule
                      htmlFor="date"
                      label="Tanggal"
                    >
                      <InputAtom
                        defaultValue={values.date}
                        id="date"
                        min={minDate}
                        name="date"
                        required
                        type="date"
                      />
                    </FormFieldMolecule>
                    <FormFieldMolecule
                      hint="Waktu Indonesia Barat (WIB)."
                      htmlFor="startTime"
                      label="Jam mulai"
                    >
                      <InputAtom
                        defaultValue={values.startTime}
                        id="startTime"
                        name="startTime"
                        onChange={setStartTime}
                        required
                        type="time"
                      />
                    </FormFieldMolecule>
                  </div>
                  <fieldset className="flex flex-col gap-2">
                    <legend className="mb-1.5 text-sm font-medium">Durasi</legend>
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                      {durations.map((option) => (
                        <RadioCardAtom
                          checked={duration === option}
                          key={option}
                          name="duration"
                          onChange={setDuration}
                          required
                          value={option}
                        >
                          <span className="text-center font-bold">{option.replace(".", ",")} jam</span>
                        </RadioCardAtom>
                      ))}
                    </div>
                    <p className="text-xs text-cloud-dark">
                      {endTime ? `Selesai pukul ${endTime} WIB.` : "Pilih jam mulai dan durasi."}
                    </p>
                  </fieldset>
                </>
              )}

              {(selectedAction === "reschedule" || selectedAction === "change_tutor") && (
                <FormFieldMolecule
                  hint="Jadwal tutor dicek bentrok."
                  htmlFor="tutorId"
                  label="Tutor les"
                >
                  <SelectAtom
                    defaultValue={values.tutorId}
                    id="tutorId"
                    name="tutorId"
                    options={tutorOptions}
                    required
                  />
                </FormFieldMolecule>
              )}

              {selectedAction === "cancel" && (
                <fieldset className="flex flex-col gap-2">
                  <legend className="mb-1.5 text-sm font-medium">Alasan pembatalan</legend>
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
              )}

              <FormFieldMolecule
                hint={selectedAction === "reschedule" ? "Opsional; wajib bila tutor diganti. Tercatat di log perubahan." : "Wajib; tercatat di riwayat dan log perubahan."}
                htmlFor="note"
                label="Alasan / catatan"
              >
                <TextareaAtom
                  defaultValue={values.note}
                  id="note"
                  name="note"
                  required={selectedAction !== "reschedule" && !(selectedAction === "cancel" && reason !== "other" && actions.includes("reschedule"))}
                  rows={2}
                />
              </FormFieldMolecule>
            </fieldset>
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
              variant={selectedAction === "cancel" ? "danger" : "primary"}
            >
              {pending ? "Memproses…" : actionTexts[selectedAction].label}
            </ButtonAtom>
          </div>
        </form>
      )}
    </div>
  );
}
