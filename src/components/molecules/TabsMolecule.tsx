import Link from "next/link";

type TabsMoleculeProps = {
  items: {
    href: string;
    isActive: boolean;
    label: string;
  }[];
};

export function TabsMolecule({ items }: TabsMoleculeProps) {
  return (
    <nav className="mb-4 flex gap-1 border-b border-cloud">
      {items.map((item) => (
        <Link
          aria-current={item.isActive ? "page" : undefined}
          className={`-mb-px border-b-2 px-4 py-2 text-sm font-semibold transition-colors ${item.isActive ? "border-gold text-navy" : "border-transparent text-cloud-dark hover:text-navy"}`}
          href={item.href}
          key={item.href}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
