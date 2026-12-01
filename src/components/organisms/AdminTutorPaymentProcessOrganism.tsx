"use client";

import { useActionState } from "react";
import { AlertAtom } from "@/components/atoms/AlertAtom";
import { BadgeAtom } from "@/components/atoms/BadgeAtom";
import { ButtonAtom } from "@/components/atoms/ButtonAtom";
import { ButtonLinkAtom } from "@/components/atoms/ButtonLinkAtom";
import { CardAtom } from "@/components/atoms/CardAtom";
import { FileInputAtom } from "@/components/atoms/FileInputAtom";
import { InputAtom } from "@/components/atoms/InputAtom";
import { SelectAtom } from "@/components/atoms/SelectAtom";
import { TextareaAtom } from "@/components/atoms/TextareaAtom";
import { FormFieldMolecule } from "@/components/molecules/FormFieldMolecule";
import { formatRupiah } from "@/lib/utils";

export type AdminTutorPaymentProcessValues = {
  note: string;
  paidDate: string;
  paymentMethod: string;
  paymentReference: string;
};

export type AdminTutorPaymentProcessState = {
  error: string | null;
  values: AdminTutorPaymentProcessValues;
};

type AdminTutorPaymentProcessOrganismProps = {
  cancelHref: string;
  // complete = lunasi tagihan terpilih; revert = batalkan Lunas satu tagihan.
  mode: "complete" | "revert";
  onSubmit: (state: AdminTutorPaymentProcessState, formData: FormData) => Promise<AdminTutorPaymentProcessState>;
  paidInfo: string | null;
  payments: {
    amount: number;
    courseName: string;
    id: string;
    lines: {
      amountLabel: string;
      dayLabel: string;
      hoursLabel: string;
      rateLabel: string;
    }[];
    monthLabel: string;
    paymentNumber: string;
    tutorName: string;
  }[];
  proof: {
    fileName: string;
    url: string;
  } | null;
  today: string;
};

export function AdminTutorPaymentProcessOrganism({
  cancelHref,
  mode,
  onSubmit,
  paidInfo,
  payments,
  proof,
  today,
}: AdminTutorPaymentProcessOrganismProps) {
  // `attempt` sebagai key agar form dipasang ulang dengan nilai yang baru dikirim setelah gagal.
  const [state, formAction, pending] = useActionState(
    async (previous: AdminTutorPaymentProcessState & { attempt: number }, formData: FormData) => ({
      ...(await onSubmit(previous, formData)),
      attempt: previous.attempt + 1,
    }),
    {
      attempt: 0,
      error: null,
      values: {
        note: "",
        paidDate: today,
        paymentMethod: "transfer",
        paymentReference: "",
      },
    },
  );
  const values = state.values;
  const totalAmount = payments.reduce((total, payment) => total + payment.amount, 0);

  return (
    <div className="flex flex-col gap-6">
      {payments.map((payment) => (
        <CardAtom key={payment.id}>
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold tracking-wide text-cloud-dark">{payment.paymentNumber}</p>
                <h2 className="text-lg font-bold">{payment.tutorName}</h2>
                <p className="text-sm text-cloud-dark">{payment.courseName} · {payment.monthLabel}</p>
              </div>
              <p className="text-lg font-bold tabular-nums">{formatRupiah(payment.amount)}</p>
            </div>
            <ul className="divide-y divide-cloud border-t border-cloud text-sm">
              {payment.lines.map((line, index) => (
                <li
                  className="flex flex-wrap justify-between gap-2 py-2"
                  key={index}
                >
                  <span>{line.dayLabel}</span>
                  <span className="text-cloud-dark">{line.hoursLabel} × {line.rateLabel}</span>
                  <span className="font-semibold tabular-nums">{line.amountLabel}</span>
                </li>
              ))}
            </ul>
          </div>
        </CardAtom>
      ))}

      {mode === "revert" && (
        <CardAtom>
          <div className="flex flex-col gap-2 text-sm">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold">Pembayaran</h2>
              <BadgeAtom tone="success">Lunas</BadgeAtom>
            </div>
            {paidInfo && <p>{paidInfo}</p>}
            {proof
              ? (
                <a
                  className="font-semibold text-navy underline-offset-4 hover:underline"
                  href={proof.url}
                  rel="noreferrer"
                  target="_blank"
                >
                  Lihat bukti transfer ({proof.fileName})
                </a>
              )
              : <p className="text-cloud-dark">Tanpa bukti transfer.</p>}
          </div>
        </CardAtom>
      )}

      <form
        action={formAction}
        className="flex flex-col gap-6"
        key={state.attempt}
      >
        <CardAtom>
          {mode === "complete"
            ? (
              <fieldset className="flex flex-col gap-4">
                <legend className="mb-3 text-base font-bold">
                  Lunasi {payments.length} tagihan · {formatRupiah(totalAmount)}
                </legend>
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormFieldMolecule
                    htmlFor="paymentMethod"
                    label="Metode"
                  >
                    <SelectAtom
                      defaultValue={values.paymentMethod}
                      id="paymentMethod"
                      name="paymentMethod"
                      options={[
                        {
                          label: "Transfer",
                          value: "transfer",
                        },
                        {
                          label: "Tunai",
                          value: "cash",
                        },
                      ]}
                      required
                    />
                  </FormFieldMolecule>
                  <FormFieldMolecule
                    hint="Tidak boleh setelah hari ini."
                    htmlFor="paidDate"
                    label="Tanggal bayar"
                  >
                    <InputAtom
                      defaultValue={values.paidDate}
                      id="paidDate"
                      max={today}
                      name="paidDate"
                      required
                      type="date"
                    />
                  </FormFieldMolecule>
                  <div className="sm:col-span-2">
                    <FormFieldMolecule
                      hint="Opsional, mis. nomor referensi transfer."
                      htmlFor="paymentReference"
                      label="Nomor referensi"
                    >
                      <InputAtom
                        defaultValue={values.paymentReference}
                        id="paymentReference"
                        name="paymentReference"
                      />
                    </FormFieldMolecule>
                  </div>
                  <div className="sm:col-span-2">
                    <FormFieldMolecule
                      hint="Opsional. Gambar atau PDF, maks. 5 MB. Satu bukti untuk semua tagihan di atas."
                      htmlFor="proof"
                      label="Bukti transfer"
                    >
                      <FileInputAtom
                        accept="image/*,application/pdf"
                        id="proof"
                        name="proof"
                      />
                    </FormFieldMolecule>
                  </div>
                </div>
              </fieldset>
            )
            : (
              <FormFieldMolecule
                hint="Tagihan kembali Belum dibayar dan tutor diberi notifikasi beserta alasan ini."
                htmlFor="note"
                label="Alasan membatalkan Lunas"
              >
                <TextareaAtom
                  defaultValue={values.note}
                  id="note"
                  name="note"
                  required
                />
              </FormFieldMolecule>
            )}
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
            variant={mode === "complete" ? "primary" : "danger"}
          >
            {pending ? "Memproses…" : mode === "complete" ? "Tandai Lunas" : "Batalkan Lunas"}
          </ButtonAtom>
        </div>
      </form>
    </div>
  );
}
