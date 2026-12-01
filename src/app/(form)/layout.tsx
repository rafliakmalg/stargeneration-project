import type { ReactNode } from "react";
import { FormTemplate } from "@/components/templates/FormTemplate";

export default function FormLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return <FormTemplate>{children}</FormTemplate>;
}
