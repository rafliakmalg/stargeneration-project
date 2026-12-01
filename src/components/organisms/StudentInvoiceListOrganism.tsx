import { BadgeAtom } from "@/components/atoms/BadgeAtom";
import { ButtonLinkAtom } from "@/components/atoms/ButtonLinkAtom";
import { CardAtom } from "@/components/atoms/CardAtom";
import { formatDate, formatPaymentStatus, formatRupiah } from "@/lib/utils";
import type { Database } from "@/types/database";

export type StudentInvoiceItem = {
  amount: number;
  courseName: string;
  dueDate: string;
  hours: number;
  id: string;
  invoiceNumber: string;
  isOverdue: boolean;
  proofUrl: string | null;
  rejectionNote: string | null;
  status: Database["public"]["Enums"]["enum_payment_status"];
};

type StudentInvoiceListOrganismProps = {
  invoices: StudentInvoiceItem[];
};

const statusTones = {
  paid: "success",
  pending_verification: "gold",
  unpaid: "navy",
  void: "muted",
} as const;

export function StudentInvoiceListOrganism({ invoices }: StudentInvoiceListOrganismProps) {
  if (invoices.length === 0) {
    return (
      <CardAtom>
        <p className="text-sm text-cloud-dark">Belum ada invoice. Invoice dibuat saat Anda mendaftar kelas.</p>
      </CardAtom>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {invoices.map((invoice) => (
        <article
          className="flex flex-col gap-3 rounded-card border border-cloud bg-white p-5"
          key={invoice.id}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold tracking-wide text-cloud-dark">{invoice.invoiceNumber}</p>
              <h2 className="text-base font-bold text-navy">{invoice.courseName}</h2>
              <p className="text-sm text-cloud-dark">Paket {invoice.hours} jam</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <BadgeAtom tone={statusTones[invoice.status]}>{formatPaymentStatus(invoice.status)}</BadgeAtom>
              {invoice.isOverdue && <BadgeAtom tone="danger">Lewat jatuh tempo</BadgeAtom>}
            </div>
          </div>

          {invoice.rejectionNote && invoice.status === "unpaid" && (
            <p className="rounded-card bg-danger/5 px-3 py-2 text-sm text-danger">
              Bukti sebelumnya ditolak: {invoice.rejectionNote}
            </p>
          )}

          <div className="flex flex-wrap items-end justify-between gap-3 border-t border-cloud pt-3">
            <div>
              <p className="text-lg font-bold tabular-nums text-navy">{formatRupiah(invoice.amount)}</p>
              <p className="text-xs text-cloud-dark">Jatuh tempo {formatDate(invoice.dueDate)}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {invoice.proofUrl && (
                <a
                  className="text-sm font-semibold text-navy underline-offset-4 hover:underline"
                  href={invoice.proofUrl}
                  rel="noreferrer"
                  target="_blank"
                >
                  Lihat bukti
                </a>
              )}
              {invoice.status === "unpaid" && (
                <ButtonLinkAtom href={`/student/student-payments/form?id=${invoice.id}`}>
                  {invoice.rejectionNote ? "Unggah ulang bukti" : "Unggah bukti"}
                </ButtonLinkAtom>
              )}
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
