import type { Metadata } from "next";
import { CardAtom } from "@/components/atoms/CardAtom";
import { PageHeaderMolecule } from "@/components/molecules/PageHeaderMolecule";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function StudentDashboardPage() {
  return (
    <>
      <PageHeaderMolecule title="Dashboard" />
      <CardAtom>
        <p className="text-sm text-cloud-dark">Isi dashboard menyusul.</p>
      </CardAtom>
    </>
  );
}
