import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FormTemplate } from "@/components/templates/FormTemplate";

// Placeholder. No ?id = create ("Buat"), ?id=... = edit ("Ubah").
export async function generateMetadata({
  searchParams,
}: PageProps<"/admin/schedules/form">): Promise<Metadata> {
  const { id } = await searchParams;
  return { title: id ? "Ubah Les" : "Buat Les" };
}

async function FormHeader({ searchParams }: Pick<PageProps<"/admin/schedules/form">, "searchParams">) {
  const { id } = await searchParams;
  return (
    <header className="mb-6 flex items-center justify-between">
      <h1 className="text-2xl font-semibold">{id ? "Ubah Les" : "Buat Les"}</h1>
      <Link
        className="text-sm text-gray-600 hover:underline"
        href="/admin/schedules"
      >
        Kembali
      </Link>
    </header>
  );
}

export default function AdminLessonFormPage({ searchParams }: PageProps<"/admin/schedules/form">) {
  return (
    <FormTemplate>
      <Suspense>
        <FormHeader searchParams={searchParams} />
      </Suspense>
    </FormTemplate>
  );
}
