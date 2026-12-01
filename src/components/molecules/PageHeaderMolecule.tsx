import type { ReactNode } from "react";

type PageHeaderMoleculeProps = {
  actions?: ReactNode;
  description?: string;
  title: string;
};

export function PageHeaderMolecule({
  actions,
  description,
  title,
}: PageHeaderMoleculeProps) {
  return (
    <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold text-navy">{title}</h1>
        {description && <p className="mt-1 text-sm text-cloud-dark">{description}</p>}
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </header>
  );
}
