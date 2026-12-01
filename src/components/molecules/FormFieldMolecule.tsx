import type { ReactNode } from "react";
import { LabelAtom } from "@/components/atoms/LabelAtom";

type FormFieldMoleculeProps = {
  children: ReactNode;
  error?: string;
  hint?: string;
  htmlFor: string;
  label: string;
};

// Label + satu kontrol (InputAtom / SelectAtom / TextareaAtom) + teks bantuan atau error.
export function FormFieldMolecule({
  children,
  error,
  hint,
  htmlFor,
  label,
}: FormFieldMoleculeProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <LabelAtom htmlFor={htmlFor}>{label}</LabelAtom>
      {children}
      {error && <p className="text-xs text-danger">{error}</p>}
      {!error && hint && <p className="text-xs text-cloud-dark">{hint}</p>}
    </div>
  );
}
