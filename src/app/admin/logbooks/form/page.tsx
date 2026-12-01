import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { BadgeAtom } from "@/components/atoms/BadgeAtom";
import { ButtonLinkAtom } from "@/components/atoms/ButtonLinkAtom";
import { LoadingAtom } from "@/components/atoms/LoadingAtom";
import { PageHeaderMolecule } from "@/components/molecules/PageHeaderMolecule";
import {
  type AdminLogbookAction,
  AdminLogbookReviewOrganism,
  type AdminLogbookReviewState,
} from "@/components/organisms/AdminLogbookReviewOrganism";
import { createClient } from "@/lib/supabase/server";
import {
  formatActionError,
  formatDateWIB,
  formatDayWIB,
  formatHours,
  formatLogbookStatus,
  formatMonth,
  formatRupiah,
  formatTimeWIB,
} from "@/lib/utils";
import type { Database } from "@/types/database";
import { FormTemplate } from "@/components/templates/FormTemplate";

export const metadata: Metadata = {
  title: "Review Logbook",
};

export default function AdminLogbookFormPage({ searchParams }: PageProps<"/admin/logbooks/form">) {
  return (
    <FormTemplate>
      <Suspense fallback={<LoadingAtom />}>
        <AdminLogbookForm searchParams={searchParams} />
      </Suspense>
    </FormTemplate>
  );
}

async function AdminLogbookForm({ searchParams }: Pick<PageProps<"/admin/logbooks/form">, "searchParams">) {
  const { id } = await searchParams;
  if (typeof id !== "string") {
    notFound();
  }
  const logbookId = id;

  const supabase = await createClient();
  const {
    data: logbook,
    error,
  } = await supabase
    .from("logbooks")
    .select("month, status, status_history, course:courses!logbooks_course_id_fkey(name), logbook_items(id, activities, observation, recommendation, schedule_id, topic)")
    .eq("id", logbookId)
    .maybeSingle();
  // id bukan uuid juga menghasilkan error, jadi keduanya dianggap tidak ditemukan.
  if (error || !logbook) {
    notFound();
  }

  const scheduleIds = logbook.logbook_items.map((item) => item.schedule_id);
  const [schedulesResult, usersResult] = await Promise.all([
    supabase
      .from("schedules")
      .select("id, duration_hours, ends_at, starts_at, tutor_hourly_rate, tutor_id")
      .in("id", scheduleIds.length > 0 ? scheduleIds : ["00000000-0000-0000-0000-000000000000"])
      .order("starts_at"),
    supabase
      .from("users")
      .select("id, name"),
  ]);
  const schedules = schedulesResult.data ?? [];
  const userNames = new Map((usersResult.data ?? []).map((user) => [user.id, user.name]));
  const itemsBySchedule = new Map(logbook.logbook_items.map((item) => [item.schedule_id, item]));

  // Preview = rumus yang sama dengan bayaran saat approve: durasi les × tarif tutor yang terkunci di les itu.
  const lines = schedules.map((schedule) => {
    const hours = schedule.duration_hours ?? 0;
    return {
      amount: hours * schedule.tutor_hourly_rate,
      dayLabel: formatDayWIB(schedule.starts_at),
      hours,
      rate: schedule.tutor_hourly_rate,
      tutorName: userNames.get(schedule.tutor_id) ?? "-",
    };
  });
  const tutorTotals = new Map<string, number>();
  for (const line of lines) {
    tutorTotals.set(line.tutorName, (tutorTotals.get(line.tutorName) ?? 0) + line.amount);
  }

  const history = (Array.isArray(logbook.status_history) ? logbook.status_history : []) as {
    note: string | null;
    status: Database["public"]["Enums"]["enum_logbook_status"];
    updated_at: string;
    updated_by_id: string | null;
  }[];

  async function reviewLogbook(_state: AdminLogbookReviewState, formData: FormData): Promise<AdminLogbookReviewState> {
    "use server";
    const action = String(formData.get("action") ?? "") as AdminLogbookAction;
    const note = String(formData.get("note") ?? "");
    const supabase = await createClient();
    const { error } = action === "approve"
      ? await supabase.rpc("approve_logbook", {
        logbook_id: logbookId,
        note: note || undefined,
      })
      : await supabase.rpc("request_logbook_revision", {
        logbook_id: logbookId,
        note,
      });
    if (error) {
      return {
        error: formatActionError(error),
        note,
      };
    }
    redirect(`/admin/logbooks?status=${action === "approve" ? "approved" : "revision"}`);
  }

  return (
    <>
      <PageHeaderMolecule
        actions={(
          <ButtonLinkAtom
            href="/admin/logbooks"
            variant="secondary"
          >
            Kembali
          </ButtonLinkAtom>
        )}
        description={logbook.course.name}
        title={`Logbook ${formatMonth(logbook.month)}`}
      />
      <div className="mb-4">
        <BadgeAtom tone={logbook.status === "submitted" ? "gold" : "navy"}>{formatLogbookStatus(logbook.status)}</BadgeAtom>
      </div>
      <AdminLogbookReviewOrganism
        actions={logbook.status === "submitted" ? ["approve", "revision"] : []}
        cancelHref="/admin/logbooks"
        history={history.toReversed().map((entry) => ({
          actorName: entry.updated_by_id ? userNames.get(entry.updated_by_id) ?? "-" : "Sistem",
          at: formatDateWIB(entry.updated_at),
          label: formatLogbookStatus(entry.status),
          note: entry.note,
        }))}
        items={schedules.flatMap((schedule) => {
          const item = itemsBySchedule.get(schedule.id);
          return item
            ? [{
              activities: item.activities ?? "",
              dayLabel: formatDayWIB(schedule.starts_at),
              id: item.id,
              observation: item.observation ?? "",
              recommendation: item.recommendation ?? "",
              timeLabel: `${formatTimeWIB(schedule.starts_at)}–${formatTimeWIB(schedule.ends_at)}`,
              topic: item.topic ?? "",
              tutorName: userNames.get(schedule.tutor_id) ?? "-",
            }]
            : [];
        })}
        onSubmit={reviewLogbook}
        payout={{
          lines: lines.map((line) => ({
            amountLabel: formatRupiah(line.amount),
            dayLabel: line.dayLabel,
            hoursLabel: formatHours(line.hours),
            rateLabel: formatRupiah(line.rate),
            tutorName: line.tutorName,
          })),
          totalLabel: formatRupiah(lines.reduce((total, line) => total + line.amount, 0)),
          tutorTotals: [...tutorTotals].map(([tutorName, amount]) => ({
            amountLabel: formatRupiah(amount),
            tutorName,
          })),
        }}
      />
    </>
  );
}
