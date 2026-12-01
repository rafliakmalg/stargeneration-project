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
import {
  calculateLessonProjection,
  formatDate,
  formatEndTime,
  formatHours,
} from "@/lib/utils";

export type LessonFormValues = {
  courseId: string;
  date: string;
  duration: string;
  note: string;
  startTime: string;
  tutorId: string;
};

export type LessonFormState = {
  error: string | null;
  values: LessonFormValues;
};

type LessonFormOrganismProps = {
  cancelHref: string;
  courses: {
    id: string;
    name: string;
  }[];
  initialValues: LessonFormValues;
  // Saat ubah, kelas tidak bisa diganti (pindah kelas = batalkan lalu buat baru).
  isEdit: boolean;
  minDate: string;
  onSubmit: (state: LessonFormState, formData: FormData) => Promise<LessonFormState>;
  // Data proyeksi per kelas: siswa terdaftar dengan sisa jamnya, dan les terjadwal lain di kelas itu.
  projection: Record<string, {
    lessons: {
      durationHours: number;
      startsAt: string;
    }[];
    students: {
      name: string;
      remainingHours: number;
    }[];
  }>;
  // Hanya admin: memilih tutor les (kosong = tutor kelas) dan menulis catatan.
  tutors?: {
    id: string;
    name: string;
  }[];
};

const durations = [
  "1",
  "1.5",
  "2",
  "2.5",
  "3",
];

export function LessonFormOrganism({
  cancelHref,
  courses,
  initialValues,
  isEdit,
  minDate,
  onSubmit,
  projection,
  tutors,
}: LessonFormOrganismProps) {
  // `attempt` sebagai key agar form dipasang ulang dengan nilai yang baru dikirim setelah gagal.
  const [state, formAction, pending] = useActionState(
    async (previous: LessonFormState & { attempt: number }, formData: FormData) => ({
      ...(await onSubmit(previous, formData)),
      attempt: previous.attempt + 1,
    }),
    {
      attempt: 0,
      error: null,
      values: initialValues,
    },
  );
  const [courseId, setCourseId] = useState(initialValues.courseId);
  const [date, setDate] = useState(initialValues.date);
  const [startTime, setStartTime] = useState(initialValues.startTime);
  const [duration, setDuration] = useState(initialValues.duration);
  const values = state.values;
  const endTime = formatEndTime(startTime, duration);
  const courseProjection = projection[courseId];
  const participants = courseProjection && date && startTime && duration
    ? calculateLessonProjection({
      durationHours: Number(duration),
      lessons: courseProjection.lessons,
      startsAt: new Date(`${date}T${startTime}:00+07:00`).toISOString(),
      students: courseProjection.students,
    })
    : null;
  const participantCount = participants?.filter((participant) => participant.isParticipant).length ?? 0;

  return (
    <form
      action={formAction}
      className="flex flex-col gap-6"
      key={state.attempt}
    >
      <CardAtom>
        <div className="flex flex-col gap-4">
          <FormFieldMolecule
            hint={isEdit ? "Kelas tidak bisa diganti. Untuk pindah kelas, batalkan les ini lalu buat les baru." : "Les hanya bisa dibuat bila kelas punya minimal 1 siswa yang sudah bayar."}
            htmlFor="courseId"
            label="Kelas"
          >
            {isEdit ? (
              <p className="text-sm font-semibold">{courses.find((course) => course.id === values.courseId)?.name ?? "-"}</p>
            ) : (
              <SelectAtom
                defaultValue={values.courseId}
                id="courseId"
                name="courseId"
                onChange={setCourseId}
                options={courses.map((course) => ({
                  label: course.name,
                  value: course.id,
                }))}
                placeholder="Pilih kelas"
                required
              />
            )}
          </FormFieldMolecule>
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
                onChange={setDate}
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
              {endTime ? `Selesai pukul ${endTime} WIB.` : "Pilih jam mulai dan durasi untuk melihat jam selesai."}
            </p>
          </fieldset>
          {tutors && (
            <>
              <FormFieldMolecule
                hint="Kosongkan untuk memakai tutor kelas. Pilih tutor lain bila tutor kelas berhalangan."
                htmlFor="tutorId"
                label="Tutor les"
              >
                <SelectAtom
                  defaultValue={values.tutorId}
                  id="tutorId"
                  name="tutorId"
                  options={[
                    {
                      label: "Tutor kelas",
                      value: "",
                    },
                    ...tutors.map((tutor) => ({
                      label: tutor.name,
                      value: tutor.id,
                    })),
                  ]}
                />
              </FormFieldMolecule>
              <FormFieldMolecule
                hint="Opsional, tercatat di log perubahan."
                htmlFor="note"
                label="Catatan"
              >
                <TextareaAtom
                  defaultValue={values.note}
                  id="note"
                  name="note"
                  rows={2}
                />
              </FormFieldMolecule>
            </>
          )}
          <p className="text-xs text-cloud-dark">
            Tanggal paling cepat {formatDate(minDate)}. Les tidak boleh bentrok dengan les lain milik tutornya maupun les siswa di kelas lain.
          </p>
        </div>
      </CardAtom>

      <CardAtom>
        <div className="flex flex-col gap-3">
          <div>
            <h2 className="text-base font-bold">Proyeksi peserta</h2>
            <p className="text-xs text-cloud-dark">
              Sisa jam tiap siswa setelah les-les terjadwal sebelumnya. Siswa ikut bila sisa jamnya cukup untuk les ini.
            </p>
          </div>
          {!participants && <p className="text-sm text-cloud-dark">Pilih kelas, tanggal, jam mulai, dan durasi.</p>}
          {participants && participants.length === 0 && (
            <p className="text-sm text-cloud-dark">Belum ada siswa terdaftar di kelas ini.</p>
          )}
          {participants && participants.length > 0 && (
            <ul className="divide-y divide-cloud text-sm">
              {participants.map((participant) => (
                <li
                  className="flex items-center justify-between gap-3 py-2"
                  key={participant.name}
                >
                  <span>{participant.name}</span>
                  <span className={`tabular-nums ${participant.isParticipant ? "text-success" : "text-danger"}`}>
                    Sisa {formatHours(participant.remainingHours)} · {participant.isParticipant ? "ikut" : "jam tidak cukup"}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {participants && participants.length > 0 && participantCount === 0 && (
            <AlertAtom>
              Perkiraan peserta 0. Les tanpa peserta dibatalkan otomatis 4 jam sebelum mulai, dan les yang dimulai kurang dari 4 jam lagi ditolak.
            </AlertAtom>
          )}
        </div>
      </CardAtom>

      {state.error && <AlertAtom>{state.error}</AlertAtom>}
      <div className="flex justify-end gap-2">
        <ButtonLinkAtom
          href={cancelHref}
          variant="secondary"
        >
          Batal
        </ButtonLinkAtom>
        <ButtonAtom
          disabled={pending}
          type="submit"
        >
          {pending ? "Menyimpan…" : isEdit ? "Simpan perubahan" : "Buat les"}
        </ButtonAtom>
      </div>
    </form>
  );
}
