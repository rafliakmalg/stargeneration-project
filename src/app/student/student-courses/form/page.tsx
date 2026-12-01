import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ButtonLinkAtom } from "@/components/atoms/ButtonLinkAtom";
import { LoadingAtom } from "@/components/atoms/LoadingAtom";
import { PageHeaderMolecule } from "@/components/molecules/PageHeaderMolecule";
import {
  EnrollmentFormOrganism,
  type EnrollmentFormState,
} from "@/components/organisms/EnrollmentFormOrganism";
import { createClient } from "@/lib/supabase/server";
import { formatActionError } from "@/lib/utils";
import { FormTemplate } from "@/components/templates/FormTemplate";

export const metadata: Metadata = {
  title: "Daftar Kelas",
};

export default function StudentEnrollmentFormPage({ searchParams }: PageProps<"/student/student-courses/form">) {
  return (
    <FormTemplate>
      <>
        <PageHeaderMolecule
          actions={(
            <ButtonLinkAtom
              href="/student/courses"
              variant="secondary"
            >
              Kembali
            </ButtonLinkAtom>
          )}
          title="Daftar Kelas"
        />
        <Suspense fallback={<LoadingAtom />}>
          <StudentEnrollmentForm searchParams={searchParams} />
        </Suspense>
      </>
    </FormTemplate>
  );
}

async function StudentEnrollmentForm({ searchParams }: Pick<PageProps<"/student/student-courses/form">, "searchParams">) {
  const { course_id: courseIdParam } = await searchParams;
  if (typeof courseIdParam !== "string") {
    notFound();
  }
  const courseId = courseIdParam;

  const supabase = await createClient();
  const [courseResult, enrollmentResult] = await Promise.all([
    supabase
      .from("get_courses_for_student")
      .select("capacity, level, mode, name, seats_taken, student_hourly_rate, tutor_id")
      .eq("id", courseId)
      .eq("is_active", true)
      .maybeSingle(),
    supabase
      .from("student_courses")
      .select("id")
      .eq("course_id", courseId)
      .eq("status", "active")
      .maybeSingle(),
  ]);
  // id bukan uuid juga menghasilkan error, jadi keduanya dianggap tidak ditemukan.
  if (courseResult.error || !courseResult.data) {
    notFound();
  }
  const course = courseResult.data;

  const { data: tutor } = await supabase
    .from("users")
    .select("name")
    .eq("id", course.tutor_id)
    .maybeSingle();

  // Hanya untuk pesan di layar; database tetap menolak kelas penuh & daftar ganda.
  let blockedReason: string | null = null;
  if (enrollmentResult.data) {
    blockedReason = "Anda sudah terdaftar di kelas ini.";
  } else if ((course.seats_taken ?? 0) >= course.capacity) {
    blockedReason = "Kelas sudah penuh.";
  }

  async function createStudentCourse(_state: EnrollmentFormState, formData: FormData): Promise<EnrollmentFormState> {
    "use server";
    const hours = String(formData.get("hours") ?? "");
    const supabase = await createClient();
    const { error } = await supabase.rpc("create_student_course", {
      course_id: courseId,
      hours: Number(hours),
    });
    if (error) {
      return {
        error: formatActionError(error),
        hours,
      };
    }
    redirect("/student/courses");
  }

  return (
    <EnrollmentFormOrganism
      blockedReason={blockedReason}
      cancelHref="/student/courses"
      course={{
        level: course.level,
        mode: course.mode,
        name: course.name,
        studentHourlyRate: course.student_hourly_rate,
        tutorName: tutor?.name ?? "-",
      }}
      onSubmit={createStudentCourse}
      submitLabel="Daftar & buat invoice"
    />
  );
}
