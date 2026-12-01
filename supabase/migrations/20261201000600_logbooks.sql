-- Modul: logbooks

set check_function_bodies = off;

create type public.enum_logbook_status as enum ('draft', 'submitted', 'revision', 'approved');

-- ---------------------------------------------------------------------------
-- Tabel
-- ---------------------------------------------------------------------------

create table public.logbooks (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  approved_at timestamptz,
  approved_by_id uuid references public.users (id),
  course_id uuid not null references public.courses (id),
  created_by_id uuid references public.users (id),
  updated_by_id uuid references public.users (id),
  month date not null check (extract(day from month) = 1),
  status public.enum_logbook_status not null default 'draft',
  status_history jsonb not null default '[]'::jsonb,
  constraint logbooks_course_month_key unique (course_id, month),
  constraint logbooks_approved_check check (
    (status = 'approved') = (approved_at is not null and approved_by_id is not null)
  )
);

create table public.logbook_items (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by_id uuid references public.users (id),
  logbook_id uuid not null references public.logbooks (id),
  schedule_id uuid not null unique references public.schedules (id),
  updated_by_id uuid references public.users (id),
  activities text,
  observation text,
  recommendation text,
  topic text
);

create index logbook_items_logbook_id_idx on public.logbook_items (logbook_id);

create table public.logbook_item_notes (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by_id uuid references public.users (id),
  logbook_item_id uuid not null references public.logbook_items (id) on delete cascade,
  student_id uuid not null references public.users (id),
  updated_by_id uuid references public.users (id),
  note text not null check (btrim(note) <> ''),
  constraint logbook_item_notes_item_student_key unique (logbook_item_id, student_id)
);

-- Dipakai policy siswa membaca catatan miliknya
create index logbook_item_notes_student_id_idx on public.logbook_item_notes (student_id);

-- ---------------------------------------------------------------------------
-- Helper
-- ---------------------------------------------------------------------------

-- security definer agar policy logbook tidak saling memanggil tanpa henti

-- Entri diisi oleh tutor yang mengajar les itu, bukan tutor kelas
create function private.can_update_logbook_items(logbook_item_id uuid)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1
    from public.logbook_items
    join public.schedules on schedules.id = logbook_items.schedule_id
    join public.logbooks on logbooks.id = logbook_items.logbook_id
    where logbook_items.id = can_update_logbook_items.logbook_item_id
      and schedules.tutor_id = auth.uid()
      and logbooks.status in ('draft', 'revision')
  );
$$;

-- Siswa hanya melihat les sejak pembayaran pertamanya di kelas itu
create function private.is_logbook_item_for_student(
  logbook_id uuid,
  schedule_id uuid
)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1
    from public.logbooks
    join public.schedules on schedules.id = is_logbook_item_for_student.schedule_id
    join public.student_courses
      on student_courses.course_id = logbooks.course_id
      and student_courses.student_id = auth.uid()
      and student_courses.status = 'active'
    where logbooks.id = is_logbook_item_for_student.logbook_id
      and logbooks.status = 'approved'
      and schedules.starts_at >= (
        select min(student_payments.paid_at)
        from public.student_payments
        where student_payments.student_course_id = student_courses.id
          and student_payments.status = 'paid'
      )
  );
$$;

create function private.is_logbook_item_participant(
  logbook_item_id uuid,
  student_id uuid
)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1
    from public.logbook_items
    join public.student_schedules on student_schedules.schedule_id = logbook_items.schedule_id
    where logbook_items.id = is_logbook_item_participant.logbook_item_id
      and student_schedules.student_id = is_logbook_item_participant.student_id
  );
$$;

create function private.is_logbook_item_tutor(logbook_item_id uuid)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1
    from public.logbook_items
    where logbook_items.id = is_logbook_item_tutor.logbook_item_id
      and (
        private.is_schedule_tutor(logbook_items.schedule_id)
        or private.is_logbook_tutor(logbook_items.logbook_id)
      )
  );
$$;

create function private.is_logbook_month_locked(
  at_time timestamptz,
  course_id uuid
)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1
    from public.logbooks
    where logbooks.course_id = is_logbook_month_locked.course_id
      and logbooks.month = date_trunc('month', private.get_datetime_wib(is_logbook_month_locked.at_time))::date
      and logbooks.status in ('submitted', 'approved')
  );
$$;

create function private.is_logbook_tutor(logbook_id uuid)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1
    from public.logbooks
    join public.courses on courses.id = logbooks.course_id
    where logbooks.id = is_logbook_tutor.logbook_id
      and courses.tutor_id = auth.uid()
  )
  or exists (
    select 1
    from public.logbook_items
    join public.schedules on schedules.id = logbook_items.schedule_id
    where logbook_items.logbook_id = is_logbook_tutor.logbook_id
      and schedules.tutor_id = auth.uid()
  );
$$;

grant execute on function
  private.can_update_logbook_items(uuid),
  private.is_logbook_item_for_student(uuid, uuid),
  private.is_logbook_item_participant(uuid, uuid),
  private.is_logbook_item_tutor(uuid),
  private.is_logbook_tutor(uuid)
to authenticated;

-- ---------------------------------------------------------------------------
-- Akses
-- ---------------------------------------------------------------------------

alter table public.logbooks enable row level security;
revoke all on public.logbooks from anon;
revoke insert, update, delete, truncate on public.logbooks from authenticated;

create trigger update_timestamps
before insert or update on public.logbooks
for each row execute function private.update_timestamps();

create trigger create_log
after insert or update or delete on public.logbooks
for each row execute function private.create_log();

alter table public.logbook_items enable row level security;
revoke all on public.logbook_items from anon;
revoke insert, update, delete, truncate on public.logbook_items from authenticated;

create trigger update_timestamps
before insert or update on public.logbook_items
for each row execute function private.update_timestamps();

create trigger create_log
after insert or update or delete on public.logbook_items
for each row execute function private.create_log();

alter table public.logbook_item_notes enable row level security;
revoke all on public.logbook_item_notes from anon;
revoke insert, update, delete, truncate on public.logbook_item_notes from authenticated;

create trigger update_timestamps
before insert or update on public.logbook_item_notes
for each row execute function private.update_timestamps();

create trigger create_log
after insert or update or delete on public.logbook_item_notes
for each row execute function private.create_log();

-- Tutor hanya boleh mengisi 4 kolom ini
grant update (activities, observation, recommendation, topic) on public.logbook_items to authenticated;
grant insert, delete on public.logbook_item_notes to authenticated;
grant update (note) on public.logbook_item_notes to authenticated;

-- Siswa hanya melihat logbook yang sudah approved
create policy get_logbooks on public.logbooks
for select to authenticated
using (
  private.has_role(array['admin'])
  or private.is_logbook_tutor(id)
  or (
    status = 'approved'
    and private.is_paid_student(course_id)
  )
);

create policy get_logbook_items on public.logbook_items
for select to authenticated
using (
  private.has_role(array['admin'])
  or private.is_schedule_tutor(schedule_id)
  or private.is_logbook_tutor(logbook_id)
  or private.is_logbook_item_for_student(logbook_id, schedule_id)
);

create policy update_logbook_items on public.logbook_items
for update to authenticated
using (private.can_update_logbook_items(id))
with check (private.can_update_logbook_items(id));

-- Catatan pribadi hanya untuk siswa yang bersangkutan, tutor, dan admin
create policy get_logbook_item_notes on public.logbook_item_notes
for select to authenticated
using (
  private.has_role(array['admin'])
  or private.is_logbook_item_tutor(logbook_item_id)
  or (
    student_id = auth.uid()
    and exists (
      select 1
      from public.logbook_items
      where logbook_items.id = logbook_item_notes.logbook_item_id
    )
  )
);

create policy create_logbook_item_notes on public.logbook_item_notes
for insert to authenticated
with check (
  private.can_update_logbook_items(logbook_item_id)
  and private.is_logbook_item_participant(logbook_item_id, student_id)
);

create policy update_logbook_item_notes on public.logbook_item_notes
for update to authenticated
using (private.can_update_logbook_items(logbook_item_id))
with check (private.can_update_logbook_items(logbook_item_id));

create policy delete_logbook_item_notes on public.logbook_item_notes
for delete to authenticated
using (private.can_update_logbook_items(logbook_item_id));

-- ---------------------------------------------------------------------------
-- Aksi
-- ---------------------------------------------------------------------------

-- Logbook menjadi final dan tagihan bayaran tutor dibuat
create function public.approve_logbook(
  logbook_id uuid,
  note text default null
)
returns public.logbooks
language plpgsql
security definer
set search_path = ''
as $$
declare
  _logbook public.logbooks;
  _course_name text;
  _tutor_ids uuid[];
begin
  perform private.validate_role(array['admin']);

  select *
  into _logbook
  from public.logbooks
  where logbooks.id = approve_logbook.logbook_id
  for update;

  if not found then
    raise exception 'Logbook tidak ditemukan.';
  end if;

  if _logbook.status <> 'submitted' then
    raise exception 'Hanya logbook yang menunggu review yang bisa di-approve.';
  end if;

  perform private.inject_log_note(approve_logbook.note);

  update public.logbooks
  set
    approved_at = now(),
    approved_by_id = auth.uid(),
    status = 'approved',
    status_history = logbooks.status_history || private.inject_status(approve_logbook.note, 'approved')
  where logbooks.id = _logbook.id
  returning * into _logbook;

  perform private.create_tutor_payments_from_logbook(_logbook.id);

  select courses.name
  into _course_name
  from public.courses
  where courses.id = _logbook.course_id;

  _tutor_ids := array(
    select distinct schedules.tutor_id
    from public.logbook_items
    join public.schedules on schedules.id = logbook_items.schedule_id
    where logbook_items.logbook_id = _logbook.id
  );

  perform private.create_notifications(
    _course_name || ', ' || to_char(_logbook.month, 'MM/YYYY') || '. Tagihan bayaran Anda sudah dibuat.',
    '/tutor/tutor-payments',
    'Logbook disetujui',
    user_ids => _tutor_ids
  );

  return _logbook;
end;
$$;

-- Admin tidak mengedit isi logbook; tutor yang memperbaiki lalu submit ulang
create function public.request_logbook_revision(
  logbook_id uuid,
  note text
)
returns public.logbooks
language plpgsql
security definer
set search_path = ''
as $$
declare
  _logbook public.logbooks;
  _course_name text;
  _tutor_ids uuid[];
begin
  perform private.validate_role(array['admin']);

  if nullif(btrim(request_logbook_revision.note), '') is null then
    raise exception 'Catatan revisi wajib diisi.';
  end if;

  select *
  into _logbook
  from public.logbooks
  where logbooks.id = request_logbook_revision.logbook_id
  for update;

  if not found then
    raise exception 'Logbook tidak ditemukan.';
  end if;

  if _logbook.status <> 'submitted' then
    raise exception 'Hanya logbook yang menunggu review yang bisa dikembalikan.';
  end if;

  perform private.inject_log_note(request_logbook_revision.note);

  update public.logbooks
  set
    status = 'revision',
    status_history = logbooks.status_history || private.inject_status(request_logbook_revision.note, 'revision')
  where logbooks.id = _logbook.id
  returning * into _logbook;

  select courses.name
  into _course_name
  from public.courses
  where courses.id = _logbook.course_id;

  -- Tutor kelas dan tutor pengganti yang mengisi entri
  _tutor_ids := array(
    select courses.tutor_id
    from public.courses
    where courses.id = _logbook.course_id
    union
    select schedules.tutor_id
    from public.logbook_items
    join public.schedules on schedules.id = logbook_items.schedule_id
    where logbook_items.logbook_id = _logbook.id
  );

  perform private.create_notifications(
    _course_name || ', ' || to_char(_logbook.month, 'MM/YYYY') || ': ' || btrim(request_logbook_revision.note),
    '/tutor/logbooks',
    'Logbook perlu revisi',
    user_ids => _tutor_ids
  );

  return _logbook;
end;
$$;

-- Tutor menyerahkan logbook bulanan untuk direview (Draft / Perlu revisi → Menunggu review)
create function public.update_logbook_status(logbook_id uuid)
returns public.logbooks
language plpgsql
security definer
set search_path = ''
as $$
declare
  _logbook public.logbooks;
  _course_name text;
  _admin_ids uuid[];
begin
  perform private.validate_role(array['tutor']);

  select *
  into _logbook
  from public.logbooks
  where logbooks.id = update_logbook_status.logbook_id
  for update;

  if not found or not private.is_course_tutor(_logbook.course_id) then
    raise exception 'Logbook tidak ditemukan.';
  end if;

  if _logbook.status not in ('draft', 'revision') then
    raise exception 'Logbook berstatus % tidak bisa disubmit.', _logbook.status;
  end if;

  if private.get_datetime_wib()::date < (_logbook.month + interval '1 month')::date then
    raise exception 'Logbook baru bisa disubmit setelah bulannya berakhir.';
  end if;

  if exists (
    select 1
    from public.schedules
    where schedules.course_id = _logbook.course_id
      and date_trunc('month', private.get_datetime_wib(schedules.starts_at))::date = _logbook.month
      and schedules.status in ('scheduled', 'ongoing')
  ) then
    raise exception 'Masih ada les bulan ini yang belum selesai atau dibatalkan.';
  end if;

  if exists (
    select 1
    from public.logbook_items
    where logbook_items.logbook_id = _logbook.id
      and (
        nullif(btrim(logbook_items.activities), '') is null
        or nullif(btrim(logbook_items.observation), '') is null
        or nullif(btrim(logbook_items.recommendation), '') is null
        or nullif(btrim(logbook_items.topic), '') is null
      )
  ) then
    raise exception 'Semua entri wajib berisi topik, aktivitas, observasi, dan rekomendasi.';
  end if;

  update public.logbooks
  set
    status = 'submitted',
    status_history = logbooks.status_history || private.inject_status(null, 'submitted')
  where logbooks.id = _logbook.id
  returning * into _logbook;

  select courses.name
  into _course_name
  from public.courses
  where courses.id = _logbook.course_id;

  _admin_ids := array(select users.id from private.get_users_by_role(array['admin']) as users);

  perform private.create_notifications(
    _course_name || ', ' || to_char(_logbook.month, 'MM/YYYY') || '.',
    '/admin/logbooks',
    'Logbook menunggu review',
    user_ids => _admin_ids
  );

  return _logbook;
end;
$$;

grant execute on function
  public.approve_logbook(uuid, text),
  public.request_logbook_revision(uuid, text),
  public.update_logbook_status(uuid)
to authenticated;
