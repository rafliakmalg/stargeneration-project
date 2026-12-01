import type { ReactNode } from "react";

type FormTemplateProps = {
  children: ReactNode;
};

// Dipakai di dalam layout role (sudah ada sidebar), jadi cukup membatasi lebar form.
export function FormTemplate({ children }: FormTemplateProps) {
  return (
    <div className="mx-auto w-full max-w-2xl">
      {children}
    </div>
  );
}
