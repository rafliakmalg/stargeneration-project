import type { Metadata } from "next";
import { refresh } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BadgeAtom } from "@/components/atoms/BadgeAtom";
import { ButtonLinkAtom } from "@/components/atoms/ButtonLinkAtom";
import { LoadingAtom } from "@/components/atoms/LoadingAtom";
import { PageHeaderMolecule } from "@/components/molecules/PageHeaderMolecule";
import {
  type LogbookEntryFormState,
  LogbookEntryFormOrganism,
} from "@/components/organisms/LogbookEntryFormOrganism";
import { FormTemplate } from "@/components/templates/FormTemplate";
import { createClient } from "@/lib/supabase/server";
import {
  formatActionError,
  formatDayWIB,
  formatLogbookStatus,
  formatMonth,
  formatTimeWIB,
} from "@/lib/utils";

export const metadata: Metadata = {
  title: "Isi Logbook",
};

export default function TutorLogbookFormPage({ searchParams }: PageProps<"/tutor/logbooks/form">) {
  return (
    <FormTemplate>
      <Suspense fallback={<LoadingAtom />}>
        <TutorLogbookForm searchParams={searchParams} />
      </Suspense>
    </FormTemplate>
  );
}

async function TutorLogbookForm({ searchParams }: Pick<PageProps<"/tutor/logbooks/form">, "searchParams">) {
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
    .select("course_id, month, status, status_history, logbook_items(id, activities, observation, recommendation, schedule_id, topic)")
    .eq("id", logbookId)
    .maybeSingle();
  // RLS: logbook kelas lain tidak terbaca; id bukan uuid juga error. Keduanya 404.
  if (error || !logbook) {
    notFound();
  }

  const scheduleIds = logbook.logbook_items.map((item) => item.schedule_id);
  const [courseResult, schedulesResult, tutorsResult] = await Promise.all([
    supabase
      .from("get_courses_for_tutor")
      .select("name")
      .eq("id", logbook.course_id)
      .maybeSingle(),
    supabase
      .from("schedules")
      .select("id, ends_at, starts_at, tutor_id")
      .in("id", scheduleIds.length > 0 ? scheduleIds : ["00000000-0000-0000-0000-000000000000"]),
    supabase
      .from("users")
      .select("id, name")
      .eq("role", "tutor"),
  ]);

  const schedules = new Map((schedulesResult.data ?? []).map((schedule) => [schedule.id, schedule]));
  const tutorNames = new Map((tutorsResult.data ?? []).map((tutor) => [tutor.id, tutor.name]));
  const items = logbook.logbook_items
    .map((item) => ({
      item,
      schedule: schedules.get(item.schedule_id),
    }))
    .sort((first, second) => (first.schedule?.starts_at ?? "").localeCompare(second.schedule?.starts_at ?? ""))
    .map(({
      item,
      schedule,
    }) => ({
      activities: item.activities ?? "",
      dayLabel: schedule ? formatDayWIB(schedule.starts_at) : "-",
      id: item.id,
      observation: item.observation ?? "",
      recommendation: item.recommendation ?? "",
      timeLabel: schedule ? `${formatTimeWIB(schedule.starts_at)}–${formatTimeWIB(schedule.ends_at)}` : "-",
      topic: item.topic ?? "",
      tutorName: schedule ? tutorNames.get(schedule.tutor_id) ?? "-" : "-",
    }));

  const history = Array.isArray(logbook.status_history) ? logbook.status_history : [];
  const lastEntry = history.at(-1) as {
    note?: string | null;
    status?: string;
  } | undefined;
  const revisionNote = logbook.status === "revision" && lastEntry?.status === "revision" ? lastEntry.note ?? null : null;
  const itemIds = items.map((item) => item.id);

  async function saveLogbookItems(_state: LogbookEntryFormState, formData: FormData): Promise<LogbookEntryFormState> {
    "use server";
    const read = (itemId: string, key: string) => String(formData.get(`${itemId}.${key}`) ?? "").trim() || null;
    const supabase = await createClient();
    // RLS hanya mengizinkan 4 kolom ini, saat logbook Draft / Perlu revisi, oleh tutor les itu.
    const results = await Promise.all(itemIds.map((itemId) => supabase
      .from("logbook_items")
      .update({
        activities: read(itemId, "activities"),
        observation: read(itemId, "observation"),
        recommendation: read(itemId, "recommendation"),
        topic: read(itemId, "topic"),
      })
      .eq("id", itemId)));
    const failed = results.find((result) => result.error);
    if (failed?.error) {
      return {
        error: formatActionError(failed.error),
        message: null,
      };
    }
    refresh();
    return {
      error: null,
      message: "Entri tersimpan.",
    };
  }

  async function updateLogbookStatus(): Promise<string | null> {
    "use server";
    const supabase = await createClient();
    const { error } = await supabase.rpc("update_logbook_status", {
      logbook_id: logbookId,
    });
    if (error) {
      return formatActionError(error);
    }
    refresh();
    return null;
  }

  return (
    <>
      <PageHeaderMolecule
        actions={(
          <ButtonLinkAtom
            href="/tutor/logbooks"
            variant="secondary"
          >
            Kembali
          </ButtonLinkAtom>
        )}
        description={courseResult.data?.name ?? undefined}
        title={`Logbook ${formatMonth(logbook.month)}`}
      />
      <div className="mb-4">
        <BadgeAtom tone={logbook.status === "revision" ? "danger" : "navy"}>{formatLogbookStatus(logbook.status)}</BadgeAtom>
      </div>
      <LogbookEntryFormOrganism
        canEdit={logbook.status === "draft" || logbook.status === "revision"}
        items={items}
        onSave={saveLogbookItems}
        onSubmitLogbook={updateLogbookStatus}
        revisionNote={revisionNote}
      />
    </>
  );
}
