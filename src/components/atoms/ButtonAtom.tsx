import type { ReactNode } from "react";

type ButtonAtomProps = {
  children: ReactNode;
  disabled?: boolean;
  fullWidth?: boolean;
  onClick?: () => void;
  type?: "button" | "reset" | "submit";
  variant?: "danger" | "ghost" | "primary" | "secondary";
};

const variantClassNames = {
  danger: "bg-danger text-white hover:opacity-90",
  ghost: "bg-transparent text-current hover:bg-white/10",
  primary: "bg-navy text-white hover:bg-navy-dark",
  secondary: "border border-cloud bg-white text-navy hover:bg-surface",
};

export function ButtonAtom({
  children,
  disabled = false,
  fullWidth = false,
  onClick,
  type = "button",
  variant = "primary",
}: ButtonAtomProps) {
  return (
    <button
      className={`inline-flex h-10 items-center justify-center gap-2 rounded-card px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:cursor-not-allowed disabled:opacity-60 ${variantClassNames[variant]} ${fullWidth ? "w-full" : ""}`}
      disabled={disabled}
      onClick={onClick}
      type={type}
    >
      {children}
    </button>
  );
}
