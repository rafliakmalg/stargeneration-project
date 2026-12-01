import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingAtom } from "@/components/atoms/LoadingAtom";
import { PageHeaderMolecule } from "@/components/molecules/PageHeaderMolecule";
import { StatCardMolecule } from "@/components/molecules/StatCardMolecule";
import { TabsMolecule } from "@/components/molecules/TabsMolecule";
import { type AdminTutorPaymentRow, AdminTutorPaymentTableOrganism } from "@/components/organisms/AdminTutorPaymentTableOrganism";
import { createClient } from "@/lib/supabase/server";
import {
  formatDateWIB,
  formatMonth,
  formatPaymentMethod,
  formatRupiah,
} from "@/lib/utils";

export const metadata: Metadata = {
  title: "Bayaran Tutor",
};

const tabStatuses = [
  {
    emptyMessage: "Semua bayaran tutor sudah ditransfer.",
    label: "Belum dibayar",
    status: "unpaid",
  },
  {
    emptyMessage: "Belum ada bayaran tutor yang lunas.",
    label: "Lunas",
    status: "paid",
  },
] as const;

export default function AdminTutorPaymentsPage({ searchParams }: PageProps<"/admin/tutor-payments">) {
  return (
    <>
      <PageHeaderMolecule
        description="Tagihan dibuat otomatis saat logbook bulanan di-approve. Pilih beberapa tagihan untuk dilunasi dengan satu bukti transfer."
        title="Bayaran Tutor"
      />
      <Suspense fallback={<LoadingAtom />}>
        <AdminTutorPaymentsContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function AdminTutorPaymentsContent({ searchParams }: Pick<PageProps<"/admin/tutor-payments">, "searchParams">) {
  const { status } = await searchParams;
  const activeTab = tabStatuses.find((tab) => tab.status === status) ?? tabStatuses[0];

  const supabase = await createClient();
  const [paymentsResult, unpaidResult] = await Promise.all([
    supabase
      .from("tutor_payments")
      .select("id, amount, paid_at, payment_method, payment_number, status, logbook:logbooks!tutor_payments_logbook_id_fkey(month, course:courses!logbooks_course_id_fkey(name)), tutor:users!tutor_payments_tutor_id_fkey(name), tutor_earnings(id)")
      .eq("status", activeTab.status)
      .order("created_at", {
        ascending: activeTab.status === "unpaid",
      }),
    // Untuk kartu ringkasan: semua bayaran yang belum ditransfer.
    supabase
      .from("tutor_payments")
      .select("amount, tutor_id")
      .eq("status", "unpaid"),
  ]);
  if (paymentsResult.error) {
    throw new Error(paymentsResult.error.message);
  }

  const unpaidPayments = unpaidResult.data ?? [];
  const unpaidAmount = unpaidPayments.reduce((total, payment) => total + payment.amount, 0);
  const unpaidTutorCount = new Set(unpaidPayments.map((payment) => payment.tutor_id)).size;

  const payments = paymentsResult.data.map((payment): AdminTutorPaymentRow => ({
    amount: payment.amount,
    courseName: payment.logbook.course.name,
    id: payment.id,
    lessonCount: payment.tutor_earnings.length,
    monthLabel: formatMonth(payment.logbook.month),
    paidLabel: payment.paid_at && payment.payment_method
      ? `${formatPaymentMethod(payment.payment_method)} · ${formatDateWIB(payment.paid_at)}`
      : null,
    paymentNumber: payment.payment_number,
    status: payment.status,
    tutorName: payment.tutor.name,
  }));

  return (
    <>
      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <StatCardMolecule
          hint={`${unpaidPayments.length} tagihan`}
          label="Belum ditransfer"
          value={formatRupiah(unpaidAmount)}
        />
        <StatCardMolecule
          label="Tutor menunggu bayaran"
          value={String(unpaidTutorCount)}
        />
      </div>
      <TabsMolecule items={tabStatuses.map((tab) => ({
        href: `/admin/tutor-payments?status=${tab.status}`,
        isActive: tab.status === activeTab.status,
        label: tab.label,
      }))}
      />
      <AdminTutorPaymentTableOrganism
        emptyMessage={activeTab.emptyMessage}
        isSelectable={activeTab.status === "unpaid"}
        payments={payments}
      />
    </>
  );
}
