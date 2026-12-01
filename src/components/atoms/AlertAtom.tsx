import type { ReactNode } from "react";

type AlertAtomProps = {
  children: ReactNode;
  tone?: "danger" | "success";
};

const toneClassNames = {
  danger: "border-danger/30 bg-danger/5 text-danger",
  success: "border-success/30 bg-success/5 text-success",
};

export function AlertAtom({
  children,
  tone = "danger",
}: AlertAtomProps) {
  return (
    <p
      className={`rounded-card border px-3 py-2 text-sm ${toneClassNames[tone]}`}
      role={tone === "danger" ? "alert" : "status"}
    >
      {children}
    </p>
  );
}
