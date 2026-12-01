import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingAtom } from "@/components/atoms/LoadingAtom";
import { PageHeaderMolecule } from "@/components/molecules/PageHeaderMolecule";
import { type StudentLogbook, StudentLogbookOrganism } from "@/components/organisms/StudentLogbookOrganism";
import { createClient } from "@/lib/supabase/server";
import { formatDayWIB, formatMonth } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Logbook",
};

export default function StudentLogbooksPage() {
  return (
    <>
      <PageHeaderMolecule
        description="Catatan perkembangan belajar dari tutor, tampil setelah logbook bulanan di-approve admin."
        title="Logbook"
      />
      <Suspense fallback={<LoadingAtom />}>
        <StudentLogbooksContent />
      </Suspense>
    </>
  );
}

async function StudentLogbooksContent() {
  const supabase = await createClient();
  // RLS: hanya logbook approved dari kelas yang dibayar, les sejak siswa bergabung,
  // dan catatan pribadi milik siswa ini saja.
  const [logbooksResult, coursesResult, schedulesResult] = await Promise.all([
    supabase
      .from("logbooks")
      .select("id, course_id, month, logbook_items(id, activities, observation, recommendation, schedule_id, topic, logbook_item_notes(note))")
      .eq("status", "approved")
      .order("month", {
        ascending: false,
      }),
    supabase
      .from("get_courses_for_student")
      .select("id, name"),
    supabase
      .from("get_schedules_for_student")
      .select("id, starts_at")
      .eq("status", "completed"),
  ]);
  if (logbooksResult.error) {
    throw new Error(logbooksResult.error.message);
  }

  const courseNames = new Map((coursesResult.data ?? []).map((course) => [course.id, course.name]));
  const startsAt = new Map((schedulesResult.data ?? []).map((schedule) => [schedule.id, schedule.starts_at]));

  const logbooks = logbooksResult.data.map((logbook): StudentLogbook => ({
    courseName: courseNames.get(logbook.course_id) ?? "-",
    id: logbook.id,
    items: logbook.logbook_items
      .toSorted((first, second) => (startsAt.get(first.schedule_id) ?? "").localeCompare(startsAt.get(second.schedule_id) ?? ""))
      .map((item) => {
        const starts = startsAt.get(item.schedule_id);
        return {
          activities: item.activities ?? "",
          dayLabel: starts ? formatDayWIB(starts) : "-",
          id: item.id,
          note: item.logbook_item_notes[0]?.note ?? null,
          observation: item.observation ?? "",
          recommendation: item.recommendation ?? "",
          topic: item.topic ?? "",
        };
      }),
    monthLabel: formatMonth(logbook.month),
  }));

  return <StudentLogbookOrganism logbooks={logbooks} />;
}
