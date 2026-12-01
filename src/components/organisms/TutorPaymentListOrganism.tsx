import { BadgeAtom } from "@/components/atoms/BadgeAtom";
import { CardAtom } from "@/components/atoms/CardAtom";
import { formatPaymentStatus } from "@/lib/utils";
import type { Database } from "@/types/database";

export type TutorPaymentItem = {
  amountLabel: string;
  courseName: string;
  id: string;
  lines: {
    amountLabel: string;
    dayLabel: string;
    hoursLabel: string;
    rateLabel: string;
  }[];
  monthLabel: string;
  paidLabel: string | null;
  paymentNumber: string;
  proofUrl: string | null;
  status: Database["public"]["Enums"]["enum_payment_status"];
};

type TutorPaymentListOrganismProps = {
  payments: TutorPaymentItem[];
};

const statusTones = {
  paid: "success",
  pending_verification: "gold",
  unpaid: "navy",
  void: "muted",
} as const;

export function TutorPaymentListOrganism({ payments }: TutorPaymentListOrganismProps) {
  if (payments.length === 0) {
    return (
      <CardAtom>
        <p className="text-sm text-cloud-dark">Belum ada bayaran. Bayaran muncul setelah logbook bulanan di-approve admin.</p>
      </CardAtom>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {payments.map((payment) => (
        <CardAtom key={payment.id}>
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-cloud-dark">{payment.paymentNumber} · {payment.monthLabel}</p>
                <h2 className="text-base font-bold text-navy">{payment.courseName}</h2>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold tabular-nums">{payment.amountLabel}</p>
                <BadgeAtom tone={statusTones[payment.status]}>{formatPaymentStatus(payment.status)}</BadgeAtom>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] text-left text-sm">
                <thead className="border-b border-cloud text-xs uppercase tracking-wide text-cloud-dark">
                  <tr>
                    <th className="py-2 font-semibold">Les</th>
                    <th className="py-2 text-right font-semibold">Durasi × tarif</th>
                    <th className="py-2 text-right font-semibold">Bayaran</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cloud">
                  {payment.lines.map((line, index) => (
                    <tr key={index}>
                      <td className="py-2">{line.dayLabel}</td>
                      <td className="py-2 text-right tabular-nums">{line.hoursLabel} × {line.rateLabel}</td>
                      <td className="py-2 text-right tabular-nums">{line.amountLabel}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {(payment.paidLabel || payment.proofUrl) && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-cloud pt-3 text-xs text-cloud-dark">
                {payment.paidLabel && <p>Dibayar {payment.paidLabel}</p>}
                {payment.proofUrl && (
                  <a
                    className="font-semibold text-navy underline-offset-4 hover:underline"
                    href={payment.proofUrl}
                    rel="noreferrer"
                    target="_blank"
                  >
                    Lihat bukti transfer
                  </a>
                )}
              </div>
            )}
          </div>
        </CardAtom>
      ))}
    </div>
  );
}
