import type { Metadata } from "next";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ButtonLinkAtom } from "@/components/atoms/ButtonLinkAtom";
import { LoadingAtom } from "@/components/atoms/LoadingAtom";
import { PageHeaderMolecule } from "@/components/molecules/PageHeaderMolecule";
import { TabsMolecule } from "@/components/molecules/TabsMolecule";
import { LessonListOrganism } from "@/components/organisms/LessonListOrganism";
import { createClient } from "@/lib/supabase/server";
import { formatActionError, formatLessonItem } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Les",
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

export default function TutorLessonsPage({ searchParams }: PageProps<"/tutor/schedules">) {
  return (
    <>
      <PageHeaderMolecule
        actions={<ButtonLinkAtom href="/tutor/schedules/form">Buat les</ButtonLinkAtom>}
        description="Semua waktu dalam WIB. Tombol Mulai terbuka 30 menit sebelum sampai 30 menit sesudah jam mulai."
        title="Les"
      />
      <Suspense fallback={<LoadingAtom />}>
        <TutorLessonsContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function TutorLessonsContent({ searchParams }: Pick<PageProps<"/tutor/schedules">, "searchParams">) {
  const { tab } = await searchParams;
  const isHistory = tab === "history";

  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;
  if (!userId) {
    redirect("/login");
  }

  // RLS: les tutor ini sendiri + les di kelas yang ia pegang.
  const schedulesQuery = supabase
    .from("schedules")
    .select("id, cancellation_reason, course_id, duration_hours, ends_at, starts_at, status, status_history, tutor_id")
    .in("status", isHistory ? ["completed", "cancelled"] : ["scheduled", "ongoing"])
    .order("starts_at", {
      ascending: !isHistory,
    })
    .limit(100);
  const [schedulesResult, coursesResult] = await Promise.all([
    schedulesQuery,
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

  const completedIds = schedulesResult.data.filter((schedule) => schedule.status === "completed").map((schedule) => schedule.id);
  const { data: participants } = completedIds.length > 0
    ? await supabase
      .from("get_schedule_participants")
      .select("schedule_id, student_name")
      .in("schedule_id", completedIds)
    : {
      data: [],
    };

  const courseNames = new Map(coursesResult.data.map((course) => [course.id, course.name]));
  const now = new Date();
  const lessons = schedulesResult.data.map((schedule) => formatLessonItem({
    canManage: true,
    courseName: courseNames.get(schedule.course_id) ?? "-",
    now,
    participantNames: (participants ?? [])
      .filter((participant) => participant.schedule_id === schedule.id)
      .map((participant) => participant.student_name ?? "-"),
    schedule,
    userId,
  }));

  const tabs = [
    {
      href: "/tutor/schedules",
      isActive: !isHistory,
      label: "Mendatang",
    },
    {
      href: "/tutor/schedules?tab=history",
      isActive: isHistory,
      label: "Riwayat",
    },
  ];

  return (
    <>
      <TabsMolecule items={tabs} />
      <LessonListOrganism
        basePath="/tutor/schedules"
        emptyMessage={isHistory ? "Belum ada les yang selesai atau dibatalkan." : "Belum ada les terjadwal."}
        lessons={lessons}
        onFinish={finishSchedule}
        onStart={startSchedule}
      />
    </>
  );
}
