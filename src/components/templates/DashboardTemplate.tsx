import type { ReactNode } from "react";

type DashboardTemplateProps = {
  children: ReactNode;
  sidebar: ReactNode;
};

export function DashboardTemplate({
  children,
  sidebar,
}: DashboardTemplateProps) {
  return (
    <div className="flex min-h-screen flex-1 flex-col bg-surface md:flex-row">
      <aside className="shrink-0 bg-navy text-white md:sticky md:top-0 md:h-screen md:w-64">
        {sidebar}
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8">
        {children}
      </main>
    </div>
  );
}
