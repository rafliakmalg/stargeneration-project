import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ButtonLinkAtom } from "@/components/atoms/ButtonLinkAtom";
import { LoadingAtom } from "@/components/atoms/LoadingAtom";
import { PageHeaderMolecule } from "@/components/molecules/PageHeaderMolecule";
import {
  LessonFormOrganism,
  type LessonFormState,
  type LessonFormValues,
} from "@/components/organisms/LessonFormOrganism";
import { createClient } from "@/lib/supabase/server";
import { formatActionError, formatDateInputWIB, formatTimeInputWIB } from "@/lib/utils";
import { FormTemplate } from "@/components/templates/FormTemplate";

export async function generateMetadata({
  searchParams,
}: PageProps<"/tutor/schedules/form">): Promise<Metadata> {
  const { id } = await searchParams;
  return {
    title: id ? "Ubah Les" : "Buat Les",
  };
}

// Tanggal + jam (WIB) + durasi → rentang waktu les.
function readLessonTimes(values: LessonFormValues) {
  const startsAt = new Date(`${values.date}T${values.startTime}:00+07:00`);
  const endsAt = new Date(startsAt.getTime() + Number(values.duration) * 60 * 60 * 1000);
  return {
    ends_at: endsAt.toISOString(),
    starts_at: startsAt.toISOString(),
  };
}

function readLessonFormValues(formData: FormData, courseId: string): LessonFormValues {
  const read = (key: string) => String(formData.get(key) ?? "");
  return {
    courseId: read("courseId") || courseId,
    date: read("date"),
    duration: read("duration"),
    note: "",
    startTime: read("startTime"),
    tutorId: "",
  };
}

export default function TutorLessonFormPage({ searchParams }: PageProps<"/tutor/schedules/form">) {
  return (
    <FormTemplate>
      <Suspense fallback={<LoadingAtom />}>
        <TutorLessonForm searchParams={searchParams} />
      </Suspense>
    </FormTemplate>
  );
}

// Judul ikut di sini karena bergantung pada ?id.
async function TutorLessonForm({ searchParams }: Pick<PageProps<"/tutor/schedules/form">, "searchParams">) {
  const { id } = await searchParams;
  const scheduleId = typeof id === "string" ? id : null;

  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;
  if (!userId) {
    redirect("/login");
  }

  // Hanya kelas yang ia pegang sendiri (bukan kelas tempat ia tutor pengganti).
  const [coursesResult, hoursResult, schedulesResult] = await Promise.all([
    supabase
      .from("get_courses_for_tutor")
      .select("id, name")
      .eq("tutor_id", userId)
      .eq("is_active", true)
      .order("name"),
    // RLS view: hanya siswa di kelas yang ia ajar.
    supabase
      .from("get_student_course_hours")
      .select("course_id, remaining_hours, student_name")
      .eq("status", "active"),
    supabase
      .from("schedules")
      .select("id, course_id, duration_hours, starts_at")
      .in("status", ["scheduled", "ongoing"])
      .gt("starts_at", new Date().toISOString()),
  ]);
  const courses = coursesResult.data;

  // Bahan proyeksi peserta per kelas; les yang sedang diubah tidak ikut dihitung.
  const projection: Record<string, {
    lessons: {
      durationHours: number;
      startsAt: string;
    }[];
    students: {
      name: string;
      remainingHours: number;
    }[];
  }> = {};
  const projectionEntry = (courseId: string) => (projection[courseId] ??= {
    lessons: [],
    students: [],
  });
  for (const row of hoursResult.data ?? []) {
    projectionEntry(row.course_id).students.push({
      name: row.student_name,
      remainingHours: row.remaining_hours ?? 0,
    });
  }
  for (const schedule of schedulesResult.data ?? []) {
    if (schedule.id !== scheduleId) {
      projectionEntry(schedule.course_id).lessons.push({
        durationHours: schedule.duration_hours ?? 0,
        startsAt: new Date(schedule.starts_at).toISOString(),
      });
    }
  }

  let initialValues: LessonFormValues = {
    courseId: "",
    date: "",
    duration: "",
    note: "",
    startTime: "",
    tutorId: "",
  };
  if (scheduleId) {
    const {
      data: schedule,
      error,
    } = await supabase
      .from("schedules")
      .select("course_id, duration_hours, starts_at")
      .eq("id", scheduleId)
      .maybeSingle();
    // RLS: les kelas lain tidak terbaca; id bukan uuid juga error. Keduanya 404.
    if (error || !schedule) {
      notFound();
    }
    initialValues = {
      courseId: schedule.course_id,
      date: formatDateInputWIB(new Date(schedule.starts_at)),
      duration: schedule.duration_hours === null ? "" : String(schedule.duration_hours),
      note: "",
      startTime: formatTimeInputWIB(schedule.starts_at),
      tutorId: "",
    };
  }

  async function createSchedule(_state: LessonFormState, formData: FormData): Promise<LessonFormState> {
    "use server";
    const values = readLessonFormValues(formData, "");
    const supabase = await createClient();
    const { error } = await supabase.rpc("create_schedule", {
      course_id: values.courseId,
      ...readLessonTimes(values),
    });
    if (error) {
      return {
        error: formatActionError(error),
        values,
      };
    }
    redirect("/tutor/schedules");
  }

  async function updateSchedule(_state: LessonFormState, formData: FormData): Promise<LessonFormState> {
    "use server";
    const values = readLessonFormValues(formData, initialValues.courseId);
    const supabase = await createClient();
    const { error } = await supabase.rpc("update_schedule", {
      schedule_id: scheduleId!,
      ...readLessonTimes(values),
    });
    if (error) {
      return {
        error: formatActionError(error),
        values,
      };
    }
    redirect("/tutor/schedules");
  }

  return (
    <>
      <PageHeaderMolecule
        actions={(
          <ButtonLinkAtom
            href="/tutor/schedules"
            variant="secondary"
          >
            Kembali
          </ButtonLinkAtom>
        )}
        title={scheduleId ? "Ubah Les" : "Buat Les"}
      />
      <LessonFormOrganism
        cancelHref="/tutor/schedules"
        courses={courses ?? []}
        initialValues={initialValues}
        isEdit={Boolean(scheduleId)}
        minDate={formatDateInputWIB(new Date())}
        onSubmit={scheduleId ? updateSchedule : createSchedule}
        projection={projection}
      />
    </>
  );
}
