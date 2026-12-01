import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ButtonLinkAtom } from "@/components/atoms/ButtonLinkAtom";
import { LoadingAtom } from "@/components/atoms/LoadingAtom";
import { PageHeaderMolecule } from "@/components/molecules/PageHeaderMolecule";
import {
  type AdminScheduleAction,
  AdminScheduleProcessOrganism,
  type AdminScheduleProcessState,
} from "@/components/organisms/AdminScheduleProcessOrganism";
import {
  LessonFormOrganism,
  type LessonFormState,
  type LessonFormValues,
} from "@/components/organisms/LessonFormOrganism";
import { FormTemplate } from "@/components/templates/FormTemplate";
import { createClient } from "@/lib/supabase/server";
import {
  formatActionError,
  formatCancellationReason,
  formatDateInputWIB,
  formatDateWIB,
  formatDayWIB,
  formatHours,
  formatScheduleStatus,
  formatTimeInputWIB,
  formatTimeWIB,
  isScheduleMissed,
} from "@/lib/utils";
import type { Database } from "@/types/database";

export async function generateMetadata({
  searchParams,
}: PageProps<"/admin/schedules/form">): Promise<Metadata> {
  const { id } = await searchParams;
  return {
    title: id ? "Proses Les" : "Buat Les",
  };
}

// Tanggal + jam (WIB) + durasi → rentang waktu les.
function readLessonTimes(date: string, startTime: string, duration: string) {
  const startsAt = new Date(`${date}T${startTime}:00+07:00`);
  const endsAt = new Date(startsAt.getTime() + Number(duration) * 60 * 60 * 1000);
  return {
    ends_at: endsAt.toISOString(),
    starts_at: startsAt.toISOString(),
  };
}

export default function AdminScheduleFormPage({ searchParams }: PageProps<"/admin/schedules/form">) {
  return (
    <FormTemplate>
      <Suspense fallback={<LoadingAtom />}>
        <AdminScheduleForm searchParams={searchParams} />
      </Suspense>
    </FormTemplate>
  );
}

// Judul ikut di sini karena bergantung pada ?id.
async function AdminScheduleForm({ searchParams }: Pick<PageProps<"/admin/schedules/form">, "searchParams">) {
  const { id } = await searchParams;
  const supabase = await createClient();
  const { data: tutors } = await supabase
    .from("users")
    .select("id, name")
    .eq("role", "tutor")
    .eq("is_active", true)
    .order("name");

  const header = (
    <PageHeaderMolecule
      actions={(
        <ButtonLinkAtom
          href="/admin/schedules"
          variant="secondary"
        >
          Kembali
        </ButtonLinkAtom>
      )}
      title={typeof id === "string" ? "Proses Les" : "Buat Les"}
    />
  );

  if (typeof id !== "string") {
    return (
      <>
        {header}
        <AdminScheduleCreateForm tutors={tutors ?? []} />
      </>
    );
  }

  return (
    <>
      {header}
      <AdminScheduleProcessForm
        scheduleId={id}
        tutors={tutors ?? []}
      />
    </>
  );
}

async function AdminScheduleCreateForm({
  tutors,
}: {
  tutors: {
    id: string;
    name: string;
  }[];
}) {
  const supabase = await createClient();
  const { data: courses } = await supabase
    .from("courses")
    .select("id, name")
    .eq("is_active", true)
    .order("name");

  async function createSchedule(_state: LessonFormState, formData: FormData): Promise<LessonFormState> {
    "use server";
    const read = (key: string) => String(formData.get(key) ?? "");
    const values: LessonFormValues = {
      courseId: read("courseId"),
      date: read("date"),
      duration: read("duration"),
      note: read("note"),
      startTime: read("startTime"),
      tutorId: read("tutorId"),
    };
    const supabase = await createClient();
    const { error } = await supabase.rpc("create_schedule", {
      course_id: values.courseId,
      note: values.note || undefined,
      tutor_id: values.tutorId || undefined,
      ...readLessonTimes(values.date, values.startTime, values.duration),
    });
    if (error) {
      return {
        error: formatActionError(error),
        values,
      };
    }
    redirect("/admin/schedules?tab=upcoming");
  }

  return (
    <LessonFormOrganism
      cancelHref="/admin/schedules"
      courses={courses ?? []}
      initialValues={{
        courseId: "",
        date: "",
        duration: "",
        note: "",
        startTime: "",
        tutorId: "",
      }}
      isEdit={false}
      minDate={formatDateInputWIB(new Date())}
      onSubmit={createSchedule}
      tutors={tutors}
    />
  );
}

async function AdminScheduleProcessForm({
  scheduleId,
  tutors,
}: {
  scheduleId: string;
  tutors: {
    id: string;
    name: string;
  }[];
}) {
  const supabase = await createClient();
  const {
    data: schedule,
    error,
  } = await supabase
    .from("schedules")
    .select("cancellation_reason, duration_hours, ends_at, starts_at, status, status_history, tutor_id, course:courses!schedules_course_id_fkey(name)")
    .eq("id", scheduleId)
    .maybeSingle();
  // id bukan uuid juga menghasilkan error, jadi keduanya dianggap tidak ditemukan.
  if (error || !schedule) {
    notFound();
  }

  const { data: users } = await supabase
    .from("users")
    .select("id, name");
  const userNames = new Map((users ?? []).map((user) => [user.id, user.name]));

  // Aksi yang tersedia mengikuti aturan database untuk keadaan les ini.
  const now = new Date();
  let actions: AdminScheduleAction[] = [];
  if (schedule.status === "scheduled" && now < new Date(schedule.starts_at)) {
    actions = ["reschedule", "cancel"];
  } else if (schedule.status === "scheduled" && isScheduleMissed(now, schedule.starts_at)) {
    actions = ["complete", "cancel"];
  } else if (schedule.status !== "cancelled") {
    actions = ["change_tutor", "cancel"];
  }

  const history = (Array.isArray(schedule.status_history) ? schedule.status_history : []) as {
    note: string | null;
    status: Database["public"]["Enums"]["enum_schedule_status"];
    updated_at: string;
    updated_by_id: string | null;
  }[];

  async function processSchedule(_state: AdminScheduleProcessState, formData: FormData): Promise<AdminScheduleProcessState> {
    "use server";
    const read = (key: string) => String(formData.get(key) ?? "");
    const values = {
      date: read("date"),
      duration: read("duration"),
      note: read("note"),
      reason: read("reason"),
      startTime: read("startTime"),
      tutorId: read("tutorId"),
    };
    const supabase = await createClient();
    let result;
    switch (read("action") as AdminScheduleAction) {
      case "reschedule":
        result = await supabase.rpc("update_schedule", {
          note: values.note || undefined,
          schedule_id: scheduleId,
          tutor_id: values.tutorId || undefined,
          ...readLessonTimes(values.date, values.startTime, values.duration),
        });
        break;
      case "change_tutor":
        // Les sudah dimulai: waktu tetap, hanya tutor yang diganti.
        result = await supabase.rpc("update_schedule", {
          ends_at: schedule!.ends_at,
          note: values.note,
          schedule_id: scheduleId,
          starts_at: schedule!.starts_at,
          tutor_id: values.tutorId,
        });
        break;
      case "complete":
        result = await supabase.rpc("complete_missed_schedule", {
          note: values.note,
          schedule_id: scheduleId,
        });
        break;
      case "cancel":
        result = await supabase.rpc("cancel_schedule", {
          note: values.note || undefined,
          reason: values.reason as Database["public"]["Enums"]["enum_cancellation_reason"],
          schedule_id: scheduleId,
        });
        break;
      default:
        return {
          error: "Pilih aksi terlebih dahulu.",
          values,
        };
    }
    if (result.error) {
      return {
        error: formatActionError(result.error),
        values,
      };
    }
    redirect(`/admin/schedules?tab=${read("action") === "reschedule" ? "upcoming" : "history"}`);
  }

  const reasonNote = schedule.cancellation_reason ? formatCancellationReason(schedule.cancellation_reason) : null;

  return (
    <AdminScheduleProcessOrganism
      actions={actions}
      cancelHref="/admin/schedules"
      history={history.toReversed().map((entry) => ({
        actorName: entry.updated_by_id ? userNames.get(entry.updated_by_id) ?? "-" : "Sistem",
        at: formatDateWIB(entry.updated_at),
        label: formatScheduleStatus(entry.status),
        note: entry.note,
      }))}
      initialValues={{
        date: formatDateInputWIB(new Date(schedule.starts_at)),
        duration: schedule.duration_hours === null ? "" : String(schedule.duration_hours),
        note: "",
        reason: "",
        startTime: formatTimeInputWIB(schedule.starts_at),
        tutorId: schedule.tutor_id,
      }}
      lesson={{
        courseName: schedule.course.name,
        dayLabel: formatDayWIB(schedule.starts_at),
        detail: reasonNote ? `Alasan batal: ${reasonNote}` : null,
        statusLabel: isScheduleMissed(now, schedule.starts_at) && schedule.status === "scheduled"
          ? "Terlewat"
          : formatScheduleStatus(schedule.status),
        timeLabel: `${formatTimeWIB(schedule.starts_at)}–${formatTimeWIB(schedule.ends_at)} (${formatHours(schedule.duration_hours ?? 0)})`,
        tutorName: userNames.get(schedule.tutor_id) ?? "-",
      }}
      minDate={formatDateInputWIB(now)}
      onSubmit={processSchedule}
      tutors={tutors}
    />
  );
}
