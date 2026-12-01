import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingAtom } from "@/components/atoms/LoadingAtom";
import { PageHeaderMolecule } from "@/components/molecules/PageHeaderMolecule";
import { type AdminLogEntry, AdminLogOrganism } from "@/components/organisms/AdminLogOrganism";
import { createClient } from "@/lib/supabase/server";
import { formatDateWIB, formatLogChanges, formatLogRef } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Log Perubahan",
};

const refs = [
  "courses",
  "documents",
  "logbook_item_notes",
  "logbook_items",
  "logbooks",
  "schedules",
  "student_courses",
  "student_payments",
  "student_schedules",
  "tutor_earnings",
  "tutor_payments",
  "users",
];

export default function AdminLogsPage({ searchParams }: PageProps<"/admin/logs">) {
  return (
    <>
      <PageHeaderMolecule
        description="Setiap perubahan data tercatat otomatis oleh database: siapa, kapan, sebelum → sesudah, dan alasannya. 100 perubahan terbaru."
        title="Log Perubahan"
      />
      <Suspense fallback={<LoadingAtom />}>
        <AdminLogsContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function AdminLogsContent({ searchParams }: Pick<PageProps<"/admin/logs">, "searchParams">) {
  const params = await searchParams;
  const read = (key: string) => (typeof params[key] === "string" ? params[key] : "");
  const filters = {
    actor: read("actor"),
    ref: read("ref"),
    refId: read("ref_id").trim(),
  };

  const supabase = await createClient();
  // RLS: hanya admin yang bisa membaca logs.
  let query = supabase
    .from("logs")
    .select("id, action, after, before, created_at, created_by_id, note, ref, ref_id")
    .order("created_at", {
      ascending: false,
    })
    .limit(100);
  if (filters.ref) {
    query = query.eq("ref", filters.ref);
  }
  if (filters.refId) {
    query = query.eq("ref_id", filters.refId);
  }
  if (filters.actor === "system") {
    query = query.is("created_by_id", null);
  } else if (filters.actor) {
    query = query.eq("created_by_id", filters.actor);
  }

  const [logsResult, usersResult] = await Promise.all([
    query,
    supabase
      .from("users")
      .select("id, name")
      .order("name"),
  ]);
  const userNames = new Map((usersResult.data ?? []).map((user) => [user.id, user.name]));

  // Id yang bukan uuid membuat query error; tampilkan sebagai hasil kosong.
  const entries = (logsResult.data ?? []).map((log): AdminLogEntry => ({
    action: log.action,
    actorName: log.created_by_id ? userNames.get(log.created_by_id) ?? "-" : "Sistem",
    atLabel: formatDateWIB(log.created_at),
    // Untuk data baru/terhapus cukup labelnya; rincian kolom hanya untuk perubahan.
    changes: log.action === "update" ? formatLogChanges(log.before, log.after) : [],
    id: log.id,
    note: log.note,
    refId: log.ref_id,
    refLabel: formatLogRef(log.ref),
  }));

  return (
    <AdminLogOrganism
      actors={usersResult.data ?? []}
      entries={entries}
      filters={filters}
      refs={refs.map((ref) => ({
        label: formatLogRef(ref),
        value: ref,
      }))}
    />
  );
}
