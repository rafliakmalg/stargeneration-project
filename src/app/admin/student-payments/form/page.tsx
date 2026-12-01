import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ButtonLinkAtom } from "@/components/atoms/ButtonLinkAtom";
import { LoadingAtom } from "@/components/atoms/LoadingAtom";
import { PageHeaderMolecule } from "@/components/molecules/PageHeaderMolecule";
import {
  type AdminInvoiceAction,
  AdminInvoiceProcessOrganism,
  type AdminInvoiceProcessState,
} from "@/components/organisms/AdminInvoiceProcessOrganism";
import { createClient } from "@/lib/supabase/server";
import {
  formatActionError,
  formatDateInputWIB,
  formatDateWIB,
  formatPaymentMethod,
  formatPaymentStatus,
  isInvoiceOverdue,
} from "@/lib/utils";
import type { Database } from "@/types/database";
import { FormTemplate } from "@/components/templates/FormTemplate";

export const metadata: Metadata = {
  title: "Proses Invoice",
};

// Aksi yang diterima database untuk setiap status.
const actionsByStatus: Record<Database["public"]["Enums"]["enum_payment_status"], AdminInvoiceAction[]> = {
  paid: ["revert"],
  pending_verification: [
    "verify",
    "reject",
    "void",
  ],
  unpaid: [
    "verify",
    "void",
  ],
  void: [],
};

export default function AdminInvoiceFormPage({ searchParams }: PageProps<"/admin/student-payments/form">) {
  return (
    <FormTemplate>
      <>
        <PageHeaderMolecule
          actions={(
            <ButtonLinkAtom
              href="/admin/student-payments"
              variant="secondary"
            >
              Kembali
            </ButtonLinkAtom>
          )}
          title="Proses Invoice"
        />
        <Suspense fallback={<LoadingAtom />}>
          <AdminInvoiceForm searchParams={searchParams} />
        </Suspense>
      </>
    </FormTemplate>
  );
}

async function AdminInvoiceForm({ searchParams }: Pick<PageProps<"/admin/student-payments/form">, "searchParams">) {
  const { id } = await searchParams;
  if (typeof id !== "string") {
    notFound();
  }
  const studentPaymentId = id;

  const supabase = await createClient();
  const {
    data: payment,
    error,
  } = await supabase
    .from("student_payments")
    .select("amount, due_date, hours, invoice_number, paid_at, payment_method, payment_reference, status, status_history, proof:documents!student_payments_proof_document_id_fkey(file_name, mime_type, storage_path), student_course:student_courses(course:courses!student_courses_course_id_fkey(name), student:users!student_courses_student_id_fkey(name))")
    .eq("id", studentPaymentId)
    .maybeSingle();
  // id bukan uuid juga menghasilkan error, jadi keduanya dianggap tidak ditemukan.
  if (error || !payment) {
    notFound();
  }

  const history = (Array.isArray(payment.status_history) ? payment.status_history : []) as {
    note: string | null;
    status: Database["public"]["Enums"]["enum_payment_status"];
    updated_at: string;
    updated_by_id: string | null;
  }[];

  const actorIds = [...new Set(history.flatMap((entry) => (entry.updated_by_id ? [entry.updated_by_id] : [])))];
  const [actorsResult, proofUrlResult] = await Promise.all([
    actorIds.length > 0
      ? supabase
        .from("users")
        .select("id, name")
        .in("id", actorIds)
      : Promise.resolve({
        data: [],
      }),
    payment.proof
      ? supabase.storage
        .from("documents")
        .createSignedUrl(payment.proof.storage_path, 60 * 60)
      : Promise.resolve({
        data: null,
      }),
  ]);
  const actorNames = new Map((actorsResult.data ?? []).map((actor) => [actor.id, actor.name]));

  const today = formatDateInputWIB(new Date());

  async function processStudentPayment(_state: AdminInvoiceProcessState, formData: FormData): Promise<AdminInvoiceProcessState> {
    "use server";
    const read = (key: string) => String(formData.get(key) ?? "");
    const values = {
      note: read("note"),
      paidDate: read("paidDate"),
      paymentMethod: read("paymentMethod"),
      paymentReference: read("paymentReference"),
    };

    const supabase = await createClient();
    let result;
    switch (read("action") as AdminInvoiceAction) {
      case "verify":
        result = await supabase.rpc("verify_student_payment", {
          // Hari ini = pakai jam sekarang (default database); tanggal lampau = tengah hari WIB.
          paid_at: values.paidDate === formatDateInputWIB(new Date()) ? undefined : `${values.paidDate}T12:00:00+07:00`,
          payment_method: values.paymentMethod as Database["public"]["Enums"]["enum_payment_method"],
          payment_reference: values.paymentReference || undefined,
          student_payment_id: studentPaymentId,
        });
        break;
      case "reject":
        result = await supabase.rpc("reject_student_payment", {
          note: values.note,
          student_payment_id: studentPaymentId,
        });
        break;
      case "revert":
        result = await supabase.rpc("revert_student_payment", {
          note: values.note,
          student_payment_id: studentPaymentId,
        });
        break;
      case "void":
        result = await supabase.rpc("void_student_payment", {
          note: values.note,
          student_payment_id: studentPaymentId,
        });
        break;
      default:
        return {
          error: "Pilih aksi terlebih dahulu.",
          values,
        };
    }

    if (result.error) {
      return {
        error: formatActionError(result.error),
        values,
      };
    }
    redirect(`/admin/student-payments?status=${result.data.status}`);
  }

  return (
    <AdminInvoiceProcessOrganism
      actions={actionsByStatus[payment.status]}
      cancelHref="/admin/student-payments"
      history={history.toReversed().map((entry) => ({
        actorName: entry.updated_by_id ? actorNames.get(entry.updated_by_id) ?? "-" : "Sistem",
        at: formatDateWIB(entry.updated_at),
        label: formatPaymentStatus(entry.status),
        note: entry.note,
      }))}
      invoice={{
        amount: payment.amount,
        courseName: payment.student_course.course.name,
        dueDate: payment.due_date,
        hours: payment.hours,
        invoiceNumber: payment.invoice_number,
        isOverdue: isInvoiceOverdue(payment.due_date, payment.status),
        payment: payment.status === "paid" && payment.paid_at && payment.payment_method
          ? [
            formatPaymentMethod(payment.payment_method),
            formatDateWIB(payment.paid_at),
            payment.payment_reference,
          ].filter(Boolean).join(" · ")
          : null,
        status: payment.status,
        studentName: payment.student_course.student.name,
      }}
      onSubmit={processStudentPayment}
      proof={payment.proof && proofUrlResult.data
        ? {
          fileName: payment.proof.file_name,
          isImage: payment.proof.mime_type.startsWith("image/"),
          url: proofUrlResult.data.signedUrl,
        }
        : null}
      today={today}
    />
  );
}
