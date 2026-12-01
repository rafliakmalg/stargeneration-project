import { BadgeAtom } from "@/components/atoms/BadgeAtom";
import { CardAtom } from "@/components/atoms/CardAtom";
import { formatRupiah } from "@/lib/utils";

export type AdminProfitRow = {
  courseId: string;
  courseName: string;
  isFinal: boolean;
  lessonCount: number;
  revenue: number;
  tutorCost: number;
};

type AdminProfitTableOrganismProps = {
  rows: AdminProfitRow[];
};

export function AdminProfitTableOrganism({ rows }: AdminProfitTableOrganismProps) {
  if (rows.length === 0) {
    return (
      <CardAtom>
        <p className="text-sm text-cloud-dark">Belum ada les yang terlaksana di bulan ini.</p>
      </CardAtom>
    );
  }

  const total = rows.reduce(
    (sum, row) => ({
      revenue: sum.revenue + row.revenue,
      tutorCost: sum.tutorCost + row.tutorCost,
    }),
    {
      revenue: 0,
      tutorCost: 0,
    },
  );

  return (
    <CardAtom padded={false}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-cloud text-xs uppercase tracking-wide text-cloud-dark">
            <tr>
              <th className="px-4 py-3 font-semibold">Kelas</th>
              <th className="px-4 py-3 text-right font-semibold">Pendapatan les</th>
              <th className="px-4 py-3 text-right font-semibold">Biaya tutor</th>
              <th className="px-4 py-3 text-right font-semibold">Margin</th>
              <th className="px-4 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cloud">
            {rows.map((row) => {
              const margin = row.revenue - row.tutorCost;
              return (
                <tr key={row.courseId}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-navy">{row.courseName}</p>
                    <p className="text-xs text-cloud-dark">{row.lessonCount} les terlaksana</p>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatRupiah(row.revenue)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatRupiah(row.tutorCost)}</td>
                  <td className={`px-4 py-3 text-right font-semibold tabular-nums ${margin < 0 ? "text-danger" : "text-navy"}`}>
                    {formatRupiah(margin)}
                    {row.revenue > 0 && <span className="block text-xs font-normal text-cloud-dark">{Math.round((margin / row.revenue) * 100)}%</span>}
                  </td>
                  <td className="px-4 py-3">
                    <BadgeAtom tone={row.isFinal ? "success" : "gold"}>{row.isFinal ? "Final" : "Proyeksi"}</BadgeAtom>
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot className="border-t-2 border-cloud font-bold">
            <tr>
              <td className="px-4 py-3">Total</td>
              <td className="px-4 py-3 text-right tabular-nums">{formatRupiah(total.revenue)}</td>
              <td className="px-4 py-3 text-right tabular-nums">{formatRupiah(total.tutorCost)}</td>
              <td className="px-4 py-3 text-right tabular-nums">{formatRupiah(total.revenue - total.tutorCost)}</td>
              <td className="px-4 py-3" />
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="border-t border-cloud px-4 py-3 text-xs text-cloud-dark">
        Pendapatan = durasi × tarif invoice yang terpakai tiap siswa. Biaya = durasi × tarif tutor les itu.
        Final = logbook bulan itu sudah di-approve; Proyeksi = les selesai tapi logbook belum di-approve.
      </p>
    </CardAtom>
  );
}
