import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ButtonLinkAtom } from "@/components/atoms/ButtonLinkAtom";
import { LoadingAtom } from "@/components/atoms/LoadingAtom";
import { PageHeaderMolecule } from "@/components/molecules/PageHeaderMolecule";
import {
  EnrollmentFormOrganism,
  type EnrollmentFormState,
} from "@/components/organisms/EnrollmentFormOrganism";
import {
  PaymentProofFormOrganism,
  type PaymentProofFormState,
} from "@/components/organisms/PaymentProofFormOrganism";
import { createClient } from "@/lib/supabase/server";
import { formatActionError, formatRejectionNote } from "@/lib/utils";
import { FormTemplate } from "@/components/templates/FormTemplate";

// Dengan ?id = unggah bukti invoice itu; tanpa ?id dengan ?student_course_id = perpanjang paket (invoice baru).
export async function generateMetadata({
  searchParams,
}: PageProps<"/student/student-payments/form">): Promise<Metadata> {
  const { id } = await searchParams;
  return {
    title: id ? "Unggah Bukti Bayar" : "Perpanjang Paket",
  };
}

const proofMimeTypes = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
];

export default function StudentPaymentFormPage({ searchParams }: PageProps<"/student/student-payments/form">) {
  return (
    <FormTemplate>
      <Suspense fallback={<LoadingAtom />}>
        <StudentPaymentForm searchParams={searchParams} />
      </Suspense>
    </FormTemplate>
  );
}

// Judul ikut di sini karena bergantung pada ?id.
async function StudentPaymentForm({ searchParams }: Pick<PageProps<"/student/student-payments/form">, "searchParams">) {
  const {
    id,
    student_course_id: studentCourseId,
  } = await searchParams;

  let form;
  if (typeof id === "string") {
    form = <StudentPaymentProofForm studentPaymentId={id} />;
  } else if (typeof studentCourseId === "string") {
    form = <StudentRenewalForm studentCourseId={studentCourseId} />;
  } else {
    notFound();
  }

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
        title={typeof id === "string" ? "Unggah Bukti Bayar" : "Perpanjang Paket"}
      />
      {form}
    </>
  );
}

async function StudentRenewalForm({ studentCourseId }: { studentCourseId: string }) {
  const supabase = await createClient();
  // RLS: pendaftaran siswa lain tidak terbaca, jadi ikut 404.
  const {
    data: enrollment,
    error,
  } = await supabase
    .from("student_courses")
    .select("course_id, status")
    .eq("id", studentCourseId)
    .maybeSingle();
  if (error || !enrollment) {
    notFound();
  }

  const { data: course } = await supabase
    .from("get_courses_for_student")
    .select("is_active, level, mode, name, student_hourly_rate, tutor_id")
    .eq("id", enrollment.course_id)
    .maybeSingle();
  if (!course) {
    notFound();
  }
  const { data: tutor } = await supabase
    .from("users")
    .select("name")
    .eq("id", course.tutor_id)
    .maybeSingle();

  // Hanya untuk pesan di layar; database tetap menolak.
  let blockedReason: string | null = null;
  if (enrollment.status !== "active") {
    blockedReason = "Pendaftaran Anda di kelas ini sudah dibatalkan. Daftar ulang lewat halaman Kelas.";
  } else if (!course.is_active) {
    blockedReason = "Kelas sudah diarsipkan.";
  }

  async function createStudentPayment(_state: EnrollmentFormState, formData: FormData): Promise<EnrollmentFormState> {
    "use server";
    const hours = String(formData.get("hours") ?? "");
    const supabase = await createClient();
    const { error } = await supabase.rpc("create_student_payment", {
      hours: Number(hours),
      student_course_id: studentCourseId,
    });
    if (error) {
      return {
        error: formatActionError(error),
        hours,
      };
    }
    redirect("/student/student-payments");
  }

  return (
    <EnrollmentFormOrganism
      blockedReason={blockedReason}
      cancelHref="/student/student-payments"
      course={{
        level: course.level,
        mode: course.mode,
        name: course.name,
        studentHourlyRate: course.student_hourly_rate,
        tutorName: tutor?.name ?? "-",
      }}
      info="Invoice baru memakai tarif kelas yang berlaku sekarang; sisa jam Anda tetap tersimpan dan ditambah paket ini."
      onSubmit={createStudentPayment}
      submitLabel="Buat invoice perpanjangan"
    />
  );
}

async function StudentPaymentProofForm({ studentPaymentId }: { studentPaymentId: string }) {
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
    .from("get_courses_for_student")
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
