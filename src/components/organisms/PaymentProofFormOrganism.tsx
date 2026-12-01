"use client";

import { useActionState } from "react";
import { AlertAtom } from "@/components/atoms/AlertAtom";
import { ButtonAtom } from "@/components/atoms/ButtonAtom";
import { ButtonLinkAtom } from "@/components/atoms/ButtonLinkAtom";
import { CardAtom } from "@/components/atoms/CardAtom";
import { FileInputAtom } from "@/components/atoms/FileInputAtom";
import { FormFieldMolecule } from "@/components/molecules/FormFieldMolecule";
import { PaymentInstructionMolecule } from "@/components/molecules/PaymentInstructionMolecule";
import { formatDate, formatRupiah } from "@/lib/utils";

export type PaymentProofFormState = {
  error: string | null;
};

type PaymentProofFormOrganismProps = {
  // Alasan bukti tidak bisa diunggah (mis. invoice sudah lunas); tombol kirim dimatikan.
  blockedReason: string | null;
  cancelHref: string;
  invoice: {
    amount: number;
    courseName: string;
    dueDate: string;
    hours: number;
    invoiceNumber: string;
    rejectionNote: string | null;
  };
  onSubmit: (state: PaymentProofFormState, formData: FormData) => Promise<PaymentProofFormState>;
};

export function PaymentProofFormOrganism({
  blockedReason,
  cancelHref,
  invoice,
  onSubmit,
}: PaymentProofFormOrganismProps) {
  const [state, formAction, pending] = useActionState(onSubmit, {
    error: null,
  });

  return (
    <form
      action={formAction}
      className="flex flex-col gap-6"
    >
      <CardAtom>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          <div className="col-span-2">
            <dt className="text-xs text-cloud-dark">Kelas</dt>
            <dd className="font-semibold">{invoice.courseName}</dd>
          </div>
          <div>
            <dt className="text-xs text-cloud-dark">Nomor invoice</dt>
            <dd className="font-semibold">{invoice.invoiceNumber}</dd>
          </div>
          <div>
            <dt className="text-xs text-cloud-dark">Paket</dt>
            <dd className="font-semibold">{invoice.hours} jam</dd>
          </div>
          <div>
            <dt className="text-xs text-cloud-dark">Total</dt>
            <dd className="text-lg font-bold tabular-nums">{formatRupiah(invoice.amount)}</dd>
          </div>
          <div>
            <dt className="text-xs text-cloud-dark">Jatuh tempo</dt>
            <dd className="font-semibold">{formatDate(invoice.dueDate)}</dd>
          </div>
        </dl>
      </CardAtom>

      <PaymentInstructionMolecule invoiceNumber={invoice.invoiceNumber} />

      {invoice.rejectionNote && (
        <AlertAtom>Bukti sebelumnya ditolak: {invoice.rejectionNote}</AlertAtom>
      )}

      <CardAtom>
        <FormFieldMolecule
          hint="Foto atau PDF bukti transfer (JPG, PNG, WEBP, atau PDF), maksimal 5 MB."
          htmlFor="proof"
          label="Bukti transfer"
        >
          <FileInputAtom
            accept="image/jpeg,image/png,image/webp,application/pdf"
            id="proof"
            name="proof"
            required
          />
        </FormFieldMolecule>
      </CardAtom>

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
          {pending ? "Mengunggah…" : "Kirim bukti"}
        </ButtonAtom>
      </div>
    </form>
  );
}
