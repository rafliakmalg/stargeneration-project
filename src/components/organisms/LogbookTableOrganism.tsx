import { BadgeAtom } from "@/components/atoms/BadgeAtom";
import { ButtonLinkAtom } from "@/components/atoms/ButtonLinkAtom";
import { CardAtom } from "@/components/atoms/CardAtom";
import { formatLogbookStatus } from "@/lib/utils";
import type { Database } from "@/types/database";

export type LogbookRow = {
  courseName: string;
  filledCount: number;
  href: string;
  id: string;
  itemCount: number;
  monthLabel: string;
  status: Database["public"]["Enums"]["enum_logbook_status"];
};

type LogbookTableOrganismProps = {
  actionLabel: string;
  emptyMessage: string;
  logbooks: LogbookRow[];
};

const statusTones = {
  approved: "success",
  draft: "muted",
  revision: "danger",
  submitted: "gold",
} as const;

export function LogbookTableOrganism({
  actionLabel,
  emptyMessage,
  logbooks,
}: LogbookTableOrganismProps) {
  if (logbooks.length === 0) {
    return (
      <CardAtom>
        <p className="text-sm text-cloud-dark">{emptyMessage}</p>
      </CardAtom>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {logbooks.map((logbook) => (
        <article
          className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-cloud bg-white p-4"
          key={logbook.id}
        >
          <div>
            <p className="text-xs font-semibold text-cloud-dark">{logbook.monthLabel}</p>
            <p className="font-semibold text-navy">{logbook.courseName}</p>
            <p className="text-xs text-cloud-dark">
              {logbook.filledCount} dari {logbook.itemCount} entri lengkap
            </p>
          </div>
          <div className="flex items-center gap-3">
            <BadgeAtom tone={statusTones[logbook.status]}>{formatLogbookStatus(logbook.status)}</BadgeAtom>
            <ButtonLinkAtom
              href={logbook.href}
              variant="secondary"
            >
              {actionLabel}
            </ButtonLinkAtom>
          </div>
        </article>
      ))}
    </div>
  );
}
