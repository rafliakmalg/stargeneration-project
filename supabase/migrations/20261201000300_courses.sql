-- Modul: courses

set check_function_bodies = off;

create type public.enum_course_mode as enum ('online', 'offline', 'hybrid');

-- ---------------------------------------------------------------------------
-- Tabel
-- ---------------------------------------------------------------------------

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by_id uuid references public.users (id),
  tutor_id uuid not null references public.users (id),
  updated_by_id uuid references public.users (id),
  capacity integer not null check (capacity >= 2),
  description text,
  level text not null check (btrim(level) <> ''),
  mode public.enum_course_mode not null,
  name text not null check (btrim(name) <> ''),
  student_hourly_rate numeric(14, 2) not null check (student_hourly_rate > 0),
  tutor_hourly_rate numeric(14, 2) not null check (tutor_hourly_rate > 0),
  is_active boolean not null default true
);

create index courses_tutor_id_idx on public.courses (tutor_id);

-- ---------------------------------------------------------------------------
-- Helper
-- ---------------------------------------------------------------------------

create function private.is_course_tutor(course_id uuid)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1
    from public.courses
    where courses.id = is_course_tutor.course_id
      and courses.tutor_id = auth.uid()
  );
$$;

-- Les yang belum dimulai ikut tarif kelas; les tutor lama pindah ke tutor baru (tutor pengganti tetap)
create function private.update_schedules_from_course(
  course_id uuid,
  previous_tutor_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.schedules
  set
    tutor_hourly_rate = courses.tutor_hourly_rate,
    tutor_id = case
      when schedules.tutor_id = update_schedules_from_course.previous_tutor_id then courses.tutor_id
      else schedules.tutor_id
    end
  from public.courses
  where courses.id = update_schedules_from_course.course_id
    and schedules.course_id = courses.id
    and schedules.status = 'scheduled'
    and schedules.starts_at > now();
exception
  when exclusion_violation then
    raise exception 'Tutor baru punya jadwal yang bentrok dengan les kelas ini.';
end;
$$;

-- Tanpa course_id = kelas baru, jadi kapasitas belum perlu dibandingkan dengan siswa terdaftar
create function private.validate_course(
  capacity integer,
  tutor_id uuid,
  course_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = ''
stable
as $$
declare
  _seats integer;
begin
  if not exists (
    select 1
    from public.users
    where users.id = validate_course.tutor_id
      and users.role = 'tutor'
      and users.is_active
  ) then
    raise exception 'Tutor kelas harus akun tutor yang aktif.';
  end if;

  if validate_course.course_id is not null then
    select count(*)
    into _seats
    from public.student_courses
    where student_courses.course_id = validate_course.course_id
      and student_courses.status = 'active';

    if validate_course.capacity < _seats then
      raise exception 'Kapasitas tidak boleh di bawah jumlah siswa terdaftar (%).', _seats;
    end if;
  end if;
end;
$$;

grant execute on function private.is_course_tutor(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Akses
-- ---------------------------------------------------------------------------

alter table public.courses enable row level security;
revoke all on public.courses from anon;
revoke insert, update, delete, truncate on public.courses from authenticated;

create trigger update_timestamps
before insert or update on public.courses
for each row execute function private.update_timestamps();

create trigger create_log
after insert or update or delete on public.courses
for each row execute function private.create_log();

-- Tabel ini berisi kedua tarif, jadi hanya admin yang membaca langsung
create policy get_courses on public.courses
for select to authenticated
using (private.has_role(array['admin']));


-- ---------------------------------------------------------------------------
-- Aksi
-- ---------------------------------------------------------------------------

create function public.create_course(
  capacity integer,
  is_active boolean,
  level text,
  mode public.enum_course_mode,
  name text,
  student_hourly_rate numeric,
  tutor_hourly_rate numeric,
  tutor_id uuid,
  description text default null
)
returns public.courses
language plpgsql
security definer
set search_path = ''
as $$
declare
  _course public.courses;
begin
  perform private.validate_role(array['admin']);

  perform private.validate_course(create_course.capacity, create_course.tutor_id);

  insert into public.courses (
    capacity,
    description,
    is_active,
    level,
    mode,
    name,
    student_hourly_rate,
    tutor_hourly_rate,
    tutor_id
  )
  values (
    create_course.capacity,
    nullif(btrim(create_course.description), ''),
    create_course.is_active,
    btrim(create_course.level),
    create_course.mode,
    btrim(create_course.name),
    create_course.student_hourly_rate,
    create_course.tutor_hourly_rate,
    create_course.tutor_id
  )
  returning * into _course;

  perform private.create_notifications(
    _course.name || '.',
    '/tutor/courses',
    'Anda menjadi tutor kelas baru',
    user_ids => array[_course.tutor_id]
  );

  return _course;
end;
$$;

-- Kelas tidak dihapus, cukup is_active = false. Ganti tutor wajib disertai alasan
create function public.update_course(
  capacity integer,
  course_id uuid,
  is_active boolean,
  level text,
  mode public.enum_course_mode,
  name text,
  student_hourly_rate numeric,
  tutor_hourly_rate numeric,
  tutor_id uuid,
  description text default null,
  note text default null
)
returns public.courses
language plpgsql
security definer
set search_path = ''
as $$
declare
  _old public.courses;
  _course public.courses;
begin
  perform private.validate_role(array['admin']);

  select *
  into _old
  from public.courses
  where courses.id = update_course.course_id
  for update;

  if not found then
    raise exception 'Kelas tidak ditemukan.';
  end if;

  perform private.validate_course(update_course.capacity, update_course.tutor_id, _old.id);

  if update_course.tutor_id <> _old.tutor_id and nullif(btrim(update_course.note), '') is null then
    raise exception 'Alasan wajib diisi saat mengganti tutor kelas.';
  end if;

  perform private.inject_log_note(update_course.note);

  update public.courses
  set
    capacity = update_course.capacity,
    description = nullif(btrim(update_course.description), ''),
    is_active = update_course.is_active,
    level = btrim(update_course.level),
    mode = update_course.mode,
    name = btrim(update_course.name),
    student_hourly_rate = update_course.student_hourly_rate,
    tutor_hourly_rate = update_course.tutor_hourly_rate,
    tutor_id = update_course.tutor_id
  where courses.id = _old.id
  returning * into _course;

  if _course.tutor_id <> _old.tutor_id or _course.tutor_hourly_rate <> _old.tutor_hourly_rate then
    perform private.update_schedules_from_course(_course.id, _old.tutor_id);
  end if;

  if _course.tutor_id <> _old.tutor_id then
    perform private.create_notifications(
      _course.name || ': ' || btrim(update_course.note),
      '/tutor/courses',
      'Anda menjadi tutor kelas',
      user_ids => array[_course.tutor_id]
    );
  end if;

  return _course;
end;
$$;

grant execute on function
  public.create_course(integer, boolean, text, public.enum_course_mode, text, numeric, numeric, uuid, text),
  public.update_course(integer, uuid, boolean, text, public.enum_course_mode, text, numeric, numeric, uuid, text, text)
to authenticated;
