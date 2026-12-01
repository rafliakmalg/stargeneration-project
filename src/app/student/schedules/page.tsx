import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoadingAtom } from "@/components/atoms/LoadingAtom";
import { PageHeaderMolecule } from "@/components/molecules/PageHeaderMolecule";
import { TabsMolecule } from "@/components/molecules/TabsMolecule";
import { LessonListOrganism } from "@/components/organisms/LessonListOrganism";
import { createClient } from "@/lib/supabase/server";
import { formatHours, formatLessonItem } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Jadwal",
};

export default function StudentSchedulesPage({ searchParams }: PageProps<"/student/schedules">) {
  return (
    <>
      <PageHeaderMolecule
        description="Les dari kelas yang sudah Anda bayar, dalam WIB. Jam terpotong saat les selesai bila sisa jam Anda cukup."
        title="Jadwal"
      />
      <Suspense fallback={<LoadingAtom />}>
        <StudentSchedulesContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function StudentSchedulesContent({ searchParams }: Pick<PageProps<"/student/schedules">, "searchParams">) {
  const { tab } = await searchParams;
  const isHistory = tab === "history";

  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;
  if (!userId) {
    redirect("/login");
  }

  // View hanya berisi les dari kelas yang sudah dibayar siswa ini.
  const [schedulesResult, coursesResult, tutorsResult, participationResult] = await Promise.all([
    supabase
      .from("get_schedules_for_student")
      .select("id, cancellation_reason, course_id, duration_hours, ends_at, starts_at, status, status_history, tutor_id")
      .in("status", isHistory ? ["completed", "cancelled"] : ["scheduled", "ongoing"])
      .order("starts_at", {
        ascending: !isHistory,
      })
      .limit(100),
    supabase
      .from("get_courses_for_student")
      .select("id, name"),
    supabase
      .from("users")
      .select("id, name")
      .eq("role", "tutor"),
    supabase
      .from("get_schedule_participants")
      .select("schedule_id, hours")
      .eq("student_id", userId),
  ]);
  if (schedulesResult.error) {
    throw new Error(schedulesResult.error.message);
  }

  const courseNames = new Map((coursesResult.data ?? []).map((course) => [course.id, course.name]));
  const tutorNames = new Map((tutorsResult.data ?? []).map((tutor) => [tutor.id, tutor.name]));
  const usedHours = new Map((participationResult.data ?? []).map((participant) => [participant.schedule_id, participant.hours ?? 0]));
  const now = new Date();

  const lessons = schedulesResult.data.map((schedule) => {
    const item = formatLessonItem({
      canManage: false,
      courseName: courseNames.get(schedule.course_id) ?? "-",
      now,
      participantNames: [],
      schedule,
      userId,
    });
    const tutorLabel = `Tutor: ${tutorNames.get(schedule.tutor_id) ?? "-"}`;
    if (schedule.status === "completed") {
      const hours = usedHours.get(schedule.id);
      item.detail = hours
        ? `${tutorLabel} · Jam Anda terpotong ${formatHours(hours)}`
        : `${tutorLabel} · Anda tidak terhitung peserta (jam tidak cukup atau belum bayar saat les dimulai)`;
    } else if (schedule.status !== "cancelled") {
      item.detail = tutorLabel;
    }
    return item;
  });

  const tabs = [
    {
      href: "/student/schedules",
      isActive: !isHistory,
      label: "Mendatang",
    },
    {
      href: "/student/schedules?tab=history",
      isActive: isHistory,
      label: "Riwayat",
    },
  ];

  return (
    <>
      <TabsMolecule items={tabs} />
      <LessonListOrganism
        emptyMessage={isHistory ? "Belum ada les yang selesai atau dibatalkan." : "Belum ada les terjadwal di kelas Anda."}
        lessons={lessons}
      />
    </>
  );
}
