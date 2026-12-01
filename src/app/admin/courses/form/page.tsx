import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ButtonLinkAtom } from "@/components/atoms/ButtonLinkAtom";
import { LoadingAtom } from "@/components/atoms/LoadingAtom";
import { PageHeaderMolecule } from "@/components/molecules/PageHeaderMolecule";
import {
  CourseFormOrganism,
  type CourseFormState,
  type CourseFormValues,
} from "@/components/organisms/CourseFormOrganism";
import { createClient } from "@/lib/supabase/server";
import { formatActionError } from "@/lib/utils";
import type { Database } from "@/types/database";
import { FormTemplate } from "@/components/templates/FormTemplate";

export async function generateMetadata({
  searchParams,
}: PageProps<"/admin/courses/form">): Promise<Metadata> {
  const { id } = await searchParams;
  return {
    title: id ? "Ubah Kelas" : "Buat Kelas",
  };
}

function readCourseFormValues(formData: FormData): CourseFormValues {
  const read = (key: string) => String(formData.get(key) ?? "");
  return {
    capacity: read("capacity"),
    description: read("description"),
    isActive: read("isActive") || "true",
    level: read("level"),
    mode: read("mode"),
    name: read("name"),
    note: read("note"),
    studentHourlyRate: read("studentHourlyRate"),
    tutorHourlyRate: read("tutorHourlyRate"),
    tutorId: read("tutorId"),
  };
}

export default function AdminClassFormPage({ searchParams }: PageProps<"/admin/courses/form">) {
  return (
    <FormTemplate>
      <Suspense fallback={<LoadingAtom />}>
        <AdminClassForm searchParams={searchParams} />
      </Suspense>
    </FormTemplate>
  );
}

// Judul ikut di sini karena bergantung pada ?id.
async function AdminClassForm({ searchParams }: Pick<PageProps<"/admin/courses/form">, "searchParams">) {
  const { id } = await searchParams;
  const courseId = typeof id === "string" ? id : null;

  const supabase = await createClient();
  const {
    data: tutors,
    error: tutorsError,
  } = await supabase
    .from("users")
    .select("id, name")
    .eq("role", "tutor")
    .eq("is_active", true)
    .order("name");
  if (tutorsError) {
    throw new Error(tutorsError.message);
  }

  let initialValues: CourseFormValues = {
    capacity: "",
    description: "",
    isActive: "true",
    level: "",
    mode: "",
    name: "",
    note: "",
    studentHourlyRate: "",
    tutorHourlyRate: "",
    tutorId: "",
  };
  let seatsTaken = 0;

  if (courseId) {
    const [courseResult, seatsResult] = await Promise.all([
      supabase
        .from("courses")
        .select("*")
        .eq("id", courseId)
        .maybeSingle(),
      supabase
        .from("student_courses")
        .select("id", {
          count: "exact",
          head: true,
        })
        .eq("course_id", courseId)
        .eq("status", "active"),
    ]);
    // id bukan uuid juga menghasilkan error, jadi keduanya dianggap tidak ditemukan.
    if (courseResult.error || !courseResult.data) {
      notFound();
    }
    const course = courseResult.data;
    initialValues = {
      capacity: String(course.capacity),
      description: course.description ?? "",
      isActive: String(course.is_active),
      level: course.level,
      mode: course.mode,
      name: course.name,
      note: "",
      studentHourlyRate: String(course.student_hourly_rate),
      tutorHourlyRate: String(course.tutor_hourly_rate),
      tutorId: course.tutor_id,
    };
    seatsTaken = seatsResult.count ?? 0;
  }

  async function createCourse(_state: CourseFormState, formData: FormData): Promise<CourseFormState> {
    "use server";
    const values = readCourseFormValues(formData);
    const supabase = await createClient();
    const { error } = await supabase.rpc("create_course", {
      capacity: Number(values.capacity),
      description: values.description,
      is_active: true,
      level: values.level,
      mode: values.mode as Database["public"]["Enums"]["enum_course_mode"],
      name: values.name,
      student_hourly_rate: Number(values.studentHourlyRate),
      tutor_hourly_rate: Number(values.tutorHourlyRate),
      tutor_id: values.tutorId,
    });
    if (error) {
      return {
        error: formatActionError(error),
        values,
      };
    }
    redirect("/admin/courses");
  }

  async function updateCourse(_state: CourseFormState, formData: FormData): Promise<CourseFormState> {
    "use server";
    const values = readCourseFormValues(formData);
    const supabase = await createClient();
    const { error } = await supabase.rpc("update_course", {
      capacity: Number(values.capacity),
      course_id: courseId!,
      description: values.description,
      is_active: values.isActive === "true",
      level: values.level,
      mode: values.mode as Database["public"]["Enums"]["enum_course_mode"],
      name: values.name,
      note: values.note || undefined,
      student_hourly_rate: Number(values.studentHourlyRate),
      tutor_hourly_rate: Number(values.tutorHourlyRate),
      tutor_id: values.tutorId,
    });
    if (error) {
      return {
        error: formatActionError(error),
        values,
      };
    }
    redirect(values.isActive === "true" ? "/admin/courses" : "/admin/courses?status=archived");
  }

  return (
    <>
      <PageHeaderMolecule
        actions={(
          <ButtonLinkAtom
            href="/admin/courses"
            variant="secondary"
          >
            Kembali
          </ButtonLinkAtom>
        )}
        title={courseId ? "Ubah Kelas" : "Buat Kelas"}
      />
      <CourseFormOrganism
        cancelHref="/admin/courses"
        initialValues={initialValues}
        isEdit={Boolean(courseId)}
        onSubmit={courseId ? updateCourse : createCourse}
        seatsTaken={seatsTaken}
        tutors={tutors}
      />
    </>
  );
}
