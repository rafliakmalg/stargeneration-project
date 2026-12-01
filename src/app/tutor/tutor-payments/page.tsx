import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingAtom } from "@/components/atoms/LoadingAtom";
import { PageHeaderMolecule } from "@/components/molecules/PageHeaderMolecule";
import { StatCardMolecule } from "@/components/molecules/StatCardMolecule";
import { type TutorPaymentItem, TutorPaymentListOrganism } from "@/components/organisms/TutorPaymentListOrganism";
import { createClient } from "@/lib/supabase/server";
import {
  formatDateWIB,
  formatDayWIB,
  formatHours,
  formatMonth,
  formatRupiah,
} from "@/lib/utils";

export const metadata: Metadata = {
  title: "Bayaran",
};

export default function TutorPaymentsPage() {
  return (
    <>
      <PageHeaderMolecule
        description="Bayaran = durasi les × tarif tutor yang terkunci di les itu, dihitung sekali saat logbook bulanan di-approve."
        title="Bayaran"
      />
      <Suspense fallback={<LoadingAtom />}>
        <TutorPaymentsContent />
      </Suspense>
    </>
  );
}

async function TutorPaymentsContent() {
  const supabase = await createClient();
  // RLS: hanya tagihan dan rincian bayaran milik tutor yang login.
  const [paymentsResult, coursesResult] = await Promise.all([
    supabase
      .from("tutor_payments")
      .select("id, amount, paid_at, payment_number, status, logbook:logbooks!tutor_payments_logbook_id_fkey(course_id, month), proof:documents!tutor_payments_proof_document_id_fkey(storage_path), tutor_earnings(amount, hourly_rate, hours, schedule:schedules!tutor_earnings_schedule_id_fkey(starts_at))")
      .order("created_at", {
        ascending: false,
      }),
    supabase
      .from("get_courses_for_tutor")
      .select("id, name"),
  ]);
  if (paymentsResult.error) {
    throw new Error(paymentsResult.error.message);
  }

  const courseNames = new Map((coursesResult.data ?? []).map((course) => [course.id, course.name]));

  // Bucket privat: tautan bukti transfer dibuat sementara (1 jam).
  const proofPaths = paymentsResult.data.flatMap((payment) => (payment.proof ? [payment.proof.storage_path] : []));
  const proofUrls = new Map<string, string>();
  if (proofPaths.length > 0) {
    const { data: signedUrls } = await supabase.storage
      .from("documents")
      .createSignedUrls(proofPaths, 60 * 60);
    for (const signedUrl of signedUrls ?? []) {
      if (signedUrl.path && signedUrl.signedUrl) {
        proofUrls.set(signedUrl.path, signedUrl.signedUrl);
      }
    }
  }

  const activePayments = paymentsResult.data.filter((payment) => payment.status !== "void");
  const totalAmount = activePayments.reduce((total, payment) => total + payment.amount, 0);
  const paidAmount = activePayments.filter((payment) => payment.status === "paid").reduce((total, payment) => total + payment.amount, 0);

  const payments = paymentsResult.data.map((payment): TutorPaymentItem => ({
    amountLabel: formatRupiah(payment.amount),
    courseName: payment.logbook ? courseNames.get(payment.logbook.course_id) ?? "-" : "-",
    id: payment.id,
    lines: payment.tutor_earnings
      .toSorted((first, second) => (first.schedule?.starts_at ?? "").localeCompare(second.schedule?.starts_at ?? ""))
      .map((earning) => ({
        amountLabel: formatRupiah(earning.amount),
        dayLabel: earning.schedule ? formatDayWIB(earning.schedule.starts_at) : "-",
        hoursLabel: formatHours(earning.hours),
        rateLabel: formatRupiah(earning.hourly_rate),
      })),
    monthLabel: payment.logbook ? formatMonth(payment.logbook.month) : "-",
    paidLabel: payment.paid_at ? formatDateWIB(payment.paid_at) : null,
    paymentNumber: payment.payment_number,
    proofUrl: payment.proof ? proofUrls.get(payment.proof.storage_path) ?? null : null,
    status: payment.status,
  }));

  return (
    <>
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCardMolecule
          hint="Dari logbook yang sudah di-approve"
          label="Total bayaran"
          value={formatRupiah(totalAmount)}
        />
        <StatCardMolecule
          label="Sudah ditransfer"
          value={formatRupiah(paidAmount)}
        />
        <StatCardMolecule
          label="Belum ditransfer"
          value={formatRupiah(totalAmount - paidAmount)}
        />
      </div>
      <TutorPaymentListOrganism payments={payments} />
    </>
  );
}
