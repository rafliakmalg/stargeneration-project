"use client";

import { useActionState, useState } from "react";
import { AlertAtom } from "@/components/atoms/AlertAtom";
import { BadgeAtom } from "@/components/atoms/BadgeAtom";
import { ButtonAtom } from "@/components/atoms/ButtonAtom";
import { ButtonLinkAtom } from "@/components/atoms/ButtonLinkAtom";
import { CardAtom } from "@/components/atoms/CardAtom";
import { InputAtom } from "@/components/atoms/InputAtom";
import { RadioCardAtom } from "@/components/atoms/RadioCardAtom";
import { SelectAtom } from "@/components/atoms/SelectAtom";
import { TextareaAtom } from "@/components/atoms/TextareaAtom";
import { FormFieldMolecule } from "@/components/molecules/FormFieldMolecule";
import { StatusHistoryMolecule } from "@/components/molecules/StatusHistoryMolecule";
import { formatDate, formatPaymentStatus, formatRupiah } from "@/lib/utils";
import type { Database } from "@/types/database";

export type AdminInvoiceAction = "reject" | "revert" | "verify" | "void";

export type AdminInvoiceProcessValues = {
  note: string;
  paidDate: string;
  paymentMethod: string;
  paymentReference: string;
};

export type AdminInvoiceProcessState = {
  error: string | null;
  values: AdminInvoiceProcessValues;
};

type AdminInvoiceProcessOrganismProps = {
  // Aksi yang boleh untuk status invoice saat ini; kosong = hanya dilihat.
  actions: AdminInvoiceAction[];
  cancelHref: string;
  history: {
    actorName: string;
    at: string;
    label: string;
    note: string | null;
  }[];
  invoice: {
    amount: number;
    courseName: string;
    dueDate: string;
    hours: number;
    invoiceNumber: string;
    isOverdue: boolean;
    payment: string | null;
    status: Database["public"]["Enums"]["enum_payment_status"];
    studentName: string;
  };
  onSubmit: (state: AdminInvoiceProcessState, formData: FormData) => Promise<AdminInvoiceProcessState>;
  proof: {
    fileName: string;
    isImage: boolean;
    url: string;
  } | null;
  today: string;
};

const actionTexts: Record<AdminInvoiceAction, {
  description: string;
  label: string;
  submitLabel: string;
}> = {
  reject: {
    description: "Bukti tidak valid. Invoice kembali Belum dibayar dan siswa bisa unggah ulang.",
    label: "Tolak bukti",
    submitLabel: "Tolak bukti",
  },
  revert: {
    description: "Koreksi salah tandai. Hanya bisa bila jam dari paket ini belum terpakai.",
    label: "Batalkan Lunas",
    submitLabel: "Batalkan Lunas",
  },
  verify: {
    description: "Uang sudah diterima. Jam paket langsung bisa dipakai siswa.",
    label: "Tandai Lunas",
    submitLabel: "Tandai Lunas",
  },
  void: {
    description: "Batalkan tagihan. Bila ini satu-satunya invoice siswa di kelas itu, pendaftarannya ikut batal dan kursi kosong lagi.",
    label: "Void invoice",
    submitLabel: "Void invoice",
  },
};

const noteTexts: Record<Exclude<AdminInvoiceAction, "verify">, string> = {
  reject: "Alasan penolakan (ditampilkan ke siswa)",
  revert: "Alasan pembatalan",
  void: "Alasan void",
};

const statusTones = {
  paid: "success",
  pending_verification: "gold",
  unpaid: "navy",
  void: "muted",
} as const;

export function AdminInvoiceProcessOrganism({
  actions,
  cancelHref,
  history,
  invoice,
  onSubmit,
  proof,
  today,
}: AdminInvoiceProcessOrganismProps) {
  // `attempt` sebagai key agar form dipasang ulang dengan nilai yang baru dikirim setelah gagal.
  const [state, formAction, pending] = useActionState(
    async (previous: AdminInvoiceProcessState & { attempt: number }, formData: FormData) => ({
      ...(await onSubmit(previous, formData)),
      attempt: previous.attempt + 1,
    }),
    {
      attempt: 0,
      error: null,
      values: {
        note: "",
        paidDate: today,
        paymentMethod: proof ? "transfer" : "",
        paymentReference: "",
      },
    },
  );
  const [selectedAction, setSelectedAction] = useState<AdminInvoiceAction | undefined>(actions[0]);
  const values = state.values;

  return (
    <div className="flex flex-col gap-6">
      <CardAtom>
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold tracking-wide text-cloud-dark">{invoice.invoiceNumber}</p>
              <h2 className="text-lg font-bold">{invoice.studentName}</h2>
              <p className="text-sm text-cloud-dark">{invoice.courseName} · Paket {invoice.hours} jam</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <BadgeAtom tone={statusTones[invoice.status]}>{formatPaymentStatus(invoice.status)}</BadgeAtom>
              {invoice.isOverdue && <BadgeAtom tone="danger">Lewat jatuh tempo</BadgeAtom>}
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-3 border-t border-cloud pt-4 text-sm">
            <div>
              <dt className="text-xs text-cloud-dark">Total</dt>
              <dd className="text-lg font-bold tabular-nums">{formatRupiah(invoice.amount)}</dd>
            </div>
            <div>
              <dt className="text-xs text-cloud-dark">Jatuh tempo</dt>
              <dd className="font-semibold">{formatDate(invoice.dueDate)}</dd>
            </div>
            {invoice.payment && (
              <div className="col-span-2">
                <dt className="text-xs text-cloud-dark">Pembayaran</dt>
                <dd className="font-semibold">{invoice.payment}</dd>
              </div>
            )}
          </dl>
        </div>
      </CardAtom>

      <CardAtom>
        <div className="flex flex-col gap-3">
          <h2 className="text-base font-bold">Bukti bayar</h2>
          {!proof && <p className="text-sm text-cloud-dark">Siswa belum mengunggah bukti.</p>}
          {proof?.isImage && (
            <a
              href={proof.url}
              rel="noreferrer"
              target="_blank"
            >
              {/* Signed URL dari Storage privat; next/image tidak dipakai karena URL-nya sementara. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt={`Bukti bayar ${invoice.invoiceNumber}`}
                className="max-h-96 rounded-card border border-cloud object-contain"
                src={proof.url}
              />
            </a>
          )}
          {proof && (
            <a
              className="text-sm font-semibold text-navy underline-offset-4 hover:underline"
              href={proof.url}
              rel="noreferrer"
              target="_blank"
            >
              {proof.isImage ? "Buka ukuran penuh" : "Buka PDF"} ({proof.fileName})
            </a>
          )}
        </div>
      </CardAtom>

      <CardAtom>
        <div className="flex flex-col gap-3">
          <h2 className="text-base font-bold">Riwayat status</h2>
          <StatusHistoryMolecule items={history} />
        </div>
      </CardAtom>

      {actions.length === 0 && (
        <p className="text-sm text-cloud-dark">Invoice Void tidak bisa diproses lagi.</p>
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
              <div className="grid gap-3 sm:grid-cols-3">
                {actions.map((action) => (
                  <RadioCardAtom
                    checked={selectedAction === action}
                    key={action}
                    name="action"
                    onChange={(value) => setSelectedAction(value as AdminInvoiceAction)}
                    value={action}
                  >
                    <span className="font-bold">{actionTexts[action].label}</span>
                    <span className="text-xs text-cloud-dark">{actionTexts[action].description}</span>
                  </RadioCardAtom>
                ))}
              </div>

              {selectedAction === "verify" && (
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
                      placeholder="Pilih metode"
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
                </div>
              )}

              {selectedAction !== "verify" && (
                <FormFieldMolecule
                  hint="Tercatat di riwayat status dan log perubahan."
                  htmlFor="note"
                  label={noteTexts[selectedAction]}
                >
                  <TextareaAtom
                    defaultValue={values.note}
                    id="note"
                    name="note"
                    required
                  />
                </FormFieldMolecule>
              )}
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
              variant={selectedAction === "verify" ? "primary" : "danger"}
            >
              {pending ? "Memproses…" : actionTexts[selectedAction].submitLabel}
            </ButtonAtom>
          </div>
        </form>
      )}
    </div>
  );
}
