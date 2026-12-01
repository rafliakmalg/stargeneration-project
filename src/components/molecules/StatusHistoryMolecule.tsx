type StatusHistoryMoleculeProps = {
  items: {
    actorName: string;
    at: string;
    label: string;
    note: string | null;
  }[];
};

// Riwayat status terbaru di atas, dengan pelaku, waktu, dan catatan (alasan).
export function StatusHistoryMolecule({ items }: StatusHistoryMoleculeProps) {
  if (items.length === 0) {
    return <p className="text-sm text-cloud-dark">Belum ada perubahan status.</p>;
  }

  return (
    <ol className="flex flex-col gap-3 border-l-2 border-cloud pl-4">
      {items.map((item, index) => (
        <li
          className="text-sm"
          key={index}
        >
          <p className="font-semibold text-navy">{item.label}</p>
          <p className="text-xs text-cloud-dark">{item.at} · {item.actorName}</p>
          {item.note && <p className="mt-1 text-navy/80">{item.note}</p>}
        </li>
      ))}
    </ol>
  );
}
