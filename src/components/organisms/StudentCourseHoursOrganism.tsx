import { AlertAtom } from "@/components/atoms/AlertAtom";
import { ButtonLinkAtom } from "@/components/atoms/ButtonLinkAtom";
import { CardAtom } from "@/components/atoms/CardAtom";
import { formatHours } from "@/lib/utils";

export type StudentCourseHoursItem = {
  courseName: string;
  hasPaid: boolean;
  nextLesson: {
    dayLabel: string;
    durationHours: number;
    timeLabel: string;
  } | null;
  purchasedHours: number;
  remainingHours: number;
  studentCourseId: string;
  usedHours: number;
};

type StudentCourseHoursOrganismProps = {
  courses: StudentCourseHoursItem[];
};

export function StudentCourseHoursOrganism({ courses }: StudentCourseHoursOrganismProps) {
  if (courses.length === 0) {
    return (
      <CardAtom>
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm text-cloud-dark">Anda belum mengikuti kelas apa pun.</p>
          <ButtonLinkAtom href="/student/courses">Lihat kelas</ButtonLinkAtom>
        </div>
      </CardAtom>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {courses.map((course) => {
        // Sisa jam kurang dari durasi les berikutnya = siswa tidak terhitung peserta les itu.
        const isInsufficient = course.nextLesson !== null && course.remainingHours < course.nextLesson.durationHours;
        return (
          <article
            className="flex flex-col gap-4 rounded-card border border-cloud bg-white p-5"
            key={course.studentCourseId}
          >
            <h2 className="text-lg font-bold leading-snug text-navy">{course.courseName}</h2>

            {course.hasPaid ? (
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-cloud-dark">Sisa jam</p>
                  <p className={`text-3xl font-bold tabular-nums ${isInsufficient ? "text-danger" : "text-navy"}`}>
                    {formatHours(course.remainingHours)}
                  </p>
                </div>
                <p className="text-right text-xs text-cloud-dark">
                  Dibeli {formatHours(course.purchasedHours)}
                  <br />
                  Terpakai {formatHours(course.usedHours)}
                </p>
              </div>
            ) : (
              <p className="text-sm text-cloud-dark">
                Jam paket bisa dipakai setelah invoice pertama Anda lunas.
              </p>
            )}

            {course.nextLesson && (
              <div className="rounded-card bg-surface px-3 py-2 text-sm">
                <p className="text-xs text-cloud-dark">Les berikutnya</p>
                <p className="font-semibold">
                  {course.nextLesson.dayLabel}, {course.nextLesson.timeLabel} WIB ({formatHours(course.nextLesson.durationHours)})
                </p>
              </div>
            )}

            {isInsufficient && (
              <AlertAtom>
                Sisa jam tidak cukup untuk les berikutnya. Anda tidak terhitung peserta les itu sampai paket diperpanjang dan lunas.
              </AlertAtom>
            )}

            <div className="mt-auto flex flex-wrap gap-2 border-t border-cloud pt-4">
              {course.hasPaid ? (
                <ButtonLinkAtom href={`/student/student-payments/form?student_course_id=${course.studentCourseId}`}>
                  Perpanjang paket
                </ButtonLinkAtom>
              ) : (
                <ButtonLinkAtom href="/student/student-payments">Lihat invoice</ButtonLinkAtom>
              )}
              <ButtonLinkAtom
                href="/student/schedules"
                variant="secondary"
              >
                Jadwal
              </ButtonLinkAtom>
            </div>
          </article>
        );
      })}
    </div>
  );
}
