import type { ReactNode } from "react";

type RadioCardAtomProps = {
  checked: boolean;
  children: ReactNode;
  name: string;
  onChange: (value: string) => void;
  required?: boolean;
  value: string;
};

// Pilihan radio berbentuk kartu; radio aslinya disembunyikan tapi tetap bisa dipakai keyboard.
export function RadioCardAtom({
  checked,
  children,
  name,
  onChange,
  required = false,
  value,
}: RadioCardAtomProps) {
  return (
    <label className={`flex cursor-pointer flex-col gap-0.5 rounded-card border-2 bg-white px-4 py-3 text-sm transition-colors has-focus-visible:outline-2 has-focus-visible:outline-gold ${checked ? "border-navy" : "border-cloud hover:border-cloud-dark"}`}>
      <input
        checked={checked}
        className="sr-only"
        name={name}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        type="radio"
        value={value}
      />
      {children}
    </label>
  );
}
