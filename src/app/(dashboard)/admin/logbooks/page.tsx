import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingAtom } from "@/components/atoms/LoadingAtom";
import { PageHeaderMolecule } from "@/components/molecules/PageHeaderMolecule";
import { TabsMolecule } from "@/components/molecules/TabsMolecule";
import { type LogbookRow, LogbookTableOrganism } from "@/components/organisms/LogbookTableOrganism";
import { createClient } from "@/lib/supabase/server";
import { formatMonth } from "@/lib/utils";
import type { Database } from "@/types/database";

export const metadata: Metadata = {
  title: "Logbook",
};

const tabStatuses: {
  emptyMessage: string;
  label: string;
  status: Database["public"]["Enums"]["enum_logbook_status"];
}[] = [
  {
    emptyMessage: "Tidak ada logbook yang menunggu review.",
    label: "Menunggu review",
    status: "submitted",
  },
  {
    emptyMessage: "Tidak ada logbook Draft.",
    label: "Draft",
    status: "draft",
  },
  {
    emptyMessage: "Tidak ada logbook yang sedang direvisi tutor.",
    label: "Perlu revisi",
    status: "revision",
  },
  {
    emptyMessage: "Belum ada logbook yang di-approve.",
    label: "Approved",
    status: "approved",
  },
];

export default function AdminLogbooksPage({ searchParams }: PageProps<"/admin/logbooks">) {
  return (
    <>
      <PageHeaderMolecule
        description="Logbook bulanan dari tutor. Approve membuat tagihan bayaran tutor; logbook approved tidak bisa diubah."
        title="Logbook"
      />
      <Suspense fallback={<LoadingAtom />}>
        <AdminLogbooksContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function AdminLogbooksContent({ searchParams }: Pick<PageProps<"/admin/logbooks">, "searchParams">) {
  const { status } = await searchParams;
  const activeTab = tabStatuses.find((tab) => tab.status === status) ?? tabStatuses[0];

  const supabase = await createClient();
  const {
    data,
    error,
  } = await supabase
    .from("logbooks")
    .select("id, month, status, course:courses!logbooks_course_id_fkey(name), logbook_items(activities, observation, recommendation, topic)")
    .eq("status", activeTab.status)
    .order("month", {
      ascending: activeTab.status === "submitted",
    });
  if (error) {
    throw new Error(error.message);
  }

  const logbooks = data.map((logbook): LogbookRow => ({
    courseName: logbook.course.name,
    filledCount: logbook.logbook_items.filter((item) => item.activities && item.observation && item.recommendation && item.topic).length,
    href: `/admin/logbooks/form?id=${logbook.id}`,
    id: logbook.id,
    itemCount: logbook.logbook_items.length,
    monthLabel: formatMonth(logbook.month),
    status: logbook.status,
  }));

  const tabs = tabStatuses.map((tab) => ({
    href: `/admin/logbooks?status=${tab.status}`,
    isActive: tab.status === activeTab.status,
    label: tab.label,
  }));

  return (
    <>
      <TabsMolecule items={tabs} />
      <LogbookTableOrganism
        actionLabel={activeTab.status === "submitted" ? "Review" : "Lihat"}
        emptyMessage={activeTab.emptyMessage}
        logbooks={logbooks}
      />
    </>
  );
}
