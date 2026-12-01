import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoadingAtom } from "@/components/atoms/LoadingAtom";
import { PageHeaderMolecule } from "@/components/molecules/PageHeaderMolecule";
import { StatCardMolecule } from "@/components/molecules/StatCardMolecule";
import { TabsMolecule } from "@/components/molecules/TabsMolecule";
import { type AdminProfitRow, AdminProfitTableOrganism } from "@/components/organisms/AdminProfitTableOrganism";
import { createClient } from "@/lib/supabase/server";
import {
  formatDateInputWIB,
  formatMonth,
  formatRupiah,
  isInvoiceOverdue,
  isScheduleMissed,
} from "@/lib/utils";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function AdminDashboardPage({ searchParams }: PageProps<"/admin/dashboard">) {
  return (
    <>
      <PageHeaderMolecule
        description="Antrean kerja hari ini dan profit per kelas."
        title="Dashboard"
      />
      <Suspense fallback={<LoadingAtom />}>
        <AdminDashboardContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

// Bulan WIB dalam bentuk tanggal 1, sama seperti kolom logbooks.month.
function getMonthWIB(date: Date | string): string {
  return `${formatDateInputWIB(new Date(date)).slice(0, 7)}-01`;
}

async function AdminDashboardContent({ searchParams }: Pick<PageProps<"/admin/dashboard">, "searchParams">) {
  const { month } = await searchParams;

  const supabase = await createClient();
  const [
    studentPaymentsResult,
    logbooksResult,
    scheduledResult,
    tutorPaymentsResult,
    completedResult,
  ] = await Promise.all([
    supabase
      .from("student_payments")
      .select("amount, due_date, paid_at, status")
      .in("status", ["pending_verification", "unpaid", "paid"]),
    supabase
      .from("logbooks")
      .select("course_id, month, status"),
    supabase
      .from("schedules")
      .select("starts_at")
      .eq("status", "scheduled"),
    supabase
      .from("tutor_payments")
      .select("amount")
      .eq("status", "unpaid"),
    supabase
      .from("schedules")
      .select("id, course_id, duration_hours, starts_at, tutor_hourly_rate, course:courses!schedules_course_id_fkey(name), student_schedules(hourly_rate, hours)")
      .eq("status", "completed"),
  ]);
  if (completedResult.error) {
    throw new Error(completedResult.error.message);
  }
  const now = new Date();

  const studentPayments = studentPaymentsResult.data ?? [];
  const logbooks = logbooksResult.data ?? [];
  const pendingProofCount = studentPayments.filter((payment) => payment.status === "pending_verification").length;
  const overduePayments = studentPayments.filter((payment) => isInvoiceOverdue(payment.due_date, payment.status));
  const submittedLogbookCount = logbooks.filter((logbook) => logbook.status === "submitted").length;
  const missedCount = (scheduledResult.data ?? []).filter((schedule) => isScheduleMissed(now, schedule.starts_at)).length;
  const unpaidTutorAmount = (tutorPaymentsResult.data ?? []).reduce((total, payment) => total + payment.amount, 0);

  // Pilihan bulan: bulan ini + bulan yang punya les terlaksana, terbaru di depan.
  const currentMonth = getMonthWIB(now);
  const months = [...new Set([currentMonth, ...completedResult.data.map((schedule) => getMonthWIB(schedule.starts_at))])]
    .toSorted()
    .toReversed()
    .slice(0, 6);
  const activeMonth = typeof month === "string" && months.includes(month) ? month : months[0];

  const approvedLogbooks = new Set(logbooks
    .filter((logbook) => logbook.status === "approved")
    .map((logbook) => `${logbook.course_id}|${logbook.month}`));

  const rowsByCourse = new Map<string, AdminProfitRow>();
  for (const schedule of completedResult.data) {
    if (getMonthWIB(schedule.starts_at) !== activeMonth) {
      continue;
    }
    const row = rowsByCourse.get(schedule.course_id) ?? {
      courseId: schedule.course_id,
      courseName: schedule.course.name,
      isFinal: approvedLogbooks.has(`${schedule.course_id}|${activeMonth}`),
      lessonCount: 0,
      revenue: 0,
      tutorCost: 0,
    };
    row.lessonCount += 1;
    row.revenue += schedule.student_schedules.reduce((total, studentSchedule) => total + studentSchedule.hours * studentSchedule.hourly_rate, 0);
    row.tutorCost += (schedule.duration_hours ?? 0) * schedule.tutor_hourly_rate;
    rowsByCourse.set(schedule.course_id, row);
  }
  const profitRows = [...rowsByCourse.values()].toSorted((first, second) => first.courseName.localeCompare(second.courseName));

  const cashIn = studentPayments
    .filter((payment) => payment.status === "paid" && payment.paid_at && getMonthWIB(payment.paid_at) === activeMonth)
    .reduce((total, payment) => total + payment.amount, 0);

  const queueCards = [
    {
      hint: "Bukti bayar siswa",
      href: "/admin/student-payments?status=pending_verification",
      label: "Perlu verifikasi",
      value: String(pendingProofCount),
    },
    {
      hint: overduePayments.length > 0 ? `${formatRupiah(overduePayments.reduce((total, payment) => total + payment.amount, 0))} belum masuk` : "Tidak ada",
      href: "/admin/student-payments?status=unpaid",
      label: "Invoice lewat jatuh tempo",
      tone: overduePayments.length > 0 ? "danger" as const : undefined,
      value: String(overduePayments.length),
    },
    {
      hint: "Menunggu review",
      href: "/admin/logbooks",
      label: "Logbook",
      value: String(submittedLogbookCount),
    },
    {
      hint: "Tidak pernah dimulai",
      href: "/admin/schedules",
      label: "Les terlewat",
      tone: missedCount > 0 ? "danger" as const : undefined,
      value: String(missedCount),
    },
    {
      hint: "Belum ditransfer",
      href: "/admin/tutor-payments",
      label: "Bayaran tutor",
      value: formatRupiah(unpaidTutorAmount),
    },
  ];

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <h2 className="text-base font-bold">Perlu ditindaklanjuti</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
          {queueCards.map((card) => (
            <Link
              className="rounded-card transition-shadow hover:shadow-md focus:outline-2 focus:outline-gold/60"
              href={card.href}
              key={card.href}
            >
              <StatCardMolecule
                hint={card.hint}
                label={card.label}
                tone={card.tone}
                value={card.value}
              />
            </Link>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-bold">Profit per kelas</h2>
          <p className="text-sm text-cloud-dark">
            Uang masuk dari invoice lunas di {formatMonth(activeMonth)}:
            {" "}
            <span className="font-semibold text-navy">{formatRupiah(cashIn)}</span>
          </p>
        </div>
        <TabsMolecule items={months.map((item) => ({
          href: `/admin/dashboard?month=${item}`,
          isActive: item === activeMonth,
          label: formatMonth(item),
        }))}
        />
        <AdminProfitTableOrganism rows={profitRows} />
      </section>
    </div>
  );
}
