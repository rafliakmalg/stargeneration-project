"use client";

import { useActionState, useState } from "react";
import { AlertAtom } from "@/components/atoms/AlertAtom";
import { ButtonAtom } from "@/components/atoms/ButtonAtom";
import { ButtonLinkAtom } from "@/components/atoms/ButtonLinkAtom";
import { CardAtom } from "@/components/atoms/CardAtom";
import { InputAtom } from "@/components/atoms/InputAtom";
import { SelectAtom } from "@/components/atoms/SelectAtom";
import { TextareaAtom } from "@/components/atoms/TextareaAtom";
import { FormFieldMolecule } from "@/components/molecules/FormFieldMolecule";

// Semua nilai berupa teks seperti di FormData, agar bisa dikembalikan ke form saat gagal.
export type CourseFormValues = {
  capacity: string;
  description: string;
  isActive: string;
  level: string;
  mode: string;
  name: string;
  note: string;
  studentHourlyRate: string;
  tutorHourlyRate: string;
  tutorId: string;
};

export type CourseFormState = {
  error: string | null;
  values: CourseFormValues;
};

type CourseFormOrganismProps = {
  cancelHref: string;
  initialValues: CourseFormValues;
  isEdit: boolean;
  onSubmit: (state: CourseFormState, formData: FormData) => Promise<CourseFormState>;
  seatsTaken: number;
  tutors: {
    id: string;
    name: string;
  }[];
};

const levelSuggestions = [
  "SD",
  "SMP",
  "SMA",
  ...Array.from({ length: 12 }, (_, index) => `Grade ${index + 1}`),
];

export function CourseFormOrganism({
  cancelHref,
  initialValues,
  isEdit,
  onSubmit,
  seatsTaken,
  tutors,
}: CourseFormOrganismProps) {
  // React me-reset form setelah action selesai, dan <select> kembali ke nilai awal saat mount.
  // `attempt` dipakai sebagai key agar form dipasang ulang dengan nilai yang baru dikirim.
  const [state, formAction, pending] = useActionState(
    async (previous: CourseFormState & { attempt: number }, formData: FormData) => ({
      ...(await onSubmit(previous, formData)),
      attempt: previous.attempt + 1,
    }),
    {
      attempt: 0,
      error: null,
      values: initialValues,
    },
  );
  const [selectedTutorId, setSelectedTutorId] = useState(initialValues.tutorId);
  const isTutorChanged = isEdit && selectedTutorId !== initialValues.tutorId;
  const values = state.values;

  return (
    <form
      action={formAction}
      className="flex flex-col gap-6"
      key={state.attempt}
    >
      <CardAtom>
        <div className="flex flex-col gap-4">
          <h2 className="text-base font-bold">Informasi kelas</h2>
          <FormFieldMolecule
            hint="Tulis nama program di sini, mis. Cambridge IGCSE Mathematics."
            htmlFor="name"
            label="Nama kelas"
          >
            <InputAtom
              defaultValue={values.name}
              id="name"
              name="name"
              required
            />
          </FormFieldMolecule>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormFieldMolecule
              hint="Bebas, pilih saran atau ketik sendiri."
              htmlFor="level"
              label="Jenjang"
            >
              <InputAtom
                defaultValue={values.level}
                id="level"
                list="level-suggestions"
                name="level"
                required
              />
              <datalist id="level-suggestions">
                {levelSuggestions.map((level) => (
                  <option
                    key={level}
                    value={level}
                  />
                ))}
              </datalist>
            </FormFieldMolecule>
            <FormFieldMolecule
              htmlFor="mode"
              label="Mode"
            >
              <SelectAtom
                defaultValue={values.mode}
                id="mode"
                name="mode"
                options={[
                  {
                    label: "Online",
                    value: "online",
                  },
                  {
                    label: "Offline",
                    value: "offline",
                  },
                  {
                    label: "Hybrid",
                    value: "hybrid",
                  },
                ]}
                placeholder="Pilih mode"
                required
              />
            </FormFieldMolecule>
          </div>
          <FormFieldMolecule
            htmlFor="description"
            label="Deskripsi (opsional)"
          >
            <TextareaAtom
              defaultValue={values.description}
              id="description"
              name="description"
            />
          </FormFieldMolecule>
          {isEdit && (
            <FormFieldMolecule
              hint="Kelas arsip tidak bisa didaftari siswa baru; datanya tetap tersimpan."
              htmlFor="isActive"
              label="Status"
            >
              <SelectAtom
                defaultValue={values.isActive}
                id="isActive"
                name="isActive"
                options={[
                  {
                    label: "Aktif",
                    value: "true",
                  },
                  {
                    label: "Arsip",
                    value: "false",
                  },
                ]}
              />
            </FormFieldMolecule>
          )}
        </div>
      </CardAtom>

      <CardAtom>
        <div className="flex flex-col gap-4">
          <h2 className="text-base font-bold">Tarif & kapasitas</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormFieldMolecule
              hint={isEdit ? "Invoice yang sudah dibuat tetap tarif lama; tarif baru untuk invoice berikutnya." : "Dasar invoice: jam paket × tarif ini."}
              htmlFor="studentHourlyRate"
              label="Tarif siswa per jam (Rp)"
            >
              <InputAtom
                defaultValue={values.studentHourlyRate}
                id="studentHourlyRate"
                min={1}
                name="studentHourlyRate"
                required
                step={1}
                type="number"
              />
            </FormFieldMolecule>
            <FormFieldMolecule
              hint={isEdit ? "Les yang sudah dimulai tetap tarif lama; les yang belum dimulai ikut tarif baru." : "Dasar bayaran tutor: durasi les × tarif ini."}
              htmlFor="tutorHourlyRate"
              label="Tarif tutor per jam (Rp)"
            >
              <InputAtom
                defaultValue={values.tutorHourlyRate}
                id="tutorHourlyRate"
                min={1}
                name="tutorHourlyRate"
                required
                step={1}
                type="number"
              />
            </FormFieldMolecule>
          </div>
          <FormFieldMolecule
            hint={isEdit ? `Minimal 2, dan tidak boleh di bawah jumlah siswa terdaftar (${seatsTaken}).` : "Jumlah kursi maksimal, minimal 2."}
            htmlFor="capacity"
            label="Kapasitas"
          >
            <InputAtom
              defaultValue={values.capacity}
              id="capacity"
              min={Math.max(2, seatsTaken)}
              name="capacity"
              required
              step={1}
              type="number"
            />
          </FormFieldMolecule>
        </div>
      </CardAtom>

      <CardAtom>
        <div className="flex flex-col gap-4">
          <h2 className="text-base font-bold">Tutor</h2>
          <FormFieldMolecule
            hint={isEdit ? "Les yang belum dimulai pindah ke tutor baru (dicek bentrok); les yang sudah dimulai tetap milik tutor lama." : undefined}
            htmlFor="tutorId"
            label="Tutor kelas"
          >
            <SelectAtom
              defaultValue={values.tutorId}
              id="tutorId"
              name="tutorId"
              onChange={setSelectedTutorId}
              options={tutors.map((tutor) => ({
                label: tutor.name,
                value: tutor.id,
              }))}
              placeholder="Pilih tutor"
              required
            />
          </FormFieldMolecule>
          {isTutorChanged && (
            <FormFieldMolecule
              hint="Dikirim ke tutor baru dan tercatat di log perubahan."
              htmlFor="note"
              label="Alasan ganti tutor"
            >
              <TextareaAtom
                defaultValue={values.note}
                id="note"
                name="note"
                required
              />
            </FormFieldMolecule>
          )}
        </div>
      </CardAtom>

      {/* Di dekat tombol simpan agar langsung terlihat setelah submit. */}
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
          {pending ? "Menyimpan…" : isEdit ? "Simpan perubahan" : "Buat kelas"}
        </ButtonAtom>
      </div>
    </form>
  );
}
