"use client";

import { BadgeAtom } from "@/components/atoms/BadgeAtom";
import { ButtonLinkAtom } from "@/components/atoms/ButtonLinkAtom";
import { CardAtom } from "@/components/atoms/CardAtom";
import { ConfirmDialogMolecule } from "@/components/molecules/ConfirmDialogMolecule";
import { formatScheduleStatus } from "@/lib/utils";
import type { Database } from "@/types/database";

export type LessonItem = {
  canCancel: boolean;
  canEdit: boolean;
  canFinish: boolean;
  canStart: boolean;
  courseName: string;
  dayLabel: string;
  detail: string | null;
  durationLabel: string;
  id: string;
  isMissed: boolean;
  status: Database["public"]["Enums"]["enum_schedule_status"];
  timeLabel: string;
};

type LessonListOrganismProps = {
  // Tanpa basePath/onStart/onFinish = hanya dilihat (mis. halaman siswa).
  // basePath: awalan route untuk Ubah & Batalkan, mis. "/tutor/schedules".
  basePath?: string;
  emptyMessage: string;
  lessons: LessonItem[];
  onFinish?: (scheduleId: string) => Promise<string | null>;
  onStart?: (scheduleId: string) => Promise<string | null>;
  // Halaman proses per les (admin), mis. "/admin/schedules/form".
  processPath?: string;
};

const statusTones = {
  cancelled: "muted",
  completed: "success",
  ongoing: "gold",
  scheduled: "navy",
} as const;

export function LessonListOrganism({
  basePath,
  emptyMessage,
  lessons,
  onFinish,
  onStart,
  processPath,
}: LessonListOrganismProps) {
  if (lessons.length === 0) {
    return (
      <CardAtom>
        <p className="text-sm text-cloud-dark">{emptyMessage}</p>
      </CardAtom>
    );
  }

  // Urutan dari page dipertahankan; les dikelompokkan per hari.
  const groups: {
    dayLabel: string;
    lessons: LessonItem[];
  }[] = [];
  for (const lesson of lessons) {
    const lastGroup = groups.at(-1);
    if (lastGroup?.dayLabel === lesson.dayLabel) {
      lastGroup.lessons.push(lesson);
    } else {
      groups.push({
        dayLabel: lesson.dayLabel,
        lessons: [lesson],
      });
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {groups.map((group) => (
        <section
          className="flex flex-col gap-2"
          key={group.dayLabel}
        >
          <h2 className="text-sm font-bold text-cloud-dark">{group.dayLabel}</h2>
          {group.lessons.map((lesson) => (
            <article
              className="flex flex-col gap-3 rounded-card border border-cloud bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
              key={lesson.id}
            >
              <div className="flex gap-4">
                <div className="w-28 shrink-0">
                  <p className="font-bold tabular-nums text-navy">{lesson.timeLabel}</p>
                  <p className="text-xs text-cloud-dark">{lesson.durationLabel}</p>
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-navy">{lesson.courseName}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <BadgeAtom tone={statusTones[lesson.status]}>{formatScheduleStatus(lesson.status)}</BadgeAtom>
                    {lesson.isMissed && <BadgeAtom tone="danger">Terlewat</BadgeAtom>}
                  </div>
                  {lesson.detail && <p className="mt-1 text-xs text-cloud-dark">{lesson.detail}</p>}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                {lesson.canStart && onStart && (
                  <ConfirmDialogMolecule
                    confirmLabel="Mulai"
                    message={`${lesson.courseName}, ${lesson.timeLabel}. Les ditandai berlangsung.`}
                    onConfirm={() => onStart(lesson.id)}
                    title="Mulai les?"
                    triggerLabel="Mulai"
                  />
                )}
                {lesson.canFinish && onFinish && (
                  <ConfirmDialogMolecule
                    confirmLabel="Selesai"
                    message="Jam siswa peserta langsung dipotong dan tidak bisa dibatalkan tutor."
                    onConfirm={() => onFinish(lesson.id)}
                    title="Selesaikan les?"
                    triggerLabel="Selesai"
                  />
                )}
                {lesson.canEdit && basePath && (
                  <ButtonLinkAtom
                    href={`${basePath}/form?id=${lesson.id}`}
                    variant="secondary"
                  >
                    Ubah
                  </ButtonLinkAtom>
                )}
                {lesson.canCancel && basePath && (
                  <ButtonLinkAtom
                    href={`${basePath}/cancel?id=${lesson.id}`}
                    variant="link"
                  >
                    Batalkan
                  </ButtonLinkAtom>
                )}
                {processPath && (
                  <ButtonLinkAtom
                    href={`${processPath}?id=${lesson.id}`}
                    variant="secondary"
                  >
                    Proses
                  </ButtonLinkAtom>
                )}
              </div>
            </article>
          ))}
        </section>
      ))}
    </div>
  );
}
