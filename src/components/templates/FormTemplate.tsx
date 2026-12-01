import type { ReactNode } from "react";
import { LogoAtom } from "@/components/atoms/LogoAtom";

type FormTemplateProps = {
  children: ReactNode;
};

export function FormTemplate({ children }: FormTemplateProps) {
  return (
    <div className="flex min-h-screen flex-1 flex-col bg-surface">
      <header className="bg-navy px-4 py-3 md:px-8">
        <LogoAtom tone="light" />
      </header>
      <main className="mx-auto w-full max-w-2xl px-4 py-8">
        {children}
      </main>
    </div>
  );
}
