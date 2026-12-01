import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingAtom } from "@/components/atoms/LoadingAtom";
import { PageHeaderMolecule } from "@/components/molecules/PageHeaderMolecule";
import { type LogbookRow, LogbookTableOrganism } from "@/components/organisms/LogbookTableOrganism";
import { createClient } from "@/lib/supabase/server";
import { formatMonth } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Logbook",
};

export default function TutorLogbooksPage() {
  return (
    <>
      <PageHeaderMolecule
        description="Satu logbook per kelas per bulan, dibuat otomatis saat les pertama bulan itu selesai. Isi entri setiap les lalu submit setelah bulan berakhir."
        title="Logbook"
      />
      <Suspense fallback={<LoadingAtom />}>
        <TutorLogbooksContent />
      </Suspense>
    </>
  );
}

async function TutorLogbooksContent() {
  const supabase = await createClient();
  // RLS: logbook kelas yang ia pegang (dan yang berisi les yang ia ajar sebagai pengganti).
  const [logbooksResult, coursesResult] = await Promise.all([
    supabase
      .from("logbooks")
      .select("id, course_id, month, status, logbook_items(activities, observation, recommendation, topic)")
      .order("month", {
        ascending: false,
      }),
    supabase
      .from("get_courses_for_tutor")
      .select("id, name"),
  ]);
  if (logbooksResult.error) {
    throw new Error(logbooksResult.error.message);
  }

  const courseNames = new Map((coursesResult.data ?? []).map((course) => [course.id, course.name]));
  const logbooks = logbooksResult.data.map((logbook): LogbookRow => ({
    courseName: courseNames.get(logbook.course_id) ?? "-",
    filledCount: logbook.logbook_items.filter((item) => item.activities && item.observation && item.recommendation && item.topic).length,
    href: `/tutor/logbooks/form?id=${logbook.id}`,
    id: logbook.id,
    itemCount: logbook.logbook_items.length,
    monthLabel: formatMonth(logbook.month),
    status: logbook.status,
  }));

  return (
    <LogbookTableOrganism
      actionLabel="Buka"
      emptyMessage="Belum ada logbook. Logbook muncul setelah les pertama bulan itu selesai."
      logbooks={logbooks}
    />
  );
}
