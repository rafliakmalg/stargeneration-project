-- Modul: logs & notifications

set check_function_bodies = off;

create type public.enum_log_action as enum ('create', 'update', 'delete');

-- ---------------------------------------------------------------------------
-- Tabel
-- ---------------------------------------------------------------------------

-- Tanpa updated_*: record log tidak pernah diubah
create table public.logs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  created_by_id uuid references public.users (id) on delete set null,
  action public.enum_log_action not null,
  after jsonb,
  before jsonb,
  note text,
  ref text not null,
  ref_id uuid not null
);

create index logs_ref_idx on public.logs (ref, ref_id);
create index logs_created_at_idx on public.logs (created_at desc);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  read_at timestamptz,
  created_by_id uuid references public.users (id),
  updated_by_id uuid references public.users (id),
  user_id uuid not null references public.users (id) on delete cascade,
  body text not null,
  link text,
  title text not null
);

create index notifications_user_id_created_at_idx on public.notifications (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Helper
-- ---------------------------------------------------------------------------

-- Satu notifikasi untuk setiap user di user_ids
create function private.create_notifications(
  body text,
  link text,
  title text,
  user_ids uuid[]
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.notifications (
    body,
    link,
    title,
    user_id
  )
  select
    create_notifications.body,
    create_notifications.link,
    create_notifications.title,
    recipients.user_id
  from unnest(create_notifications.user_ids) as recipients (user_id)
  where recipients.user_id is not null;
$$;

-- ---------------------------------------------------------------------------
-- Akses
-- ---------------------------------------------------------------------------

alter table public.logs enable row level security;
revoke all on public.logs from anon;
revoke insert, update, delete, truncate on public.logs from authenticated;

create policy get_logs on public.logs
for select to authenticated
using (private.has_role(array['admin']));

-- Tanpa create_log: menandai sudah dibaca tidak perlu dicatat
alter table public.notifications enable row level security;
revoke all on public.notifications from anon;
revoke insert, update, delete, truncate on public.notifications from authenticated;

create trigger update_timestamps
before insert or update on public.notifications
for each row execute function private.update_timestamps();

-- User hanya boleh mengisi read_at
grant update (read_at) on public.notifications to authenticated;

create policy get_notifications on public.notifications
for select to authenticated
using (user_id = auth.uid());

create policy update_notifications on public.notifications
for update to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());
