-- Fondasi: helper dan trigger yang dipakai semua modul

set check_function_bodies = off;

create schema private;
grant usage on schema private to authenticated;

-- Fungsi baru tidak bisa dipanggil siapa pun sampai diberi grant
alter default privileges for role postgres revoke execute on functions from public, anon, authenticated;
alter default privileges for role postgres in schema public revoke execute on functions from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Helper
-- ---------------------------------------------------------------------------

-- Nomor urut berformat <prefix>-<tahun WIB>-0001, mis. INV-2026-0001
create function private.get_auto_number(
  prefix text,
  sequence_name text
)
returns text
language sql
set search_path = ''
volatile
as $$
  select get_auto_number.prefix || '-'
    || to_char(private.get_datetime_wib(), 'YYYY') || '-'
    || lpad(nextval(get_auto_number.sequence_name::regclass)::text, 4, '0');
$$;

-- Ubah waktu ke WIB (tanpa argumen = sekarang)
create function private.get_datetime_wib(at_time timestamptz default now())
returns timestamp
language sql
set search_path = ''
stable
as $$
  select get_datetime_wib.at_time at time zone 'Asia/Jakarta';
$$;

-- Tambahkan notes ke log
create function private.inject_log_note(note text)
returns void
language sql
set search_path = ''
as $$
  select set_config('app.log_note', coalesce(inject_log_note.note, ''), true);
$$;

-- Buat satu catatan untuk status_history
create function private.inject_status(
  note text,
  status text
)
returns jsonb
language sql
set search_path = ''
stable
as $$
  select jsonb_build_object(
    'note', nullif(btrim(inject_status.note), ''),
    'status', inject_status.status,
    'updated_at', now(),
    'updated_by_id', auth.uid()
  );
$$;

-- ---------------------------------------------------------------------------
-- Trigger
-- ---------------------------------------------------------------------------

-- Catat setiap perubahan baris ke logs
create function private.create_log()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Lewati update yang hanya mengubah updated_at/updated_by_id
  if tg_op = 'UPDATE'
    and to_jsonb(new) - 'updated_at' - 'updated_by_id'
      = to_jsonb(old) - 'updated_at' - 'updated_by_id' then
    return null;
  end if;

  insert into public.logs (
    action,
    after,
    before,
    created_by_id,
    note,
    ref,
    ref_id
  )
  values (
    case tg_op
      when 'INSERT' then 'create'
      when 'UPDATE' then 'update'
      else 'delete'
    end::public.enum_log_action,
    case when tg_op <> 'DELETE' then to_jsonb(new) end,
    case when tg_op <> 'INSERT' then to_jsonb(old) end,
    (select users.id from public.users where users.id = auth.uid()),
    nullif(current_setting('app.log_note', true), ''),
    tg_table_name,
    case when tg_op = 'DELETE' then old.id else new.id end
  );
  return null;
end;
$$;

-- Isi created_* dan updated_*; auth.uid() kosong bila dijalankan sistem (cron, seed)
create function private.update_timestamps()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.created_at := coalesce(new.created_at, now());
    new.created_by_id := coalesce(new.created_by_id, auth.uid());
    new.updated_at := new.created_at;
    new.updated_by_id := coalesce(new.updated_by_id, new.created_by_id);
  else
    new.created_at := old.created_at;
    new.created_by_id := old.created_by_id;
    new.updated_at := now();
    new.updated_by_id := auth.uid();
  end if;
  return new;
end;
$$;
