import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingAtom } from "@/components/atoms/LoadingAtom";
import { PageHeaderMolecule } from "@/components/molecules/PageHeaderMolecule";
import { type StudentHoursRow, StudentHoursTableOrganism } from "@/components/organisms/StudentHoursTableOrganism";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Siswa",
};

export default function AdminStudentCoursesPage() {
  return (
    <>
      <PageHeaderMolecule
        description="Sisa jam setiap siswa per kelas, urut dari yang paling sedikit. Hanya invoice Lunas yang dihitung."
        title="Siswa"
      />
      <Suspense fallback={<LoadingAtom />}>
        <AdminStudentCoursesContent />
      </Suspense>
    </>
  );
}

async function AdminStudentCoursesContent() {
  const supabase = await createClient();
  const [hoursResult, coursesResult, schedulesResult] = await Promise.all([
    supabase
      .from("get_student_course_hours")
      .select("course_id, purchased_hours, remaining_hours, student_course_id, student_name, used_hours")
      .eq("status", "active")
      .order("remaining_hours"),
    supabase
      .from("courses")
      .select("id, name"),
    supabase
      .from("schedules")
      .select("course_id, duration_hours, starts_at")
      .eq("status", "scheduled")
      .gt("starts_at", new Date().toISOString())
      .order("starts_at"),
  ]);
  if (hoursResult.error) {
    throw new Error(hoursResult.error.message);
  }

  const courseNames = new Map((coursesResult.data ?? []).map((course) => [course.id, course.name]));
  const rows = hoursResult.data.map((hours): StudentHoursRow => {
    // Diurutkan dari les terdekat, jadi yang pertama = les berikutnya di kelas itu.
    const nextSchedule = (schedulesResult.data ?? []).find((schedule) => schedule.course_id === hours.course_id);
    return {
      courseName: courseNames.get(hours.course_id) ?? "-",
      id: hours.student_course_id,
      nextLessonHours: nextSchedule ? nextSchedule.duration_hours ?? 0 : null,
      purchasedHours: hours.purchased_hours ?? 0,
      remainingHours: hours.remaining_hours ?? 0,
      studentName: hours.student_name,
      usedHours: hours.used_hours ?? 0,
    };
  });

  return <StudentHoursTableOrganism rows={rows} />;
}
