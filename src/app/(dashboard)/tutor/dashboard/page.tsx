import type { Metadata } from "next";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ButtonLinkAtom } from "@/components/atoms/ButtonLinkAtom";
import { LoadingAtom } from "@/components/atoms/LoadingAtom";
import { PageHeaderMolecule } from "@/components/molecules/PageHeaderMolecule";
import { LessonListOrganism } from "@/components/organisms/LessonListOrganism";
import { createClient } from "@/lib/supabase/server";
import { formatActionError, formatLessonItem } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Dashboard",
};

async function startSchedule(scheduleId: string): Promise<string | null> {
  "use server";
  const supabase = await createClient();
  const { error } = await supabase.rpc("start_schedule", {
    schedule_id: scheduleId,
  });
  if (error) {
    return formatActionError(error);
  }
  refresh();
  return null;
}

async function finishSchedule(scheduleId: string): Promise<string | null> {
  "use server";
  const supabase = await createClient();
  const { error } = await supabase.rpc("finish_schedule", {
    schedule_id: scheduleId,
  });
  if (error) {
    return formatActionError(error);
  }
  refresh();
  return null;
}

export default function TutorDashboardPage() {
  return (
    <>
      <PageHeaderMolecule
        actions={(
          <ButtonLinkAtom
            href="/tutor/schedules"
            variant="secondary"
          >
            Semua les
          </ButtonLinkAtom>
        )}
        description="Les terdekat Anda (WIB). Tekan Mulai saat les dimulai dan Selesai saat les berakhir."
        title="Dashboard"
      />
      <Suspense fallback={<LoadingAtom />}>
        <TutorUpcomingLessons />
      </Suspense>
    </>
  );
}

async function TutorUpcomingLessons() {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;
  if (!userId) {
    redirect("/login");
  }

  const [schedulesResult, coursesResult] = await Promise.all([
    supabase
      .from("schedules")
      .select("id, cancellation_reason, course_id, duration_hours, ends_at, starts_at, status, status_history, tutor_id")
      .eq("tutor_id", userId)
      .in("status", ["scheduled", "ongoing"])
      .order("starts_at")
      .limit(5),
    supabase
      .from("get_courses_for_tutor")
      .select("id, name"),
  ]);
  if (schedulesResult.error) {
    throw new Error(schedulesResult.error.message);
  }
  if (coursesResult.error) {
    throw new Error(coursesResult.error.message);
  }

  const courseNames = new Map(coursesResult.data.map((course) => [course.id, course.name]));
  const now = new Date();
  const lessons = schedulesResult.data.map((schedule) => formatLessonItem({
    canManage: true,
    courseName: courseNames.get(schedule.course_id) ?? "-",
    now,
    participantNames: [],
    schedule,
    userId,
  }));

  return (
    <LessonListOrganism
      basePath="/tutor/schedules"
      emptyMessage="Belum ada les terjadwal."
      lessons={lessons}
      onFinish={finishSchedule}
      onStart={startSchedule}
    />
  );
}
