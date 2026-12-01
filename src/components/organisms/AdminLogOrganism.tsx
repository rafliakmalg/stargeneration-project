import { BadgeAtom } from "@/components/atoms/BadgeAtom";
import { ButtonAtom } from "@/components/atoms/ButtonAtom";
import { ButtonLinkAtom } from "@/components/atoms/ButtonLinkAtom";
import { CardAtom } from "@/components/atoms/CardAtom";
import { InputAtom } from "@/components/atoms/InputAtom";
import { SelectAtom } from "@/components/atoms/SelectAtom";
import { FormFieldMolecule } from "@/components/molecules/FormFieldMolecule";
import type { Database } from "@/types/database";

export type AdminLogEntry = {
  action: Database["public"]["Enums"]["enum_log_action"];
  actorName: string;
  atLabel: string;
  changes: string[];
  id: string;
  note: string | null;
  refId: string;
  refLabel: string;
};

type AdminLogOrganismProps = {
  actors: {
    id: string;
    name: string;
  }[];
  entries: AdminLogEntry[];
  filters: {
    actor: string;
    ref: string;
    refId: string;
  };
  refs: {
    label: string;
    value: string;
  }[];
};

const actionTexts = {
  create: {
    label: "Dibuat",
    tone: "success",
  },
  delete: {
    label: "Dihapus",
    tone: "danger",
  },
  update: {
    label: "Diubah",
    tone: "navy",
  },
} as const;

export function AdminLogOrganism({
  actors,
  entries,
  filters,
  refs,
}: AdminLogOrganismProps) {
  return (
    <div className="flex flex-col gap-4">
      {/* Filter lewat query string (GET), jadi hasilnya bisa dibagikan sebagai link. */}
      <CardAtom>
        <form
          action="/admin/logs"
          className="grid items-end gap-3 sm:grid-cols-4"
          method="get"
        >
          <FormFieldMolecule
            htmlFor="ref"
            label="Data"
          >
            <SelectAtom
              defaultValue={filters.ref}
              id="ref"
              name="ref"
              options={[
                {
                  label: "Semua",
                  value: "",
                },
                ...refs,
              ]}
            />
          </FormFieldMolecule>
          <FormFieldMolecule
            htmlFor="actor"
            label="Pelaku"
          >
            <SelectAtom
              defaultValue={filters.actor}
              id="actor"
              name="actor"
              options={[
                {
                  label: "Semua",
                  value: "",
                },
                {
                  label: "Sistem",
                  value: "system",
                },
                ...actors.map((actor) => ({
                  label: actor.name,
                  value: actor.id,
                })),
              ]}
            />
          </FormFieldMolecule>
          <FormFieldMolecule
            htmlFor="ref_id"
            label="Id data"
          >
            <InputAtom
              defaultValue={filters.refId}
              id="ref_id"
              name="ref_id"
              placeholder="uuid"
            />
          </FormFieldMolecule>
          <div className="flex gap-2">
            <ButtonAtom type="submit">Terapkan</ButtonAtom>
            <ButtonLinkAtom
              href="/admin/logs"
              variant="secondary"
            >
              Reset
            </ButtonLinkAtom>
          </div>
        </form>
      </CardAtom>

      {entries.length === 0 && (
        <CardAtom>
          <p className="text-sm text-cloud-dark">Tidak ada perubahan yang cocok dengan filter.</p>
        </CardAtom>
      )}

      {entries.length > 0 && (
        <CardAtom padded={false}>
          <ul className="divide-y divide-cloud">
            {entries.map((entry) => (
              <li
                className="flex flex-col gap-1 px-4 py-3 text-sm"
                key={entry.id}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <BadgeAtom tone={actionTexts[entry.action].tone}>{actionTexts[entry.action].label}</BadgeAtom>
                  <span className="font-semibold text-navy">{entry.refLabel}</span>
                  <a
                    className="font-mono text-xs text-cloud-dark underline-offset-4 hover:underline"
                    href={`/admin/logs?ref_id=${entry.refId}`}
                  >
                    {entry.refId.slice(0, 8)}
                  </a>
                </div>
                <p className="text-xs text-cloud-dark">{entry.atLabel} · {entry.actorName}</p>
                {entry.note && <p className="text-navy/80">Alasan: {entry.note}</p>}
                {entry.changes.length > 0 && (
                  <ul className="mt-1 flex flex-col gap-0.5 font-mono text-xs text-navy/80">
                    {entry.changes.map((change) => (
                      <li key={change}>{change}</li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </CardAtom>
      )}
    </div>
  );
}
