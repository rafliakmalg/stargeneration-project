import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingAtom } from "@/components/atoms/LoadingAtom";
import { PageHeaderMolecule } from "@/components/molecules/PageHeaderMolecule";
import { type CourseCatalogItem, CourseCatalogOrganism } from "@/components/organisms/CourseCatalogOrganism";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Kelas",
};

export default function StudentClassesPage() {
  return (
    <>
      <PageHeaderMolecule
        description="Pilih kelas lalu tentukan paket jam. Invoice dibuat setelah Anda mendaftar."
        title="Kelas"
      />
      <Suspense fallback={<LoadingAtom />}>
        <StudentClassesContent />
      </Suspense>
    </>
  );
}

async function StudentClassesContent() {
  const supabase = await createClient();
  const [coursesResult, enrollmentsResult, tutorsResult] = await Promise.all([
    supabase
      .from("get_courses_for_student")
      .select("id, capacity, description, level, mode, name, seats_taken, student_hourly_rate, tutor_id")
      .eq("is_active", true)
      .order("name"),
    // RLS hanya mengembalikan pendaftaran & invoice milik siswa yang login.
    supabase
      .from("student_courses")
      .select("id, course_id, student_payments(status)")
      .eq("status", "active"),
    supabase
      .from("users")
      .select("id, name")
      .eq("role", "tutor"),
  ]);
  if (coursesResult.error) {
    throw new Error(coursesResult.error.message);
  }
  if (enrollmentsResult.error) {
    throw new Error(enrollmentsResult.error.message);
  }
  if (tutorsResult.error) {
    throw new Error(tutorsResult.error.message);
  }

  const tutorNames = new Map(tutorsResult.data.map((tutor) => [tutor.id, tutor.name]));
  const enrollments = new Map(enrollmentsResult.data.map((enrollment) => [
    enrollment.course_id,
    {
      id: enrollment.id,
      paymentStatuses: enrollment.student_payments.map((payment) => payment.status),
    },
  ]));

  const courses = coursesResult.data.map((course): CourseCatalogItem => {
    const seatsTaken = course.seats_taken ?? 0;
    const enrollment = enrollments.get(course.id);
    const paymentStatuses = enrollment?.paymentStatuses;

    let status: CourseCatalogItem["status"] = seatsTaken >= course.capacity ? "full" : "available";
    if (paymentStatuses) {
      if (paymentStatuses.includes("paid")) {
        status = "paid";
      } else if (paymentStatuses.includes("pending_verification")) {
        status = "pending_verification";
      } else {
        status = "unpaid";
      }
    }

    return {
      capacity: course.capacity,
      description: course.description,
      id: course.id,
      level: course.level,
      mode: course.mode,
      name: course.name,
      seatsTaken,
      status,
      studentCourseId: enrollment?.id ?? null,
      studentHourlyRate: course.student_hourly_rate,
      tutorName: tutorNames.get(course.tutor_id) ?? "-",
    };
  });

  return <CourseCatalogOrganism courses={courses} />;
}
