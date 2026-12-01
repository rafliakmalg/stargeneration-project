import { BadgeAtom } from "@/components/atoms/BadgeAtom";
import { ButtonLinkAtom } from "@/components/atoms/ButtonLinkAtom";
import { CardAtom } from "@/components/atoms/CardAtom";
import { formatCourseMode, formatRupiah } from "@/lib/utils";
import type { Database } from "@/types/database";

export type CourseTableRow = {
  capacity: number;
  id: string;
  level: string;
  mode: Database["public"]["Enums"]["enum_course_mode"];
  name: string;
  seatsTaken: number;
  studentHourlyRate: number;
  tutorHourlyRate: number;
  tutorName: string;
};

type CourseTableOrganismProps = {
  courses: CourseTableRow[];
  emptyMessage: string;
};

export function CourseTableOrganism({
  courses,
  emptyMessage,
}: CourseTableOrganismProps) {
  if (courses.length === 0) {
    return (
      <CardAtom>
        <p className="text-sm text-cloud-dark">{emptyMessage}</p>
      </CardAtom>
    );
  }

  return (
    <CardAtom padded={false}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-cloud text-xs uppercase tracking-wide text-cloud-dark">
            <tr>
              <th className="px-4 py-3 font-semibold">Kelas</th>
              <th className="px-4 py-3 font-semibold">Tutor</th>
              <th className="px-4 py-3 font-semibold">Kursi</th>
              <th className="px-4 py-3 text-right font-semibold">Tarif siswa / jam</th>
              <th className="px-4 py-3 text-right font-semibold">Tarif tutor / jam</th>
              <th className="px-4 py-3">
                <span className="sr-only">Aksi</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cloud">
            {courses.map((course) => (
              <tr key={course.id}>
                <td className="px-4 py-3">
                  <p className="font-semibold text-navy">{course.name}</p>
                  <p className="mt-0.5 flex items-center gap-2 text-xs text-cloud-dark">
                    {course.level}
                    <BadgeAtom tone="muted">{formatCourseMode(course.mode)}</BadgeAtom>
                  </p>
                </td>
                <td className="px-4 py-3">{course.tutorName}</td>
                <td className="px-4 py-3">
                  <BadgeAtom tone={course.seatsTaken >= course.capacity ? "gold" : "navy"}>
                    {course.seatsTaken} / {course.capacity}
                    {course.seatsTaken >= course.capacity && " · Penuh"}
                  </BadgeAtom>
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{formatRupiah(course.studentHourlyRate)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{formatRupiah(course.tutorHourlyRate)}</td>
                <td className="px-4 py-3 text-right">
                  <ButtonLinkAtom
                    href={`/admin/courses/form?id=${course.id}`}
                    variant="link"
                  >
                    Ubah
                  </ButtonLinkAtom>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </CardAtom>
  );
}
