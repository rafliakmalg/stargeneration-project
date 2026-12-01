import type { ReactNode } from "react";

type CardAtomProps = {
  children: ReactNode;
  padded?: boolean;
};

export function CardAtom({
  children,
  padded = true,
}: CardAtomProps) {
  return (
    <div className={`rounded-card border border-cloud bg-white ${padded ? "p-6" : ""}`}>
      {children}
    </div>
  );
}
