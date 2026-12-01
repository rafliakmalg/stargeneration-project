import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { LoadingAtom } from "@/components/atoms/LoadingAtom";
import { PageHeaderMolecule } from "@/components/molecules/PageHeaderMolecule";
import {
  LessonCancelFormOrganism,
  type LessonCancelFormState,
} from "@/components/organisms/LessonCancelFormOrganism";
import { createClient } from "@/lib/supabase/server";
import { formatActionError, formatDayWIB, formatTimeWIB } from "@/lib/utils";
import type { Database } from "@/types/database";
import { FormTemplate } from "@/components/templates/FormTemplate";

export const metadata: Metadata = {
  title: "Batalkan Les",
};

export default function TutorLessonCancelPage({ searchParams }: PageProps<"/tutor/schedules/cancel">) {
  return (
    <FormTemplate>
      <>
        <PageHeaderMolecule title="Batalkan Les" />
        <Suspense fallback={<LoadingAtom />}>
          <TutorLessonCancelForm searchParams={searchParams} />
        </Suspense>
      </>
    </FormTemplate>
  );
}

async function TutorLessonCancelForm({ searchParams }: Pick<PageProps<"/tutor/schedules/cancel">, "searchParams">) {
  const { id } = await searchParams;
  if (typeof id !== "string") {
    notFound();
  }
  const scheduleId = id;

  const supabase = await createClient();
  const {
    data: schedule,
    error,
  } = await supabase
    .from("schedules")
    .select("course_id, ends_at, starts_at")
    .eq("id", scheduleId)
    .maybeSingle();
  // RLS: les kelas lain tidak terbaca; id bukan uuid juga error. Keduanya 404.
  if (error || !schedule) {
    notFound();
  }

  const { data: course } = await supabase
    .from("get_courses_for_tutor")
    .select("name")
    .eq("id", schedule.course_id)
    .maybeSingle();

  async function cancelSchedule(_state: LessonCancelFormState, formData: FormData): Promise<LessonCancelFormState> {
    "use server";
    const reason = String(formData.get("reason") ?? "");
    const note = String(formData.get("note") ?? "");
    const supabase = await createClient();
    const { error } = await supabase.rpc("cancel_schedule", {
      note: note || undefined,
      reason: reason as Database["public"]["Enums"]["enum_cancellation_reason"],
      schedule_id: scheduleId,
    });
    if (error) {
      return {
        error: formatActionError(error),
        note,
        reason,
      };
    }
    redirect("/tutor/schedules?tab=history");
  }

  return (
    <LessonCancelFormOrganism
      cancelHref="/tutor/schedules"
      lesson={{
        courseName: course?.name ?? "-",
        dayLabel: formatDayWIB(schedule.starts_at),
        timeLabel: `${formatTimeWIB(schedule.starts_at)}–${formatTimeWIB(schedule.ends_at)}`,
      }}
      onSubmit={cancelSchedule}
    />
  );
}
