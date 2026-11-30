import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

// Placeholder. No ?id = create ("Buat"), ?id=... = edit ("Ubah").
export async function generateMetadata({
  searchParams,
}: PageProps<"/tutor/lessons/form">): Promise<Metadata> {
  const { id } = await searchParams;
  return { title: id ? "Ubah Les" : "Buat Les" };
}

async function FormHeader({ searchParams }: Pick<PageProps<"/tutor/lessons/form">, "searchParams">) {
  const { id } = await searchParams;
  return (
    <header className="mb-6 flex items-center justify-between">
      <h1 className="text-2xl font-semibold">{id ? "Ubah Les" : "Buat Les"}</h1>
      <Link
        className="text-sm text-gray-600 hover:underline"
        href="/tutor/lessons"
      >
        Kembali
      </Link>
    </header>
  );
}

export default function TutorLessonFormPage({ searchParams }: PageProps<"/tutor/lessons/form">) {
  return (
    <Suspense>
      <FormHeader searchParams={searchParams} />
    </Suspense>
  );
}
