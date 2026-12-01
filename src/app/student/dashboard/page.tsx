import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingAtom } from "@/components/atoms/LoadingAtom";
import { PageHeaderMolecule } from "@/components/molecules/PageHeaderMolecule";
import {
  type StudentCourseHoursItem,
  StudentCourseHoursOrganism,
} from "@/components/organisms/StudentCourseHoursOrganism";
import { createClient } from "@/lib/supabase/server";
import { formatDayWIB, formatTimeWIB } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function StudentDashboardPage() {
  return (
    <>
      <PageHeaderMolecule
        description="Sisa jam dan les berikutnya di setiap kelas yang Anda ikuti."
        title="Dashboard"
      />
      <Suspense fallback={<LoadingAtom />}>
        <StudentCoursesHours />
      </Suspense>
    </>
  );
}

async function StudentCoursesHours() {
  const supabase = await createClient();
  // RLS view & tabel: hanya pendaftaran, invoice, dan les milik siswa yang login.
  const [hoursResult, coursesResult, paymentsResult, schedulesResult] = await Promise.all([
    supabase
      .from("get_student_course_hours")
      .select("course_id, purchased_hours, remaining_hours, student_course_id, used_hours")
      .eq("status", "active"),
    supabase
      .from("get_courses_for_student")
      .select("id, name"),
    supabase
      .from("student_payments")
      .select("student_course_id")
      .eq("status", "paid"),
    supabase
      .from("get_schedules_for_student")
      .select("course_id, duration_hours, ends_at, starts_at")
      .eq("status", "scheduled")
      .gt("starts_at", new Date().toISOString())
      .order("starts_at"),
  ]);
  if (hoursResult.error) {
    throw new Error(hoursResult.error.message);
  }

  const courseNames = new Map((coursesResult.data ?? []).map((course) => [course.id, course.name]));
  const paidCourses = new Set((paymentsResult.data ?? []).map((payment) => payment.student_course_id));

  const courses = hoursResult.data.map((hours): StudentCourseHoursItem => {
    // Diurutkan dari les terdekat, jadi yang pertama = les berikutnya.
    const nextSchedule = (schedulesResult.data ?? []).find((schedule) => schedule.course_id === hours.course_id);
    return {
      courseName: courseNames.get(hours.course_id) ?? "-",
      hasPaid: paidCourses.has(hours.student_course_id),
      nextLesson: nextSchedule
        ? {
          dayLabel: formatDayWIB(nextSchedule.starts_at),
          durationHours: nextSchedule.duration_hours ?? 0,
          timeLabel: `${formatTimeWIB(nextSchedule.starts_at)}–${formatTimeWIB(nextSchedule.ends_at)}`,
        }
        : null,
      purchasedHours: hours.purchased_hours ?? 0,
      remainingHours: hours.remaining_hours ?? 0,
      studentCourseId: hours.student_course_id,
      usedHours: hours.used_hours ?? 0,
    };
  });

  return <StudentCourseHoursOrganism courses={courses} />;
}
