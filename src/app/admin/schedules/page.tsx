import type { Metadata } from "next";
import { Suspense } from "react";
import { ButtonLinkAtom } from "@/components/atoms/ButtonLinkAtom";
import { LoadingAtom } from "@/components/atoms/LoadingAtom";
import { PageHeaderMolecule } from "@/components/molecules/PageHeaderMolecule";
import { TabsMolecule } from "@/components/molecules/TabsMolecule";
import { LessonListOrganism } from "@/components/organisms/LessonListOrganism";
import { createClient } from "@/lib/supabase/server";
import { formatLessonItem } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Jadwal",
};

const tabs = [
  {
    emptyMessage: "Tidak ada les Terlewat.",
    key: "missed",
    label: "Perlu tindakan",
  },
  {
    emptyMessage: "Belum ada les terjadwal.",
    key: "upcoming",
    label: "Mendatang",
  },
  {
    emptyMessage: "Belum ada les yang selesai atau dibatalkan.",
    key: "history",
    label: "Riwayat",
  },
];

export default function AdminSchedulesPage({ searchParams }: PageProps<"/admin/schedules">) {
  return (
    <>
      <PageHeaderMolecule
        actions={<ButtonLinkAtom href="/admin/schedules/form">Buat les</ButtonLinkAtom>}
        description="Semua les di semua kelas (WIB). Les Terlewat = tidak dimulai sampai 30 menit setelah jam mulai."
        title="Jadwal"
      />
      <Suspense fallback={<LoadingAtom />}>
        <AdminSchedulesContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function AdminSchedulesContent({ searchParams }: Pick<PageProps<"/admin/schedules">, "searchParams">) {
  const { tab } = await searchParams;
  const activeTab = tabs.find((item) => item.key === tab) ?? tabs[1];

  const supabase = await createClient();
  const now = new Date();
  // "Terlewat" tidak disimpan: masih terjadwal padahal jendela Mulai (30 menit) sudah lewat.
  const missedBefore = new Date(now.getTime() - 30 * 60 * 1000).toISOString();
  let query = supabase
    .from("schedules")
    .select("id, cancellation_reason, course_id, duration_hours, ends_at, starts_at, status, status_history, tutor_id");
  if (activeTab.key === "missed") {
    query = query.eq("status", "scheduled").lt("starts_at", missedBefore).order("starts_at");
  } else if (activeTab.key === "upcoming") {
    query = query.in("status", ["scheduled", "ongoing"]).gte("starts_at", missedBefore).order("starts_at");
  } else {
    query = query.in("status", ["completed", "cancelled"]).order("starts_at", {
      ascending: false,
    });
  }

  const [schedulesResult, coursesResult, tutorsResult] = await Promise.all([
    query.limit(100),
    supabase
      .from("courses")
      .select("id, name"),
    supabase
      .from("users")
      .select("id, name")
      .eq("role", "tutor"),
  ]);
  if (schedulesResult.error) {
    throw new Error(schedulesResult.error.message);
  }

  const courseNames = new Map((coursesResult.data ?? []).map((course) => [course.id, course.name]));
  const tutorNames = new Map((tutorsResult.data ?? []).map((tutor) => [tutor.id, tutor.name]));
  const lessons = schedulesResult.data.map((schedule) => {
    const item = formatLessonItem({
      canManage: false,
      courseName: courseNames.get(schedule.course_id) ?? "-",
      now,
      participantNames: [],
      schedule,
      userId: "",
    });
    const tutorLabel = `Tutor: ${tutorNames.get(schedule.tutor_id) ?? "-"}`;
    item.detail = item.detail ? `${tutorLabel} · ${item.detail}` : tutorLabel;
    return item;
  });

  const tabItems = tabs.map((item) => ({
    href: `/admin/schedules?tab=${item.key}`,
    isActive: item.key === activeTab.key,
    label: item.label,
  }));

  return (
    <>
      <TabsMolecule items={tabItems} />
      <LessonListOrganism
        emptyMessage={activeTab.emptyMessage}
        lessons={lessons}
        processPath="/admin/schedules/form"
      />
    </>
  );
}
