"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ButtonAtom } from "@/components/atoms/ButtonAtom";
import { LogoAtom } from "@/components/atoms/LogoAtom";
import type { NavigationItem } from "@/lib/navigation";

type SidebarOrganismProps = {
  items: NavigationItem[];
  onSignOut: () => Promise<void>;
  roleLabel: string;
  userName: string;
};

export function SidebarOrganism({
  items,
  onSignOut,
  roleLabel,
  userName,
}: SidebarOrganismProps) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col gap-6 p-4">
      <div className="px-2 pt-2">
        <LogoAtom tone="light" />
      </div>
      <nav className="flex flex-1 flex-row gap-1 overflow-x-auto md:flex-col">
        {items.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              aria-current={isActive ? "page" : undefined}
              className={`whitespace-nowrap rounded-card border-l-4 px-3 py-2 text-sm font-medium transition-colors ${isActive ? "border-gold bg-white/10 text-white" : "border-transparent text-white/75 hover:bg-white/5 hover:text-white"}`}
              href={item.href}
              key={item.href}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="flex items-center justify-between gap-2 border-t border-white/15 pt-4">
        <div className="min-w-0 px-2">
          <p className="truncate text-sm font-semibold">{userName}</p>
          <p className="text-xs text-gold">{roleLabel}</p>
        </div>
        <form action={onSignOut}>
          <ButtonAtom
            type="submit"
            variant="ghost"
          >
            Keluar
          </ButtonAtom>
        </form>
      </div>
    </div>
  );
}
