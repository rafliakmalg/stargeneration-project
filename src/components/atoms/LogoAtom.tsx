type LogoAtomProps = {
  tone?: "dark" | "light";
};

export function LogoAtom({ tone = "dark" }: LogoAtomProps) {
  return (
    <span className={`inline-flex items-center gap-2 text-lg font-bold tracking-tight ${tone === "light" ? "text-white" : "text-navy"}`}>
      <svg
        aria-hidden="true"
        className="size-6 fill-gold"
        viewBox="0 0 24 24"
      >
        <path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7.1L12 17.3 5.8 21l1.6-7.1L2 9.2l7.1-.6z" />
      </svg>
      Star Generation
    </span>
  );
}
