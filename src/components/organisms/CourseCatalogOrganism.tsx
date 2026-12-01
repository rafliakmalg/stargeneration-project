import { BadgeAtom } from "@/components/atoms/BadgeAtom";
import { ButtonLinkAtom } from "@/components/atoms/ButtonLinkAtom";
import { CardAtom } from "@/components/atoms/CardAtom";
import { formatCourseMode, formatRupiah } from "@/lib/utils";
import type { Database } from "@/types/database";

export type CourseCatalogItem = {
  capacity: number;
  description: string | null;
  id: string;
  level: string;
  mode: Database["public"]["Enums"]["enum_course_mode"];
  name: string;
  seatsTaken: number;
  // Posisi siswa yang login di kelas ini.
  status: "available" | "full" | "paid" | "pending_verification" | "unpaid";
  studentCourseId: string | null;
  studentHourlyRate: number;
  tutorName: string;
};

type CourseCatalogOrganismProps = {
  courses: CourseCatalogItem[];
};

export function CourseCatalogOrganism({ courses }: CourseCatalogOrganismProps) {
  if (courses.length === 0) {
    return (
      <CardAtom>
        <p className="text-sm text-cloud-dark">Belum ada kelas yang dibuka.</p>
      </CardAtom>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {courses.map((course) => (
        <article
          className="flex flex-col gap-4 rounded-card border border-cloud bg-white p-5"
          key={course.id}
        >
          <div className="flex flex-wrap items-center gap-2">
            <BadgeAtom tone="navy">{course.level}</BadgeAtom>
            <BadgeAtom tone="muted">{formatCourseMode(course.mode)}</BadgeAtom>
          </div>
          <div>
            <h2 className="text-lg font-bold leading-snug text-navy">{course.name}</h2>
            <p className="mt-1 text-sm text-cloud-dark">Tutor: {course.tutorName}</p>
          </div>
          {course.description && <p className="text-sm text-navy/80">{course.description}</p>}
          <div className="mt-auto flex items-end justify-between gap-4 border-t border-cloud pt-4">
            <div>
              <p className="text-lg font-bold tabular-nums text-navy">
                {formatRupiah(course.studentHourlyRate)}
                <span className="text-sm font-normal text-cloud-dark"> / jam</span>
              </p>
              <p className="text-xs text-cloud-dark">
                Sisa kursi {Math.max(course.capacity - course.seatsTaken, 0)} dari {course.capacity}
              </p>
            </div>
            <CourseCatalogAction course={course} />
          </div>
        </article>
      ))}
    </div>
  );
}

function CourseCatalogAction({ course }: { course: CourseCatalogItem }) {
  switch (course.status) {
    case "available":
      return <ButtonLinkAtom href={`/student/student-courses/form?course_id=${course.id}`}>Daftar</ButtonLinkAtom>;
    case "full":
      return <BadgeAtom tone="muted">Penuh</BadgeAtom>;
    case "paid":
      return (
        <div className="flex flex-col items-end gap-1">
          <BadgeAtom tone="success">Terdaftar</BadgeAtom>
          <ButtonLinkAtom
            href={`/student/student-payments/form?student_course_id=${course.studentCourseId}`}
            variant="link"
          >
            Perpanjang paket
          </ButtonLinkAtom>
        </div>
      );
    case "pending_verification":
      return <BadgeAtom tone="gold">Menunggu verifikasi</BadgeAtom>;
    case "unpaid":
      return <BadgeAtom tone="gold">Menunggu pembayaran</BadgeAtom>;
  }
}
