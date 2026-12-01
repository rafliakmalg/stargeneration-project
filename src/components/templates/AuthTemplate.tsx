import type { ReactNode } from "react";
import { LogoAtom } from "@/components/atoms/LogoAtom";

type AuthTemplateProps = {
  children: ReactNode;
};

export function AuthTemplate({ children }: AuthTemplateProps) {
  return (
    <div className="flex min-h-screen flex-1 flex-col items-center justify-center bg-navy px-4 py-12">
      <div className="mb-8">
        <LogoAtom tone="light" />
      </div>
      <main className="w-full max-w-sm rounded-card bg-white p-8 shadow-xl">
        {children}
      </main>
    </div>
  );
}
