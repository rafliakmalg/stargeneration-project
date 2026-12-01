import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ButtonLinkAtom } from "@/components/atoms/ButtonLinkAtom";
import { LoadingAtom } from "@/components/atoms/LoadingAtom";
import { PageHeaderMolecule } from "@/components/molecules/PageHeaderMolecule";
import {
  PaymentProofFormOrganism,
  type PaymentProofFormState,
} from "@/components/organisms/PaymentProofFormOrganism";
import { createClient } from "@/lib/supabase/server";
import { formatActionError, formatRejectionNote } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Unggah Bukti Bayar",
};

const proofMimeTypes = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
];

export default function StudentInvoiceFormPage({ searchParams }: PageProps<"/student/student-payments/form">) {
  return (
    <>
      <PageHeaderMolecule
        actions={(
          <ButtonLinkAtom
            href="/student/student-payments"
            variant="secondary"
          >
            Kembali
          </ButtonLinkAtom>
        )}
        title="Unggah Bukti Bayar"
      />
      <Suspense fallback={<LoadingAtom />}>
        <StudentInvoiceForm searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function StudentInvoiceForm({ searchParams }: Pick<PageProps<"/student/student-payments/form">, "searchParams">) {
  const { id } = await searchParams;
  if (typeof id !== "string") {
    notFound();
  }
  const studentPaymentId = id;

  const supabase = await createClient();
  // RLS: invoice siswa lain tidak terbaca, jadi ikut 404.
  const {
    data: payment,
    error,
  } = await supabase
    .from("student_payments")
    .select("amount, due_date, hours, invoice_number, status, status_history, student_course:student_courses(course_id)")
    .eq("id", studentPaymentId)
    .maybeSingle();
  if (error || !payment) {
    notFound();
  }

  const { data: course } = await supabase
    .from("courses_for_student")
    .select("name")
    .eq("id", payment.student_course.course_id)
    .maybeSingle();

  async function uploadStudentPaymentProof(_state: PaymentProofFormState, formData: FormData): Promise<PaymentProofFormState> {
    "use server";
    const proof = formData.get("proof");
    if (!(proof instanceof File) || proof.size === 0) {
      return {
        error: "Pilih file bukti transfer.",
      };
    }
    if (!proofMimeTypes.includes(proof.type)) {
      return {
        error: "File harus JPG, PNG, WEBP, atau PDF.",
      };
    }
    if (proof.size > 5 * 1024 * 1024) {
      return {
        error: "Ukuran file maksimal 5 MB.",
      };
    }

    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) {
      redirect("/login");
    }

    // Folder pertama wajib id user: dicek policy Storage dan fungsi database.
    const extension = proof.name.includes(".") ? proof.name.split(".").pop() : "bin";
    const storagePath = `${userId}/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage
      .from("documents")
      .upload(storagePath, proof, {
        contentType: proof.type,
      });
    if (uploadError) {
      return {
        error: "File gagal diunggah. Coba lagi.",
      };
    }

    const { error: actionError } = await supabase.rpc("upload_student_payment_proof", {
      file_name: proof.name,
      mime_type: proof.type,
      size_bytes: proof.size,
      storage_path: storagePath,
      student_payment_id: studentPaymentId,
    });
    if (actionError) {
      // File yang sudah terunggah tidak dipakai, jadi dihapus lagi.
      await supabase.storage.from("documents").remove([storagePath]);
      return {
        error: formatActionError(actionError),
      };
    }
    redirect("/student/student-payments");
  }

  return (
    <PaymentProofFormOrganism
      blockedReason={payment.status === "unpaid" ? null : "Bukti hanya bisa diunggah untuk invoice yang belum dibayar."}
      cancelHref="/student/student-payments"
      invoice={{
        amount: payment.amount,
        courseName: course?.name ?? "-",
        dueDate: payment.due_date,
        hours: payment.hours,
        invoiceNumber: payment.invoice_number,
        rejectionNote: payment.status === "unpaid" ? formatRejectionNote(payment.status_history) : null,
      }}
      onSubmit={uploadStudentPaymentProof}
    />
  );
}
