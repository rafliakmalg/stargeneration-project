import type { ReactNode } from "react";

type LabelAtomProps = {
  children: ReactNode;
  htmlFor: string;
};

export function LabelAtom({
  children,
  htmlFor,
}: LabelAtomProps) {
  return (
    <label
      className="text-sm font-medium text-navy"
      htmlFor={htmlFor}
    >
      {children}
    </label>
  );
}
