import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingAtom } from "@/components/atoms/LoadingAtom";
import { PageHeaderMolecule } from "@/components/molecules/PageHeaderMolecule";
import { StatCardMolecule } from "@/components/molecules/StatCardMolecule";
import { TabsMolecule } from "@/components/molecules/TabsMolecule";
import { type AdminInvoiceRow, AdminInvoiceTableOrganism } from "@/components/organisms/AdminInvoiceTableOrganism";
import { createClient } from "@/lib/supabase/server";
import { formatRupiah, isInvoiceOverdue } from "@/lib/utils";
import type { Database } from "@/types/database";

export const metadata: Metadata = {
  title: "Invoice",
};

type PaymentStatus = Database["public"]["Enums"]["enum_payment_status"];

const tabStatuses: {
  emptyMessage: string;
  label: string;
  status: PaymentStatus;
}[] = [
  {
    emptyMessage: "Tidak ada bukti bayar yang menunggu verifikasi.",
    label: "Perlu verifikasi",
    status: "pending_verification",
  },
  {
    emptyMessage: "Tidak ada invoice yang belum dibayar.",
    label: "Belum dibayar",
    status: "unpaid",
  },
  {
    emptyMessage: "Belum ada invoice lunas.",
    label: "Lunas",
    status: "paid",
  },
  {
    emptyMessage: "Belum ada invoice yang di-void.",
    label: "Void",
    status: "void",
  },
];

export default function AdminInvoicesPage({ searchParams }: PageProps<"/admin/student-payments">) {
  return (
    <>
      <PageHeaderMolecule
        description="Tagihan paket jam semua siswa. Verifikasi bukti bayar atau tandai lunas di sini."
        title="Invoice"
      />
      <Suspense fallback={<LoadingAtom />}>
        <AdminInvoicesContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function AdminInvoicesContent({ searchParams }: Pick<PageProps<"/admin/student-payments">, "searchParams">) {
  const { status } = await searchParams;
  const activeTab = tabStatuses.find((tab) => tab.status === status) ?? tabStatuses[0];

  const supabase = await createClient();
  const [paymentsResult, openPaymentsResult] = await Promise.all([
    supabase
      .from("student_payments")
      .select("id, amount, due_date, hours, invoice_number, status, student_course:student_courses(course:courses!student_courses_course_id_fkey(name), student:users!student_courses_student_id_fkey(name))")
      .eq("status", activeTab.status)
      .order("created_at", {
        ascending: activeTab.status === "pending_verification",
      }),
    // Untuk kartu ringkasan: semua invoice yang uangnya belum masuk.
    supabase
      .from("student_payments")
      .select("amount, due_date, status")
      .in("status", ["pending_verification", "unpaid"]),
  ]);
  if (paymentsResult.error) {
    throw new Error(paymentsResult.error.message);
  }
  if (openPaymentsResult.error) {
    throw new Error(openPaymentsResult.error.message);
  }

  const unpaid = openPaymentsResult.data.filter((payment) => payment.status === "unpaid");
  const unpaidAmount = unpaid.reduce((total, payment) => total + payment.amount, 0);
  const overdueCount = unpaid.filter((payment) => isInvoiceOverdue(payment.due_date, payment.status)).length;
  const pendingCount = openPaymentsResult.data.length - unpaid.length;

  const invoices = paymentsResult.data.map((payment): AdminInvoiceRow => ({
    amount: payment.amount,
    courseName: payment.student_course.course.name,
    dueDate: payment.due_date,
    hours: payment.hours,
    id: payment.id,
    invoiceNumber: payment.invoice_number,
    isOverdue: isInvoiceOverdue(payment.due_date, payment.status),
    status: payment.status,
    studentName: payment.student_course.student.name,
  }));

  const tabs = tabStatuses.map((tab) => ({
    href: `/admin/student-payments?status=${tab.status}`,
    isActive: tab.status === activeTab.status,
    label: tab.label,
  }));

  return (
    <>
      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <StatCardMolecule
          hint={`${unpaid.length} invoice · ${overdueCount} lewat jatuh tempo`}
          label="Belum dibayar"
          tone={overdueCount > 0 ? "danger" : "navy"}
          value={formatRupiah(unpaidAmount)}
        />
        <StatCardMolecule
          hint="Bukti bayar dari siswa yang perlu dicek"
          label="Menunggu verifikasi"
          value={`${pendingCount} invoice`}
        />
      </div>
      <TabsMolecule items={tabs} />
      <AdminInvoiceTableOrganism
        emptyMessage={activeTab.emptyMessage}
        invoices={invoices}
      />
    </>
  );
}
