import Link from "next/link";
import type { ReactNode } from "react";

type ButtonLinkAtomProps = {
  children: ReactNode;
  href: string;
  variant?: "link" | "primary" | "secondary";
};

const variantClassNames = {
  link: "text-navy underline-offset-4 hover:underline",
  primary: "h-10 px-4 bg-navy text-white hover:bg-navy-dark",
  secondary: "h-10 px-4 border border-cloud bg-white text-navy hover:bg-surface",
};

// Link yang tampil seperti tombol, untuk pindah halaman (bukan aksi).
export function ButtonLinkAtom({
  children,
  href,
  variant = "primary",
}: ButtonLinkAtomProps) {
  return (
    <Link
      className={`inline-flex items-center justify-center gap-2 rounded-card text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${variantClassNames[variant]}`}
      href={href}
    >
      {children}
    </Link>
  );
}
