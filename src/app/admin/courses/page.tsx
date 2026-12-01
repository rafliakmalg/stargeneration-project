import type { Metadata } from "next";
import { Suspense } from "react";
import { ButtonLinkAtom } from "@/components/atoms/ButtonLinkAtom";
import { LoadingAtom } from "@/components/atoms/LoadingAtom";
import { PageHeaderMolecule } from "@/components/molecules/PageHeaderMolecule";
import { TabsMolecule } from "@/components/molecules/TabsMolecule";
import { CourseTableOrganism } from "@/components/organisms/CourseTableOrganism";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Kelas",
};

export default function AdminClassesPage({ searchParams }: PageProps<"/admin/courses">) {
  return (
    <>
      <PageHeaderMolecule
        actions={<ButtonLinkAtom href="/admin/courses/form">Buat kelas</ButtonLinkAtom>}
        description="Tarif, kapasitas, dan tutor setiap kelas."
        title="Kelas"
      />
      <Suspense fallback={<LoadingAtom />}>
        <AdminClassesContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

// Bagian yang membaca data dipisah ke dalam Suspense agar judul halaman langsung tampil.
async function AdminClassesContent({ searchParams }: Pick<PageProps<"/admin/courses">, "searchParams">) {
  const { status } = await searchParams;
  const isArchived = status === "archived";

  const supabase = await createClient();
  const [coursesResult, seatsResult] = await Promise.all([
    supabase
      .from("courses")
      .select("id, capacity, level, mode, name, student_hourly_rate, tutor_hourly_rate, tutor:users!courses_tutor_id_fkey(name)")
      .eq("is_active", !isArchived)
      .order("name"),
    supabase
      .from("student_courses")
      .select("course_id")
      .eq("status", "active"),
  ]);
  if (coursesResult.error) {
    throw new Error(coursesResult.error.message);
  }
  if (seatsResult.error) {
    throw new Error(seatsResult.error.message);
  }

  const seatsByCourse = new Map<string, number>();
  for (const seat of seatsResult.data) {
    seatsByCourse.set(seat.course_id, (seatsByCourse.get(seat.course_id) ?? 0) + 1);
  }

  const courses = coursesResult.data.map((course) => ({
    capacity: course.capacity,
    id: course.id,
    level: course.level,
    mode: course.mode,
    name: course.name,
    seatsTaken: seatsByCourse.get(course.id) ?? 0,
    studentHourlyRate: course.student_hourly_rate,
    tutorHourlyRate: course.tutor_hourly_rate,
    tutorName: course.tutor.name,
  }));

  const tabs = [
    {
      href: "/admin/courses",
      isActive: !isArchived,
      label: "Aktif",
    },
    {
      href: "/admin/courses?status=archived",
      isActive: isArchived,
      label: "Arsip",
    },
  ];

  return (
    <>
      <TabsMolecule items={tabs} />
      <CourseTableOrganism
        courses={courses}
        emptyMessage={isArchived ? "Belum ada kelas yang diarsipkan." : "Belum ada kelas aktif."}
      />
    </>
  );
}
