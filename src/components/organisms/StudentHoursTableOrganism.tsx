import { BadgeAtom } from "@/components/atoms/BadgeAtom";
import { CardAtom } from "@/components/atoms/CardAtom";
import { formatHours } from "@/lib/utils";

export type StudentHoursRow = {
  courseName: string;
  id: string;
  nextLessonHours: number | null;
  purchasedHours: number;
  remainingHours: number;
  studentName: string;
  usedHours: number;
};

type StudentHoursTableOrganismProps = {
  rows: StudentHoursRow[];
};

export function StudentHoursTableOrganism({ rows }: StudentHoursTableOrganismProps) {
  if (rows.length === 0) {
    return (
      <CardAtom>
        <p className="text-sm text-cloud-dark">Belum ada siswa terdaftar.</p>
      </CardAtom>
    );
  }

  return (
    <CardAtom padded={false}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-cloud text-xs uppercase tracking-wide text-cloud-dark">
            <tr>
              <th className="px-4 py-3 font-semibold">Siswa & kelas</th>
              <th className="px-4 py-3 text-right font-semibold">Dibeli</th>
              <th className="px-4 py-3 text-right font-semibold">Terpakai</th>
              <th className="px-4 py-3 text-right font-semibold">Sisa</th>
              <th className="px-4 py-3 font-semibold">Les berikutnya</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cloud">
            {rows.map((row) => {
              // Sisa jam kurang dari durasi les berikutnya = siswa tidak terhitung peserta les itu.
              const isInsufficient = row.nextLessonHours !== null && row.remainingHours < row.nextLessonHours;
              return (
                <tr key={row.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-navy">{row.studentName}</p>
                    <p className="text-xs text-cloud-dark">{row.courseName}</p>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatHours(row.purchasedHours)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatHours(row.usedHours)}</td>
                  <td className={`px-4 py-3 text-right font-bold tabular-nums ${isInsufficient ? "text-danger" : "text-navy"}`}>
                    {formatHours(row.remainingHours)}
                  </td>
                  <td className="px-4 py-3">
                    {row.nextLessonHours === null && <span className="text-xs text-cloud-dark">Belum ada</span>}
                    {row.nextLessonHours !== null && (
                      <BadgeAtom tone={isInsufficient ? "danger" : "success"}>
                        {formatHours(row.nextLessonHours)} · {isInsufficient ? "jam tidak cukup" : "ikut"}
                      </BadgeAtom>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </CardAtom>
  );
}
