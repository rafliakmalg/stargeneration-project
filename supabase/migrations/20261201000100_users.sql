-- Modul: users

set check_function_bodies = off;

create type public.enum_user_role as enum ('admin', 'tutor', 'student');

-- ---------------------------------------------------------------------------
-- Tabel
-- ---------------------------------------------------------------------------

create table public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by_id uuid references public.users (id),
  updated_by_id uuid references public.users (id),
  email text not null unique,
  name text not null,
  role public.enum_user_role not null,
  is_active boolean not null default true
);

-- ---------------------------------------------------------------------------
-- Helper
-- ---------------------------------------------------------------------------

create function private.get_users_by_role(roles text[])
returns setof public.users
language sql
security definer
set search_path = ''
stable
as $$
  select users.*
  from public.users
  where users.is_active
    and users.role::text = any (get_users_by_role.roles);
$$;

create function private.has_role(roles text[])
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1
    from public.users
    where users.id = auth.uid()
      and users.is_active
      and users.role::text = any (has_role.roles)
  );
$$;

create function private.is_student_from_tutor(student_id uuid)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1
    from public.student_courses
    join public.courses on courses.id = student_courses.course_id
    where student_courses.student_id = is_student_from_tutor.student_id
      and courses.tutor_id = auth.uid()
  );
$$;

-- Dipanggil di awal setiap aksi
create function private.validate_role(roles text[])
returns void
language plpgsql
set search_path = ''
stable
as $$
begin
  if not private.has_role(validate_role.roles) then
    raise exception 'Anda tidak punya akses untuk aksi ini.';
  end if;
end;
$$;

grant execute on function
  private.has_role(text[]),
  private.is_student_from_tutor(uuid)
to authenticated;

-- ---------------------------------------------------------------------------
-- Trigger
-- ---------------------------------------------------------------------------

-- Akun login baru → baris users. Role diambil dari app metadata karena user tidak bisa mengubahnya sendiri
create function private.create_user_from_auth()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.users (
    email,
    id,
    name,
    role
  )
  values (
    new.email,
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'name', ''), split_part(new.email, '@', 1)),
    coalesce((new.raw_app_meta_data ->> 'role')::public.enum_user_role, 'student')
  );
  return new;
end;
$$;

create trigger create_user_from_auth
after insert on auth.users
for each row execute function private.create_user_from_auth();

create function private.update_user_email_from_auth()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.users
  set email = new.email
  where users.id = new.id;
  return new;
end;
$$;

create trigger update_user_email_from_auth
after update of email on auth.users
for each row
when (old.email is distinct from new.email)
execute function private.update_user_email_from_auth();

-- ---------------------------------------------------------------------------
-- Akses
-- ---------------------------------------------------------------------------

alter table public.users enable row level security;
revoke all on public.users from anon;
revoke insert, update, delete, truncate on public.users from authenticated;

create trigger update_timestamps
before insert or update on public.users
for each row execute function private.update_timestamps();

create trigger create_log
after insert or update or delete on public.users
for each row execute function private.create_log();

-- Nama admin/tutor terlihat oleh semua; tutor melihat siswa di kelasnya
create policy get_users on public.users
for select to authenticated
using (
  id = auth.uid()
  or role in ('admin', 'tutor')
  or private.has_role(array['admin'])
  or private.is_student_from_tutor(id)
);
