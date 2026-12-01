type StatCardMoleculeProps = {
  hint?: string;
  label: string;
  tone?: "danger" | "navy";
  value: string;
};

export function StatCardMolecule({
  hint,
  label,
  tone = "navy",
  value,
}: StatCardMoleculeProps) {
  return (
    <div className="flex flex-col gap-1 rounded-card border border-cloud bg-white p-5">
      <p className="text-sm text-cloud-dark">{label}</p>
      <p className={`text-2xl font-bold tabular-nums ${tone === "danger" ? "text-danger" : "text-navy"}`}>{value}</p>
      {hint && <p className={`text-xs ${tone === "danger" ? "text-danger" : "text-cloud-dark"}`}>{hint}</p>}
    </div>
  );
}
