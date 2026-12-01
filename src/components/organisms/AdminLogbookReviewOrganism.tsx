"use client";

import { useActionState, useState } from "react";
import { AlertAtom } from "@/components/atoms/AlertAtom";
import { ButtonAtom } from "@/components/atoms/ButtonAtom";
import { ButtonLinkAtom } from "@/components/atoms/ButtonLinkAtom";
import { CardAtom } from "@/components/atoms/CardAtom";
import { RadioCardAtom } from "@/components/atoms/RadioCardAtom";
import { TextareaAtom } from "@/components/atoms/TextareaAtom";
import { FormFieldMolecule } from "@/components/molecules/FormFieldMolecule";
import { StatusHistoryMolecule } from "@/components/molecules/StatusHistoryMolecule";

export type AdminLogbookAction = "approve" | "revision";

export type AdminLogbookReviewState = {
  error: string | null;
  note: string;
};

export type LogbookReadItem = {
  activities: string;
  dayLabel: string;
  id: string;
  observation: string;
  recommendation: string;
  timeLabel: string;
  topic: string;
  tutorName: string;
};

type AdminLogbookReviewOrganismProps = {
  // Kosong = hanya dilihat (logbook belum disubmit atau sudah approved).
  actions: AdminLogbookAction[];
  cancelHref: string;
  history: {
    actorName: string;
    at: string;
    label: string;
    note: string | null;
  }[];
  items: LogbookReadItem[];
  onSubmit: (state: AdminLogbookReviewState, formData: FormData) => Promise<AdminLogbookReviewState>;
  payout: {
    lines: {
      amountLabel: string;
      dayLabel: string;
      hoursLabel: string;
      rateLabel: string;
      tutorName: string;
    }[];
    totalLabel: string;
    tutorTotals: {
      amountLabel: string;
      tutorName: string;
    }[];
  };
};

const actionTexts: Record<AdminLogbookAction, {
  description: string;
  label: string;
}> = {
  approve: {
    description: "Logbook final, terlihat oleh siswa, dan tagihan bayaran tutor dibuat sesuai preview.",
    label: "Approve",
  },
  revision: {
    description: "Kembalikan ke tutor untuk diperbaiki. Catatan wajib dan ditampilkan ke tutor.",
    label: "Kembalikan untuk revisi",
  },
};

const entryFields = [
  {
    key: "topic",
    label: "Topik",
  },
  {
    key: "activities",
    label: "Aktivitas",
  },
  {
    key: "observation",
    label: "Observasi tutor",
  },
  {
    key: "recommendation",
    label: "Rekomendasi",
  },
] as const;

export function AdminLogbookReviewOrganism({
  actions,
  cancelHref,
  history,
  items,
  onSubmit,
  payout,
}: AdminLogbookReviewOrganismProps) {
  const [state, formAction, pending] = useActionState(onSubmit, {
    error: null,
    note: "",
  });
  const [selectedAction, setSelectedAction] = useState<AdminLogbookAction | undefined>(actions[0]);

  return (
    <div className="flex flex-col gap-6">
      <CardAtom>
        <div className="flex flex-col gap-3">
          <h2 className="text-base font-bold">Preview bayaran tutor</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead className="border-b border-cloud text-xs uppercase tracking-wide text-cloud-dark">
                <tr>
                  <th className="py-2 font-semibold">Les</th>
                  <th className="py-2 font-semibold">Tutor</th>
                  <th className="py-2 text-right font-semibold">Durasi × tarif</th>
                  <th className="py-2 text-right font-semibold">Bayaran</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cloud">
                {payout.lines.map((line, index) => (
                  <tr key={index}>
                    <td className="py-2">{line.dayLabel}</td>
                    <td className="py-2">{line.tutorName}</td>
                    <td className="py-2 text-right tabular-nums">{line.hoursLabel} × {line.rateLabel}</td>
                    <td className="py-2 text-right tabular-nums">{line.amountLabel}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col items-end gap-1 border-t border-cloud pt-3 text-sm">
            {payout.tutorTotals.length > 1 && payout.tutorTotals.map((total) => (
              <p key={total.tutorName}>
                {total.tutorName}: <span className="font-semibold tabular-nums">{total.amountLabel}</span>
              </p>
            ))}
            <p className="text-base">
              Total <span className="font-bold tabular-nums">{payout.totalLabel}</span>
            </p>
          </div>
        </div>
      </CardAtom>

      {items.map((item, index) => (
        <CardAtom key={item.id}>
          <div className="flex flex-col gap-3">
            <div>
              <p className="text-xs text-cloud-dark">Entri {index + 1} · {item.tutorName}</p>
              <h2 className="text-base font-bold">{item.dayLabel}, {item.timeLabel} WIB</h2>
            </div>
            {entryFields.map((field) => (
              <div key={field.key}>
                <p className="text-xs font-semibold text-cloud-dark">{field.label}</p>
                <p className="whitespace-pre-line text-sm">{item[field.key] || "-"}</p>
              </div>
            ))}
          </div>
        </CardAtom>
      ))}

      <CardAtom>
        <div className="flex flex-col gap-3">
          <h2 className="text-base font-bold">Riwayat status</h2>
          <StatusHistoryMolecule items={history} />
        </div>
      </CardAtom>

      {selectedAction && (
        <form
          action={formAction}
          className="flex flex-col gap-6"
        >
          <CardAtom>
            <fieldset className="flex flex-col gap-4">
              <legend className="mb-3 text-base font-bold">Keputusan</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {actions.map((action) => (
                  <RadioCardAtom
                    checked={selectedAction === action}
                    key={action}
                    name="action"
                    onChange={(value) => setSelectedAction(value as AdminLogbookAction)}
                    value={action}
                  >
                    <span className="font-bold">{actionTexts[action].label}</span>
                    <span className="text-xs text-cloud-dark">{actionTexts[action].description}</span>
                  </RadioCardAtom>
                ))}
              </div>
              <FormFieldMolecule
                hint={selectedAction === "revision" ? "Sebutkan entri mana yang perlu diperbaiki dan kenapa." : "Opsional."}
                htmlFor="note"
                label="Catatan"
              >
                <TextareaAtom
                  defaultValue={state.note}
                  id="note"
                  name="note"
                  required={selectedAction === "revision"}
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
              Batal
            </ButtonLinkAtom>
            <ButtonAtom
              disabled={pending}
              type="submit"
              variant={selectedAction === "approve" ? "primary" : "danger"}
            >
              {pending ? "Memproses…" : actionTexts[selectedAction].label}
            </ButtonAtom>
          </div>
        </form>
      )}
    </div>
  );
}
