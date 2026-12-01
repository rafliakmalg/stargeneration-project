import { BadgeAtom } from "@/components/atoms/BadgeAtom";
import { ButtonAtom } from "@/components/atoms/ButtonAtom";
import { ButtonLinkAtom } from "@/components/atoms/ButtonLinkAtom";
import { CardAtom } from "@/components/atoms/CardAtom";
import { formatPaymentStatus, formatRupiah } from "@/lib/utils";
import type { Database } from "@/types/database";

export type AdminTutorPaymentRow = {
  amount: number;
  courseName: string;
  id: string;
  lessonCount: number;
  monthLabel: string;
  paidLabel: string | null;
  paymentNumber: string;
  status: Database["public"]["Enums"]["enum_payment_status"];
  tutorName: string;
};

type AdminTutorPaymentTableOrganismProps = {
  emptyMessage: string;
  isSelectable: boolean;
  payments: AdminTutorPaymentRow[];
};

// Pilihan tagihan dikirim sebagai ?id=…&id=… ke halaman form, jadi tidak perlu JavaScript di browser.
export function AdminTutorPaymentTableOrganism({
  emptyMessage,
  isSelectable,
  payments,
}: AdminTutorPaymentTableOrganismProps) {
  if (payments.length === 0) {
    return (
      <CardAtom>
        <p className="text-sm text-cloud-dark">{emptyMessage}</p>
      </CardAtom>
    );
  }

  return (
    <form
      action="/admin/tutor-payments/form"
      className="flex flex-col gap-4"
    >
      <CardAtom padded={false}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-cloud text-xs uppercase tracking-wide text-cloud-dark">
              <tr>
                {isSelectable && (
                  <th className="w-10 px-4 py-3">
                    <span className="sr-only">Pilih</span>
                  </th>
                )}
                <th className="px-4 py-3 font-semibold">Tagihan</th>
                <th className="px-4 py-3 font-semibold">Tutor & kelas</th>
                <th className="px-4 py-3 text-right font-semibold">Total</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3">
                  <span className="sr-only">Aksi</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cloud">
              {payments.map((payment) => (
                <tr key={payment.id}>
                  {isSelectable && (
                    <td className="px-4 py-3">
                      <input
                        aria-label={`Pilih ${payment.paymentNumber}`}
                        className="size-4 accent-navy"
                        name="id"
                        type="checkbox"
                        value={payment.id}
                      />
                    </td>
                  )}
                  <td className="px-4 py-3">
                    <p className="font-semibold text-navy">{payment.paymentNumber}</p>
                    <p className="text-xs text-cloud-dark">{payment.monthLabel} · {payment.lessonCount} les</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-navy">{payment.tutorName}</p>
                    <p className="text-xs text-cloud-dark">{payment.courseName}</p>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatRupiah(payment.amount)}</td>
                  <td className="px-4 py-3">
                    <BadgeAtom tone={payment.status === "paid" ? "success" : "navy"}>{formatPaymentStatus(payment.status)}</BadgeAtom>
                    {payment.paidLabel && <p className="mt-1 text-xs text-cloud-dark">{payment.paidLabel}</p>}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <ButtonLinkAtom
                      href={`/admin/tutor-payments/form?id=${payment.id}`}
                      variant="link"
                    >
                      {payment.status === "paid" ? "Lihat" : "Lunasi"}
                    </ButtonLinkAtom>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardAtom>
      {isSelectable && (
        <div className="flex justify-end">
          <ButtonAtom type="submit">Lunasi tagihan terpilih</ButtonAtom>
        </div>
      )}
    </form>
  );
}
