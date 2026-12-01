import type { ReactNode } from "react";

type BadgeAtomProps = {
  children: ReactNode;
  tone?: "danger" | "gold" | "muted" | "navy" | "success";
};

const toneClassNames = {
  danger: "bg-danger/10 text-danger",
  gold: "bg-gold/20 text-navy",
  muted: "bg-cloud text-cloud-dark",
  navy: "bg-navy/10 text-navy",
  success: "bg-success/10 text-success",
};

export function BadgeAtom({
  children,
  tone = "navy",
}: BadgeAtomProps) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${toneClassNames[tone]}`}>
      {children}
    </span>
  );
}
