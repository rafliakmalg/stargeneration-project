import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

// Placeholder. No ?id = create ("Buat"), ?id=... = edit ("Ubah").
export async function generateMetadata({
  searchParams,
}: PageProps<"/admin/classes/form">): Promise<Metadata> {
  const { id } = await searchParams;
  return { title: id ? "Ubah Kelas" : "Buat Kelas" };
}

async function FormHeader({ searchParams }: Pick<PageProps<"/admin/classes/form">, "searchParams">) {
  const { id } = await searchParams;
  return (
    <header className="mb-6 flex items-center justify-between">
      <h1 className="text-2xl font-semibold">{id ? "Ubah Kelas" : "Buat Kelas"}</h1>
      <Link
        className="text-sm text-gray-600 hover:underline"
        href="/admin/classes"
      >
        Kembali
      </Link>
    </header>
  );
}

export default function AdminClassFormPage({ searchParams }: PageProps<"/admin/classes/form">) {
  return (
    <Suspense>
      <FormHeader searchParams={searchParams} />
    </Suspense>
  );
}
