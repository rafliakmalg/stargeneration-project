import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { AlertAtom } from "@/components/atoms/AlertAtom";
import { ButtonLinkAtom } from "@/components/atoms/ButtonLinkAtom";
import { LoadingAtom } from "@/components/atoms/LoadingAtom";
import { PageHeaderMolecule } from "@/components/molecules/PageHeaderMolecule";
import {
  AdminTutorPaymentProcessOrganism,
  type AdminTutorPaymentProcessState,
} from "@/components/organisms/AdminTutorPaymentProcessOrganism";
import { FormTemplate } from "@/components/templates/FormTemplate";
import { createClient } from "@/lib/supabase/server";
import {
  formatActionError,
  formatDateInputWIB,
  formatDateWIB,
  formatDayWIB,
  formatHours,
  formatMonth,
  formatPaymentMethod,
  formatRupiah,
} from "@/lib/utils";
import type { Database } from "@/types/database";

export const metadata: Metadata = {
  title: "Proses Bayaran Tutor",
};

const proofMimeTypes = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
];

export default function AdminTutorPaymentFormPage({ searchParams }: PageProps<"/admin/tutor-payments/form">) {
  return (
    <FormTemplate>
      <PageHeaderMolecule
        actions={(
          <ButtonLinkAtom
            href="/admin/tutor-payments"
            variant="secondary"
          >
            Kembali
          </ButtonLinkAtom>
        )}
        title="Proses Bayaran Tutor"
      />
      <Suspense fallback={<LoadingAtom />}>
        <AdminTutorPaymentForm searchParams={searchParams} />
      </Suspense>
    </FormTemplate>
  );
}

async function AdminTutorPaymentForm({ searchParams }: Pick<PageProps<"/admin/tutor-payments/form">, "searchParams">) {
  const { id } = await searchParams;
  // Satu tagihan (?id=…) atau beberapa sekaligus dari daftar (?id=…&id=…).
  const tutorPaymentIds = [...new Set(Array.isArray(id) ? id : id ? [id] : [])];
  if (tutorPaymentIds.length === 0) {
    notFound();
  }

  const supabase = await createClient();
  const {
    data: payments,
    error,
  } = await supabase
    .from("tutor_payments")
    .select("id, amount, paid_at, payment_method, payment_number, payment_reference, status, logbook:logbooks!tutor_payments_logbook_id_fkey(month, course:courses!logbooks_course_id_fkey(name)), proof:documents!tutor_payments_proof_document_id_fkey(file_name, storage_path), tutor:users!tutor_payments_tutor_id_fkey(name), tutor_earnings(amount, hourly_rate, hours, schedule:schedules!tutor_earnings_schedule_id_fkey(starts_at))")
    .in("id", tutorPaymentIds)
    .order("payment_number");
  // id bukan uuid juga menghasilkan error, jadi keduanya dianggap tidak ditemukan.
  if (error || payments.length !== tutorPaymentIds.length) {
    notFound();
  }

  const isRevert = payments.length === 1 && payments[0].status === "paid";
  if (!isRevert && payments.some((payment) => payment.status !== "unpaid")) {
    return <AlertAtom>Tagihan yang sudah Lunas hanya bisa dibuka satu per satu. Kembali ke daftar dan pilih tagihan Belum dibayar saja.</AlertAtom>;
  }

  const paidPayment = isRevert ? payments[0] : null;
  const { data: proofUrl } = paidPayment?.proof
    ? await supabase.storage
      .from("documents")
      .createSignedUrl(paidPayment.proof.storage_path, 60 * 60)
    : {
      data: null,
    };

  const today = formatDateInputWIB(new Date());

  async function processTutorPayments(_state: AdminTutorPaymentProcessState, formData: FormData): Promise<AdminTutorPaymentProcessState> {
    "use server";
    const read = (key: string) => String(formData.get(key) ?? "");
    const values = {
      note: read("note"),
      paidDate: read("paidDate"),
      paymentMethod: read("paymentMethod"),
      paymentReference: read("paymentReference"),
    };

    const supabase = await createClient();

    if (isRevert) {
      const { error: revertError } = await supabase.rpc("revert_tutor_payment", {
        note: values.note,
        tutor_payment_id: tutorPaymentIds[0],
      });
      if (revertError) {
        return {
          error: formatActionError(revertError),
          values,
        };
      }
      redirect("/admin/tutor-payments?status=unpaid");
    }

    const proof = formData.get("proof");
    const hasProof = proof instanceof File && proof.size > 0;
    if (hasProof && !proofMimeTypes.includes(proof.type)) {
      return {
        error: "File harus JPG, PNG, WEBP, atau PDF.",
        values,
      };
    }
    if (hasProof && proof.size > 5 * 1024 * 1024) {
      return {
        error: "Ukuran file maksimal 5 MB.",
        values,
      };
    }

    let storagePath: string | undefined;
    if (hasProof) {
      const { data: claimsData } = await supabase.auth.getClaims();
      const userId = claimsData?.claims.sub;
      if (!userId) {
        redirect("/login");
      }
      // Folder pertama wajib id user: dicek policy Storage dan fungsi database.
      const extension = proof.name.includes(".") ? proof.name.split(".").pop() : "bin";
      storagePath = `${userId}/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage
        .from("documents")
        .upload(storagePath, proof, {
          contentType: proof.type,
        });
      if (uploadError) {
        return {
          error: "File gagal diunggah. Coba lagi.",
          values,
        };
      }
    }

    const { error: completeError } = await supabase.rpc("complete_tutor_payments", {
      file_name: hasProof ? proof.name : undefined,
      mime_type: hasProof ? proof.type : undefined,
      // Hari ini = pakai jam sekarang (default database); tanggal lampau = tengah hari WIB.
      paid_at: values.paidDate === formatDateInputWIB(new Date()) ? undefined : `${values.paidDate}T12:00:00+07:00`,
      payment_method: values.paymentMethod as Database["public"]["Enums"]["enum_payment_method"],
      payment_reference: values.paymentReference || undefined,
      size_bytes: hasProof ? proof.size : undefined,
      storage_path: storagePath,
      tutor_payment_ids: tutorPaymentIds,
    });
    if (completeError) {
      if (storagePath) {
        // File yang sudah terunggah tidak dipakai, jadi dihapus lagi.
        await supabase.storage.from("documents").remove([storagePath]);
      }
      return {
        error: formatActionError(completeError),
        values,
      };
    }
    redirect("/admin/tutor-payments?status=paid");
  }

  return (
    <AdminTutorPaymentProcessOrganism
      cancelHref="/admin/tutor-payments"
      mode={isRevert ? "revert" : "complete"}
      onSubmit={processTutorPayments}
      paidInfo={paidPayment?.paid_at && paidPayment.payment_method
        ? [
          formatPaymentMethod(paidPayment.payment_method),
          formatDateWIB(paidPayment.paid_at),
          paidPayment.payment_reference,
        ].filter(Boolean).join(" · ")
        : null}
      payments={payments.map((payment) => ({
        amount: payment.amount,
        courseName: payment.logbook.course.name,
        id: payment.id,
        lines: payment.tutor_earnings
          .toSorted((first, second) => (first.schedule?.starts_at ?? "").localeCompare(second.schedule?.starts_at ?? ""))
          .map((earning) => ({
            amountLabel: formatRupiah(earning.amount),
            dayLabel: earning.schedule ? formatDayWIB(earning.schedule.starts_at) : "-",
            hoursLabel: formatHours(earning.hours),
            rateLabel: formatRupiah(earning.hourly_rate),
          })),
        monthLabel: formatMonth(payment.logbook.month),
        paymentNumber: payment.payment_number,
        tutorName: payment.tutor.name,
      }))}
      proof={paidPayment?.proof && proofUrl
        ? {
          fileName: paidPayment.proof.file_name,
          url: proofUrl.signedUrl,
        }
        : null}
      today={today}
    />
  );
}
