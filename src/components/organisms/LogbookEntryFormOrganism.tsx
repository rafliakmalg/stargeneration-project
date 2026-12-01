"use client";

import { useActionState } from "react";
import { AlertAtom } from "@/components/atoms/AlertAtom";
import { ButtonAtom } from "@/components/atoms/ButtonAtom";
import { CardAtom } from "@/components/atoms/CardAtom";
import { TextareaAtom } from "@/components/atoms/TextareaAtom";
import { ConfirmDialogMolecule } from "@/components/molecules/ConfirmDialogMolecule";
import { FormFieldMolecule } from "@/components/molecules/FormFieldMolecule";

export type LogbookEntryFormState = {
  error: string | null;
  message: string | null;
};

export type LogbookEntryItem = {
  activities: string;
  dayLabel: string;
  id: string;
  observation: string;
  recommendation: string;
  timeLabel: string;
  topic: string;
  tutorName: string;
};

type LogbookEntryFormOrganismProps = {
  // Hanya saat Draft / Perlu revisi; selain itu entri hanya dibaca.
  canEdit: boolean;
  items: LogbookEntryItem[];
  onSave: (state: LogbookEntryFormState, formData: FormData) => Promise<LogbookEntryFormState>;
  onSubmitLogbook: () => Promise<string | null>;
  revisionNote: string | null;
};

// Nama field: "<id item>.<kolom>", dibaca kembali per item di Server Action.
const fields = [
  {
    hint: "Materi yang dibahas di les ini.",
    key: "topic",
    label: "Topik",
  },
  {
    hint: "Kegiatan selama les.",
    key: "activities",
    label: "Aktivitas",
  },
  {
    hint: "Tentang kelas secara umum; jangan menyebut nama siswa.",
    key: "observation",
    label: "Observasi tutor",
  },
  {
    hint: "Saran untuk les berikutnya atau latihan di rumah.",
    key: "recommendation",
    label: "Rekomendasi",
  },
] as const;

export function LogbookEntryFormOrganism({
  canEdit,
  items,
  onSave,
  onSubmitLogbook,
  revisionNote,
}: LogbookEntryFormOrganismProps) {
  const [state, formAction, pending] = useActionState(onSave, {
    error: null,
    message: null,
  });

  if (items.length === 0) {
    return (
      <CardAtom>
        <p className="text-sm text-cloud-dark">Belum ada les selesai di logbook ini.</p>
      </CardAtom>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {revisionNote && <AlertAtom>Catatan revisi dari admin: {revisionNote}</AlertAtom>}

      <form
        action={formAction}
        className="flex flex-col gap-4"
      >
        {items.map((item, index) => (
          <CardAtom key={item.id}>
            <div className="flex flex-col gap-4">
              <div>
                <p className="text-xs text-cloud-dark">Entri {index + 1} · {item.tutorName}</p>
                <h2 className="text-base font-bold">{item.dayLabel}, {item.timeLabel} WIB</h2>
              </div>
              {fields.map((field) => (
                canEdit ? (
                  <FormFieldMolecule
                    hint={field.hint}
                    htmlFor={`${item.id}.${field.key}`}
                    key={field.key}
                    label={field.label}
                  >
                    <TextareaAtom
                      defaultValue={item[field.key]}
                      id={`${item.id}.${field.key}`}
                      name={`${item.id}.${field.key}`}
                      rows={2}
                    />
                  </FormFieldMolecule>
                ) : (
                  <div key={field.key}>
                    <p className="text-xs font-semibold text-cloud-dark">{field.label}</p>
                    <p className="whitespace-pre-line text-sm">{item[field.key] || "-"}</p>
                  </div>
                )
              ))}
            </div>
          </CardAtom>
        ))}

        {canEdit && (
          <>
            {state.error && <AlertAtom>{state.error}</AlertAtom>}
            {state.message && <AlertAtom tone="success">{state.message}</AlertAtom>}
            <div className="flex flex-wrap items-center justify-end gap-2">
              <ButtonAtom
                disabled={pending}
                type="submit"
                variant="secondary"
              >
                {pending ? "Menyimpan…" : "Simpan entri"}
              </ButtonAtom>
              <ConfirmDialogMolecule
                confirmLabel="Submit"
                message="Simpan entri dulu. Logbook bisa disubmit setelah bulannya berakhir dan semua entri terisi lengkap; setelah itu entri tidak bisa diubah kecuali dikembalikan admin."
                onConfirm={onSubmitLogbook}
                title="Submit logbook untuk review?"
                triggerLabel="Submit untuk review"
              />
            </div>
          </>
        )}
      </form>
    </div>
  );
}
