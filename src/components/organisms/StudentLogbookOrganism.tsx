import { CardAtom } from "@/components/atoms/CardAtom";

export type StudentLogbook = {
  courseName: string;
  id: string;
  items: {
    activities: string;
    dayLabel: string;
    id: string;
    note: string | null;
    observation: string;
    recommendation: string;
    topic: string;
  }[];
  monthLabel: string;
};

type StudentLogbookOrganismProps = {
  logbooks: StudentLogbook[];
};

const entryFields = [
  {
    key: "topic",
    label: "Topik",
  },
  {
    key: "activities",
    label: "Aktivitas",
  },
  {
    key: "observation",
    label: "Observasi tutor",
  },
  {
    key: "recommendation",
    label: "Rekomendasi",
  },
] as const;

export function StudentLogbookOrganism({ logbooks }: StudentLogbookOrganismProps) {
  if (logbooks.length === 0) {
    return (
      <CardAtom>
        <p className="text-sm text-cloud-dark">Belum ada logbook yang di-approve untuk kelas Anda.</p>
      </CardAtom>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {logbooks.map((logbook) => (
        <section
          className="flex flex-col gap-3"
          key={logbook.id}
        >
          <div>
            <p className="text-xs font-semibold text-cloud-dark">{logbook.monthLabel}</p>
            <h2 className="text-lg font-bold text-navy">{logbook.courseName}</h2>
          </div>
          {logbook.items.length === 0 && (
            <p className="text-sm text-cloud-dark">Tidak ada les sejak Anda bergabung di bulan ini.</p>
          )}
          {logbook.items.map((item) => (
            <CardAtom key={item.id}>
              <div className="flex flex-col gap-3">
                <p className="text-sm font-bold">{item.dayLabel}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {entryFields.map((field) => (
                    <div key={field.key}>
                      <p className="text-xs font-semibold text-cloud-dark">{field.label}</p>
                      <p className="whitespace-pre-line text-sm">{item[field.key] || "-"}</p>
                    </div>
                  ))}
                </div>
                {item.note && (
                  <div className="rounded-card border border-gold/60 bg-gold/10 px-3 py-2 text-sm">
                    <p className="text-xs font-semibold">Catatan untuk Anda</p>
                    <p className="whitespace-pre-line">{item.note}</p>
                  </div>
                )}
              </div>
            </CardAtom>
          ))}
        </section>
      ))}
    </div>
  );
}
