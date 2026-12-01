-- Modul: schedules (jadwal les)

set check_function_bodies = off;

create extension if not exists btree_gist with schema extensions;

create type public.enum_schedule_status as enum ('scheduled', 'ongoing', 'completed', 'cancelled');
create type public.enum_cancellation_reason as enum (
  'tutor_unavailable',
  'class_agreement',
  'force_majeure',
  'public_holiday',
  'no_participants',
  'other'
);

-- ---------------------------------------------------------------------------
-- Tabel
-- ---------------------------------------------------------------------------

create table public.schedules (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  ends_at timestamptz not null,
  finished_at timestamptz,
  started_at timestamptz,
  starts_at timestamptz not null,
  course_id uuid not null references public.courses (id),
  created_by_id uuid references public.users (id),
  tutor_id uuid not null references public.users (id),
  updated_by_id uuid references public.users (id),
  cancellation_reason public.enum_cancellation_reason,
  duration_hours numeric(6, 2) generated always as (
    round(extract(epoch from (ends_at - starts_at)) / 3600, 2)
  ) stored,
  tutor_hourly_rate numeric(14, 2) not null check (tutor_hourly_rate > 0),
  status public.enum_schedule_status not null default 'scheduled',
  status_history jsonb not null default '[]'::jsonb,
  constraint schedules_time_check check (ends_at > starts_at),
  constraint schedules_cancellation_check check (
    (status = 'cancelled') = (cancellation_reason is not null)
  ),
  -- Les yang dibatalkan tidak dihitung bentrok
  constraint schedules_tutor_no_overlap exclude using gist (
    tutor_id with =,
    tstzrange(starts_at, ends_at) with &&
  ) where (status <> 'cancelled')
);

create index schedules_course_id_starts_at_idx on public.schedules (course_id, starts_at);
create index schedules_status_starts_at_idx on public.schedules (status, starts_at);

create table public.student_schedules (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by_id uuid references public.users (id),
  schedule_id uuid not null references public.schedules (id),
  student_id uuid not null references public.users (id),
  student_payment_id uuid not null references public.student_payments (id),
  updated_by_id uuid references public.users (id),
  hourly_rate numeric(14, 2) not null,
  hours numeric(6, 2) not null check (hours > 0),
  constraint student_schedules_schedule_payment_key unique (schedule_id, student_payment_id)
);

create index student_schedules_student_id_idx on public.student_schedules (student_id);
create index student_schedules_student_payment_id_idx on public.student_schedules (student_payment_id);

-- ---------------------------------------------------------------------------
-- Helper
-- ---------------------------------------------------------------------------

-- Jam siswa dikembalikan dan item logbook dihapus
create function private.cancel_schedule(
  note text,
  reason public.enum_cancellation_reason,
  schedule_id uuid
)
returns public.schedules
language plpgsql
security definer
set search_path = ''
as $$
declare
  _schedule public.schedules;
  _course_name text;
  _student_ids uuid[];
  _body text;
begin
  select *
  into _schedule
  from public.schedules
  where schedules.id = cancel_schedule.schedule_id
  for update;

  select courses.name
  into _course_name
  from public.courses
  where courses.id = _schedule.course_id;

  if _schedule.status = 'completed' then
    select array_agg(distinct student_schedules.student_id)
    into _student_ids
    from public.student_schedules
    where student_schedules.schedule_id = _schedule.id;
  else
    select array_agg(distinct student_courses.student_id)
    into _student_ids
    from public.student_courses
    join public.student_payments
      on student_payments.student_course_id = student_courses.id
      and student_payments.status = 'paid'
    where student_courses.course_id = _schedule.course_id
      and student_courses.status = 'active';
  end if;

  perform private.inject_log_note(cancel_schedule.note);

  delete from public.logbook_items
  where logbook_items.schedule_id = _schedule.id;

  delete from public.student_schedules
  where student_schedules.schedule_id = _schedule.id;

  update public.schedules
  set
    cancellation_reason = cancel_schedule.reason,
    status = 'cancelled',
    status_history = schedules.status_history || private.inject_status(cancel_schedule.note, 'cancelled')
  where schedules.id = _schedule.id
  returning * into _schedule;

  _body := _course_name || ', '
    || to_char(private.get_datetime_wib(_schedule.starts_at), 'DD/MM/YYYY HH24:MI')
    || ' WIB.' || coalesce(' ' || nullif(btrim(cancel_schedule.note), ''), '');

  perform private.create_notifications(
    _body,
    '/tutor/schedules',
    'Les dibatalkan',
    user_ids => array[_schedule.tutor_id]
  );

  perform private.create_notifications(
    _body,
    '/student/schedules',
    'Les dibatalkan',
    user_ids => _student_ids
  );

  return _schedule;
end;
$$;

-- Jam siswa dipotong FIFO (invoice lunas paling lama dulu)
-- Logbook bulan itu dan item kosong dibuat otomatis
create function private.complete_schedule(
  note text,
  schedule_id uuid
)
returns public.schedules
language plpgsql
security definer
set search_path = ''
as $$
declare
  _schedule public.schedules;
  _enrollment record;
  _payment record;
  _need numeric;
  _take numeric;
  _logbook_id uuid;
  _month date;
begin
  select *
  into _schedule
  from public.schedules
  where schedules.id = complete_schedule.schedule_id
  for update;

  if _schedule.status not in ('scheduled', 'ongoing') then
    raise exception 'Les ini tidak bisa diselesaikan (status %).', _schedule.status;
  end if;

  if private.is_logbook_month_locked(_schedule.starts_at, _schedule.course_id) then
    raise exception 'Logbook bulan les ini sudah disubmit, les tidak bisa diselesaikan.';
  end if;

  perform private.inject_log_note(complete_schedule.note);

  update public.schedules
  set
    finished_at = now(),
    status = 'completed',
    status_history = schedules.status_history || private.inject_status(complete_schedule.note, 'completed')
  where schedules.id = _schedule.id
  returning * into _schedule;

  for _enrollment in
    select student_courses.id, student_courses.student_id
    from public.student_courses
    where student_courses.course_id = _schedule.course_id
      and student_courses.status = 'active'
    order by student_courses.created_at
  loop
    if private.get_remaining_hours(_schedule.starts_at, _enrollment.id) >= _schedule.duration_hours then
      _need := _schedule.duration_hours;

      for _payment in
        select student_payments.id, student_payments.hourly_rate, private.get_payment_remaining_hours(student_payments.id) as remaining_hours
        from public.student_payments
        where student_payments.student_course_id = _enrollment.id
          and student_payments.status = 'paid'
          and student_payments.paid_at <= _schedule.starts_at
        order by student_payments.paid_at, student_payments.created_at
      loop
        exit when _need <= 0;
        continue when _payment.remaining_hours <= 0;

        _take := least(_payment.remaining_hours, _need);

        insert into public.student_schedules (
          hourly_rate,
          hours,
          schedule_id,
          student_id,
          student_payment_id
        )
        values (
          _payment.hourly_rate,
          _take,
          _schedule.id,
          _enrollment.student_id,
          _payment.id
        );

        _need := _need - _take;
      end loop;
    end if;
  end loop;

  _month := date_trunc('month', private.get_datetime_wib(_schedule.starts_at))::date;

  insert into public.logbooks (
    course_id,
    month,
    status_history
  )
  values (
    _schedule.course_id,
    _month,
    jsonb_build_array(private.inject_status(null, 'draft'))
  )
  on conflict on constraint logbooks_course_month_key do nothing;

  select logbooks.id
  into _logbook_id
  from public.logbooks
  where logbooks.course_id = _schedule.course_id
    and logbooks.month = _month;

  insert into public.logbook_items (
    logbook_id,
    schedule_id
  )
  values (
    _logbook_id,
    _schedule.id
  );

  return _schedule;
end;
$$;

create function private.get_payment_remaining_hours(payment_id uuid)
returns numeric
language sql
security definer
set search_path = ''
stable
as $$
  select student_payments.hours - coalesce((
    select sum(student_schedules.hours)
    from public.student_schedules
    where student_schedules.student_payment_id = student_payments.id
  ), 0)
  from public.student_payments
  where student_payments.id = get_payment_remaining_hours.payment_id
    and student_payments.status = 'paid';
$$;

-- Hanya invoice yang dibayar sebelum waktu tertentu yang dihitung
create function private.get_remaining_hours(
  paid_before timestamptz,
  student_course_id uuid
)
returns numeric
language sql
security definer
set search_path = ''
stable
as $$
  select coalesce(sum(private.get_payment_remaining_hours(student_payments.id)), 0)
  from public.student_payments
  where student_payments.student_course_id = get_remaining_hours.student_course_id
    and student_payments.status = 'paid'
    and student_payments.paid_at <= get_remaining_hours.paid_before;
$$;

-- Peserta = siswa aktif dengan sisa jam ≥ durasi les
create function private.has_schedule_participants(
  course_id uuid,
  hours numeric
)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1
    from public.student_courses
    where student_courses.course_id = has_schedule_participants.course_id
      and student_courses.status = 'active'
      and private.get_remaining_hours(now(), student_courses.id) >= has_schedule_participants.hours
  );
$$;

-- Siswa punya les lain (di luar kelas yang dikecualikan) yang beririsan dengan jam ini
create function private.has_student_schedule_conflict(
  ends_at timestamptz,
  except_course_id uuid,
  starts_at timestamptz,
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
    from public.student_courses
    join public.schedules on schedules.course_id = student_courses.course_id
    where student_courses.student_id = has_student_schedule_conflict.student_id
      and student_courses.status = 'active'
      and student_courses.course_id <> has_student_schedule_conflict.except_course_id
      and schedules.status <> 'cancelled'
      and tstzrange(schedules.starts_at, schedules.ends_at)
        && tstzrange(has_student_schedule_conflict.starts_at, has_student_schedule_conflict.ends_at)
  );
$$;

create function private.is_schedule_tutor(schedule_id uuid)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1
    from public.schedules
    where schedules.id = is_schedule_tutor.schedule_id
      and schedules.tutor_id = auth.uid()
  );
$$;

-- Aturan yang sama untuk membuat dan mengubah les yang belum dimulai
create function private.validate_schedule(
  course_id uuid,
  ends_at timestamptz,
  starts_at timestamptz,
  tutor_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
stable
as $$
declare
  _conflict text;
begin
  if not exists (
    select 1
    from public.courses
    where courses.id = validate_schedule.course_id
      and courses.is_active
  ) then
    raise exception 'Kelas tidak ditemukan atau sudah diarsipkan.';
  end if;

  if not exists (
    select 1
    from public.users
    where users.id = validate_schedule.tutor_id
      and users.role = 'tutor'
      and users.is_active
  ) then
    raise exception 'Tutor les harus akun tutor yang aktif.';
  end if;

  if validate_schedule.starts_at <= now() then
    raise exception 'Waktu les harus di masa depan.';
  end if;

  if validate_schedule.ends_at <= validate_schedule.starts_at then
    raise exception 'Jam selesai harus setelah jam mulai.';
  end if;

  if not exists (
    select 1
    from public.student_courses
    join public.student_payments
      on student_payments.student_course_id = student_courses.id
      and student_payments.status = 'paid'
    where student_courses.course_id = validate_schedule.course_id
      and student_courses.status = 'active'
  ) then
    raise exception 'Les hanya bisa dijadwalkan bila kelas punya minimal 1 siswa yang sudah bayar.';
  end if;

  -- Siswa kelas ini tidak boleh punya les lain (di kelas lain) di jam yang sama
  select users.name
  into _conflict
  from public.student_courses
  join public.users on users.id = student_courses.student_id
  where student_courses.course_id = validate_schedule.course_id
    and student_courses.status = 'active'
    and private.has_student_schedule_conflict(
      validate_schedule.ends_at,
      validate_schedule.course_id,
      validate_schedule.starts_at,
      student_courses.student_id
    )
  limit 1;

  if _conflict is not null then
    raise exception 'Jadwal bentrok dengan les lain milik siswa %.', _conflict;
  end if;

  -- Les yang mulai kurang dari 4 jam lagi tidak akan sempat dibatalkan otomatis, jadi harus sudah punya peserta
  if validate_schedule.starts_at <= now() + interval '4 hours'
    and not private.has_schedule_participants(
      validate_schedule.course_id,
      round(extract(epoch from (validate_schedule.ends_at - validate_schedule.starts_at)) / 3600, 2)
    ) then
    raise exception 'Les yang dimulai kurang dari 4 jam lagi harus punya minimal 1 peserta dengan sisa jam cukup.';
  end if;
end;
$$;

-- get_remaining_hours dipakai view get_student_course_hours
grant execute on function
  private.get_remaining_hours(timestamptz, uuid),
  private.is_schedule_tutor(uuid)
to authenticated;

-- ---------------------------------------------------------------------------
-- Akses
-- ---------------------------------------------------------------------------

alter table public.schedules enable row level security;
revoke all on public.schedules from anon;
revoke insert, update, delete, truncate on public.schedules from authenticated;

create trigger update_timestamps
before insert or update on public.schedules
for each row execute function private.update_timestamps();

create trigger create_log
after insert or update or delete on public.schedules
for each row execute function private.create_log();
alter table public.student_schedules enable row level security;
revoke all on public.student_schedules from anon;
revoke insert, update, delete, truncate on public.student_schedules from authenticated;

create trigger update_timestamps
before insert or update on public.student_schedules
for each row execute function private.update_timestamps();

create trigger create_log
after insert or update or delete on public.student_schedules
for each row execute function private.create_log();

-- Siswa membaca lewat get_schedules_for_student (tanpa tarif tutor)
create policy get_schedules on public.schedules
for select to authenticated
using (
  private.has_role(array['admin'])
  or tutor_id = auth.uid()
  or private.is_course_tutor(course_id)
);

-- Tutor membaca lewat get_schedule_participants (tanpa tarif siswa)
create policy get_student_schedules on public.student_schedules
for select to authenticated
using (
  private.has_role(array['admin'])
  or student_id = auth.uid()
);

-- View berjalan sebagai pemiliknya (melewati RLS), jadi filter auth.uid() ditulis sendiri

-- Termasuk kelas tempat ia menjadi tutor pengganti
create view public.get_courses_for_tutor as
select
  courses.id,
  courses.created_at,
  courses.updated_at,
  courses.tutor_id,
  courses.capacity,
  courses.description,
  courses.level,
  courses.mode,
  courses.name,
  courses.tutor_hourly_rate,
  courses.is_active
from public.courses
where courses.tutor_id = auth.uid()
  or exists (
    select 1
    from public.schedules
    where schedules.course_id = courses.id
      and schedules.tutor_id = auth.uid()
  );

create view public.get_schedules_for_student as
select
  schedules.id,
  schedules.created_at,
  schedules.updated_at,
  schedules.ends_at,
  schedules.finished_at,
  schedules.started_at,
  schedules.starts_at,
  schedules.course_id,
  schedules.tutor_id,
  schedules.cancellation_reason,
  schedules.duration_hours,
  schedules.status,
  schedules.status_history
from public.schedules
where private.has_role(array['student'])
  and private.is_paid_student(schedules.course_id);

create view public.get_schedule_participants as
select
  student_schedules.schedule_id,
  student_schedules.student_id,
  users.name as student_name,
  sum(student_schedules.hours) as hours
from public.student_schedules
join public.schedules on schedules.id = student_schedules.schedule_id
join public.users on users.id = student_schedules.student_id
where private.has_role(array['admin'])
  or schedules.tutor_id = auth.uid()
  or private.is_course_tutor(schedules.course_id)
  or student_schedules.student_id = auth.uid()
group by student_schedules.schedule_id, student_schedules.student_id, users.name;

-- Sisa jam per siswa per kelas, tanpa tarif. Sisa dihitung sama seperti saat jam dipotong
create view public.get_student_course_hours as
select
  student_courses.id as student_course_id,
  student_courses.course_id,
  student_courses.student_id,
  users.name as student_name,
  coalesce((
    select sum(student_payments.hours)
    from public.student_payments
    where student_payments.student_course_id = student_courses.id
      and student_payments.status = 'paid'
  ), 0) as purchased_hours,
  coalesce((
    select sum(student_schedules.hours)
    from public.student_schedules
    join public.student_payments on student_payments.id = student_schedules.student_payment_id
    where student_payments.student_course_id = student_courses.id
  ), 0) as used_hours,
  private.get_remaining_hours(now(), student_courses.id) as remaining_hours,
  student_courses.status
from public.student_courses
join public.users on users.id = student_courses.student_id
where private.has_role(array['admin'])
  or student_courses.student_id = auth.uid()
  or private.is_course_tutor(student_courses.course_id);

revoke all
on public.get_courses_for_tutor, public.get_schedules_for_student, public.get_schedule_participants, public.get_student_course_hours
from anon;
revoke insert, update, delete, truncate
on public.get_courses_for_tutor, public.get_schedules_for_student, public.get_schedule_participants, public.get_student_course_hours
from authenticated;
grant select
on public.get_courses_for_tutor, public.get_schedules_for_student, public.get_schedule_participants, public.get_student_course_hours
to authenticated;

-- ---------------------------------------------------------------------------
-- Aksi
-- ---------------------------------------------------------------------------

-- Sebelum dimulai: tutor kelas atau admin. Sesudah dimulai: hanya admin, selama logbook belum disubmit
create function public.cancel_schedule(
  reason public.enum_cancellation_reason,
  schedule_id uuid,
  note text default null
)
returns public.schedules
language plpgsql
security definer
set search_path = ''
as $$
declare
  _schedule public.schedules;
begin
  perform private.validate_role(array['admin', 'tutor']);

  select *
  into _schedule
  from public.schedules
  where schedules.id = cancel_schedule.schedule_id;

  if not found then
    raise exception 'Les tidak ditemukan.';
  end if;

  if _schedule.status = 'cancelled' then
    raise exception 'Les sudah dibatalkan.';
  end if;

  if cancel_schedule.reason = 'no_participants' then
    raise exception 'Kategori "Tidak ada peserta" hanya dipakai sistem.';
  end if;

  if cancel_schedule.reason = 'other' and nullif(btrim(cancel_schedule.note), '') is null then
    raise exception 'Catatan wajib diisi untuk alasan "Lainnya".';
  end if;

  if _schedule.status = 'scheduled' and now() < _schedule.starts_at then
    if private.has_role(array['tutor']) and not private.is_course_tutor(_schedule.course_id) then
      raise exception 'Anda hanya bisa membatalkan les kelas Anda sendiri.';
    end if;
  else
    if not private.has_role(array['admin']) then
      raise exception 'Les yang sudah dimulai hanya bisa dibatalkan admin.';
    end if;

    if nullif(btrim(cancel_schedule.note), '') is null then
      raise exception 'Catatan wajib diisi untuk les yang sudah dimulai.';
    end if;

    if private.is_logbook_month_locked(_schedule.starts_at, _schedule.course_id) then
      raise exception 'Logbook bulan les ini sudah disubmit.';
    end if;
  end if;

  return private.cancel_schedule(cancel_schedule.note, cancel_schedule.reason, _schedule.id);
end;
$$;

-- Les yang tidak pernah dimulai (lupa menekan Mulai) tapi benar terjadi
create function public.complete_missed_schedule(
  note text,
  schedule_id uuid
)
returns public.schedules
language plpgsql
security definer
set search_path = ''
as $$
declare
  _schedule public.schedules;
begin
  perform private.validate_role(array['admin']);

  if nullif(btrim(complete_missed_schedule.note), '') is null then
    raise exception 'Alasan wajib diisi.';
  end if;

  select *
  into _schedule
  from public.schedules
  where schedules.id = complete_missed_schedule.schedule_id;

  if not found then
    raise exception 'Les tidak ditemukan.';
  end if;

  if _schedule.status <> 'scheduled' or now() <= _schedule.starts_at + interval '30 minutes' then
    raise exception 'Hanya les yang terlewat (tidak dimulai sampai 30 menit setelah jam mulai) yang bisa ditandai terlaksana.';
  end if;

  return private.complete_schedule(complete_missed_schedule.note, _schedule.id);
end;
$$;

-- Tutor hanya untuk kelasnya sendiri; hanya admin yang bisa memilih tutor lain
create function public.create_schedule(
  course_id uuid,
  ends_at timestamptz,
  starts_at timestamptz,
  note text default null,
  tutor_id uuid default null
)
returns public.schedules
language plpgsql
security definer
set search_path = ''
as $$
declare
  _course public.courses;
  _schedule public.schedules;
  _tutor_id uuid;
begin
  perform private.validate_role(array['admin', 'tutor']);

  select *
  into _course
  from public.courses
  where courses.id = create_schedule.course_id;

  if not found then
    raise exception 'Kelas tidak ditemukan.';
  end if;

  if private.has_role(array['tutor']) and _course.tutor_id <> auth.uid() then
    raise exception 'Anda hanya bisa mengatur les kelas Anda sendiri.';
  end if;

  _tutor_id := coalesce(create_schedule.tutor_id, _course.tutor_id);

  if private.has_role(array['tutor']) and _tutor_id <> _course.tutor_id then
    raise exception 'Hanya admin yang bisa mengganti tutor les.';
  end if;

  perform private.validate_schedule(
    _course.id,
    create_schedule.ends_at,
    create_schedule.starts_at,
    _tutor_id
  );

  perform private.inject_log_note(create_schedule.note);

  begin
    insert into public.schedules (
      course_id,
      ends_at,
      starts_at,
      status_history,
      tutor_hourly_rate,
      tutor_id
    )
    values (
      _course.id,
      create_schedule.ends_at,
      create_schedule.starts_at,
      jsonb_build_array(private.inject_status(create_schedule.note, 'scheduled')),
      _course.tutor_hourly_rate,
      _tutor_id
    )
    returning * into _schedule;
  exception
    when exclusion_violation then
      raise exception 'Tutor sudah punya les lain di jam tersebut.';
  end;

  return _schedule;
end;
$$;

create function public.finish_schedule(schedule_id uuid)
returns public.schedules
language plpgsql
security definer
set search_path = ''
as $$
declare
  _schedule public.schedules;
begin
  perform private.validate_role(array['admin', 'tutor']);

  select *
  into _schedule
  from public.schedules
  where schedules.id = finish_schedule.schedule_id;

  if not found or (private.has_role(array['tutor']) and _schedule.tutor_id <> auth.uid()) then
    raise exception 'Les tidak ditemukan.';
  end if;

  if _schedule.status <> 'ongoing' then
    raise exception 'Les berstatus % tidak bisa diselesaikan.', _schedule.status;
  end if;

  if now() < _schedule.ends_at - interval '30 minutes' then
    raise exception 'Tombol Selesai baru bisa dipakai 30 menit sebelum jam selesai.';
  end if;

  if private.has_role(array['tutor']) and now() > _schedule.ends_at + interval '30 minutes' then
    raise exception 'Jendela Selesai sudah lewat; les akan diselesaikan otomatis oleh sistem.';
  end if;

  return private.complete_schedule(null, _schedule.id);
end;
$$;

-- Bila sudah tidak ada peserta, les dibatalkan otomatis
create function public.start_schedule(schedule_id uuid)
returns public.schedules
language plpgsql
security definer
set search_path = ''
as $$
declare
  _schedule public.schedules;
begin
  perform private.validate_role(array['admin', 'tutor']);

  select *
  into _schedule
  from public.schedules
  where schedules.id = start_schedule.schedule_id
  for update;

  if not found or (private.has_role(array['tutor']) and _schedule.tutor_id <> auth.uid()) then
    raise exception 'Les tidak ditemukan.';
  end if;

  if _schedule.status <> 'scheduled' then
    raise exception 'Les berstatus % tidak bisa dimulai.', _schedule.status;
  end if;

  if now() not between _schedule.starts_at - interval '30 minutes'
    and _schedule.starts_at + interval '30 minutes' then
    raise exception 'Tombol Mulai hanya bisa dipakai 30 menit sebelum sampai 30 menit sesudah jam mulai.';
  end if;

  if not private.has_schedule_participants(_schedule.course_id, _schedule.duration_hours) then
    return private.cancel_schedule(
      'Dibatalkan otomatis: tidak ada peserta saat les dimulai.',
      'no_participants',
      _schedule.id
    );
  end if;

  update public.schedules
  set
    started_at = now(),
    status = 'ongoing',
    status_history = schedules.status_history || private.inject_status(null, 'ongoing')
  where schedules.id = _schedule.id
  returning * into _schedule;

  return _schedule;
end;
$$;

-- Sebelum dimulai: waktu & tutor bisa diubah. Sesudah dimulai: hanya admin yang bisa mengganti tutor,
-- selama logbook bulan itu belum disubmit
create function public.update_schedule(
  ends_at timestamptz,
  schedule_id uuid,
  starts_at timestamptz,
  note text default null,
  tutor_id uuid default null
)
returns public.schedules
language plpgsql
security definer
set search_path = ''
as $$
declare
  _old public.schedules;
  _schedule public.schedules;
  _course_name text;
  _tutor_id uuid;
begin
  perform private.validate_role(array['admin', 'tutor']);

  select *
  into _old
  from public.schedules
  where schedules.id = update_schedule.schedule_id
  for update;

  if not found then
    raise exception 'Les tidak ditemukan.';
  end if;

  if private.has_role(array['tutor']) and not private.is_course_tutor(_old.course_id) then
    raise exception 'Anda hanya bisa mengatur les kelas Anda sendiri.';
  end if;

  if _old.status = 'cancelled' then
    raise exception 'Les yang dibatalkan tidak bisa diubah.';
  end if;

  _tutor_id := coalesce(update_schedule.tutor_id, _old.tutor_id);

  if private.has_role(array['tutor']) and _tutor_id <> _old.tutor_id then
    raise exception 'Hanya admin yang bisa mengganti tutor les.';
  end if;

  if _old.status = 'scheduled' and now() < _old.starts_at then
    perform private.validate_schedule(
      _old.course_id,
      update_schedule.ends_at,
      update_schedule.starts_at,
      _tutor_id
    );

    perform private.inject_log_note(update_schedule.note);

    begin
      update public.schedules
      set
        ends_at = update_schedule.ends_at,
        starts_at = update_schedule.starts_at,
        tutor_id = _tutor_id
      where schedules.id = _old.id
      returning * into _schedule;
    exception
      when exclusion_violation then
        raise exception 'Tutor sudah punya les lain di jam tersebut.';
    end;
  else
    if not private.has_role(array['admin']) then
      raise exception 'Les yang sudah dimulai tidak bisa diubah.';
    end if;

    if update_schedule.starts_at <> _old.starts_at or update_schedule.ends_at <> _old.ends_at then
      raise exception 'Les yang sudah dimulai hanya bisa diganti tutornya.';
    end if;

    if _tutor_id = _old.tutor_id then
      return _old;
    end if;

    if nullif(btrim(update_schedule.note), '') is null then
      raise exception 'Alasan wajib diisi.';
    end if;

    if private.is_logbook_month_locked(_old.starts_at, _old.course_id) then
      raise exception 'Logbook bulan les ini sudah disubmit.';
    end if;

    if not exists (
      select 1
      from public.users
      where users.id = _tutor_id
        and users.role = 'tutor'
        and users.is_active
    ) then
      raise exception 'Tutor les harus akun tutor yang aktif.';
    end if;

    perform private.inject_log_note(update_schedule.note);

    begin
      update public.schedules
      set tutor_id = _tutor_id
      where schedules.id = _old.id
      returning * into _schedule;
    exception
      when exclusion_violation then
        raise exception 'Tutor pengganti sudah punya les lain di jam tersebut.';
    end;
  end if;

  if _schedule.tutor_id <> _old.tutor_id then
    select courses.name
    into _course_name
    from public.courses
    where courses.id = _schedule.course_id;

    perform private.create_notifications(
      _course_name || ', '
        || to_char(private.get_datetime_wib(_schedule.starts_at), 'DD/MM/YYYY HH24:MI') || ' WIB.',
      '/tutor/schedules',
      'Anda menjadi tutor pengganti',
      user_ids => array[_schedule.tutor_id]
    );
  end if;

  return _schedule;
end;
$$;

grant execute on function
  public.cancel_schedule(public.enum_cancellation_reason, uuid, text),
  public.complete_missed_schedule(text, uuid),
  public.create_schedule(uuid, timestamptz, timestamptz, text, uuid),
  public.finish_schedule(uuid),
  public.start_schedule(uuid),
  public.update_schedule(timestamptz, uuid, timestamptz, text, uuid)
to authenticated;

-- ---------------------------------------------------------------------------
-- Tugas otomatis (dijalankan sistem, tanpa pelaku)
-- ---------------------------------------------------------------------------

-- Tutor tetap dibayar walau tanpa siswa, jadi les kosong dibatalkan 4 jam sebelumnya
create function private.cron_cancel_empty_schedules()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  _schedule public.schedules;
begin
  for _schedule in
    select *
    from public.schedules
    where schedules.status = 'scheduled'
      and schedules.starts_at > now()
      and schedules.starts_at <= now() + interval '4 hours'
  loop
    if not private.has_schedule_participants(_schedule.course_id, _schedule.duration_hours) then
      perform private.cancel_schedule(
        'Dibatalkan otomatis: tidak ada peserta 4 jam sebelum les.',
        'no_participants',
        _schedule.id
      );
    end if;
  end loop;
end;
$$;

-- Les yang sudah dimulai tapi lupa diselesaikan
create function private.cron_finish_unfinished_schedules()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  _schedule_id uuid;
begin
  for _schedule_id in
    select schedules.id
    from public.schedules
    where schedules.status = 'ongoing'
      and schedules.ends_at + interval '30 minutes' < now()
    order by schedules.starts_at
  loop
    begin
      perform private.complete_schedule('Diselesaikan otomatis oleh sistem.', _schedule_id);
    exception
      when others then
        raise warning 'cron_finish_unfinished_schedules: % (%)', sqlerrm, _schedule_id;
    end;
  end loop;
end;
$$;
