import { BadgeAtom } from "@/components/atoms/BadgeAtom";
import { ButtonLinkAtom } from "@/components/atoms/ButtonLinkAtom";
import { CardAtom } from "@/components/atoms/CardAtom";
import { formatDate, formatPaymentStatus, formatRupiah } from "@/lib/utils";
import type { Database } from "@/types/database";

export type AdminInvoiceRow = {
  amount: number;
  courseName: string;
  dueDate: string;
  hours: number;
  id: string;
  invoiceNumber: string;
  isOverdue: boolean;
  status: Database["public"]["Enums"]["enum_payment_status"];
  studentName: string;
};

type AdminInvoiceTableOrganismProps = {
  emptyMessage: string;
  invoices: AdminInvoiceRow[];
};

const statusTones = {
  paid: "success",
  pending_verification: "gold",
  unpaid: "navy",
  void: "muted",
} as const;

export function AdminInvoiceTableOrganism({
  emptyMessage,
  invoices,
}: AdminInvoiceTableOrganismProps) {
  if (invoices.length === 0) {
    return (
      <CardAtom>
        <p className="text-sm text-cloud-dark">{emptyMessage}</p>
      </CardAtom>
    );
  }

  return (
    <CardAtom padded={false}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-cloud text-xs uppercase tracking-wide text-cloud-dark">
            <tr>
              <th className="px-4 py-3 font-semibold">Invoice</th>
              <th className="px-4 py-3 font-semibold">Siswa & kelas</th>
              <th className="px-4 py-3 text-right font-semibold">Total</th>
              <th className="px-4 py-3 font-semibold">Jatuh tempo</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3">
                <span className="sr-only">Aksi</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cloud">
            {invoices.map((invoice) => (
              <tr key={invoice.id}>
                <td className="px-4 py-3">
                  <p className="font-semibold text-navy">{invoice.invoiceNumber}</p>
                  <p className="text-xs text-cloud-dark">Paket {invoice.hours} jam</p>
                </td>
                <td className="px-4 py-3">
                  <p className="font-semibold text-navy">{invoice.studentName}</p>
                  <p className="text-xs text-cloud-dark">{invoice.courseName}</p>
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{formatRupiah(invoice.amount)}</td>
                <td className="px-4 py-3">
                  <p>{formatDate(invoice.dueDate)}</p>
                  {invoice.isOverdue && <BadgeAtom tone="danger">Lewat jatuh tempo</BadgeAtom>}
                </td>
                <td className="px-4 py-3">
                  <BadgeAtom tone={statusTones[invoice.status]}>{formatPaymentStatus(invoice.status)}</BadgeAtom>
                </td>
                <td className="px-4 py-3 text-right">
                  <ButtonLinkAtom
                    href={`/admin/student-payments/form?id=${invoice.id}`}
                    variant="link"
                  >
                    {invoice.status === "void" ? "Lihat" : "Proses"}
                  </ButtonLinkAtom>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </CardAtom>
  );
}
