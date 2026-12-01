import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingAtom } from "@/components/atoms/LoadingAtom";
import { PageHeaderMolecule } from "@/components/molecules/PageHeaderMolecule";
import { PaymentInstructionMolecule } from "@/components/molecules/PaymentInstructionMolecule";
import { type StudentInvoiceItem, StudentInvoiceListOrganism } from "@/components/organisms/StudentInvoiceListOrganism";
import { createClient } from "@/lib/supabase/server";
import { formatRejectionNote, isInvoiceOverdue } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Invoice",
};

export default function StudentInvoicesPage() {
  return (
    <>
      <PageHeaderMolecule
        description="Tagihan paket jam dari setiap kelas yang Anda ikuti."
        title="Invoice"
      />
      <div className="mb-4">
        <PaymentInstructionMolecule />
      </div>
      <Suspense fallback={<LoadingAtom />}>
        <StudentInvoicesContent />
      </Suspense>
    </>
  );
}

async function StudentInvoicesContent() {
  const supabase = await createClient();
  // RLS hanya mengembalikan invoice milik siswa yang login.
  const [paymentsResult, coursesResult] = await Promise.all([
    supabase
      .from("student_payments")
      .select("id, amount, due_date, hours, invoice_number, status, status_history, student_course:student_courses(course_id), proof:documents!student_payments_proof_document_id_fkey(storage_path)")
      .order("created_at", {
        ascending: false,
      }),
    supabase
      .from("get_courses_for_student")
      .select("id, name"),
  ]);
  if (paymentsResult.error) {
    throw new Error(paymentsResult.error.message);
  }
  if (coursesResult.error) {
    throw new Error(coursesResult.error.message);
  }

  const courseNames = new Map(coursesResult.data.map((course) => [course.id, course.name]));

  // Bucket privat: tautan bukti dibuat sementara (1 jam) untuk siswa pemiliknya.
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

  const invoices = paymentsResult.data.map((payment): StudentInvoiceItem => ({
    amount: payment.amount,
    courseName: courseNames.get(payment.student_course.course_id) ?? "-",
    dueDate: payment.due_date,
    hours: payment.hours,
    id: payment.id,
    invoiceNumber: payment.invoice_number,
    isOverdue: isInvoiceOverdue(payment.due_date, payment.status),
    proofUrl: payment.proof ? proofUrls.get(payment.proof.storage_path) ?? null : null,
    rejectionNote: formatRejectionNote(payment.status_history),
    status: payment.status,
  }));

  return <StudentInvoiceListOrganism invoices={invoices} />;
}
