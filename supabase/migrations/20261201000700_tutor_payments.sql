-- Modul: tutor_payments (bayaran tutor)

set check_function_bodies = off;

-- ---------------------------------------------------------------------------
-- Tabel
-- ---------------------------------------------------------------------------

create sequence public.tutor_payment_number_seq;

create table public.tutor_payments (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  paid_at timestamptz,
  created_by_id uuid references public.users (id),
  logbook_id uuid not null references public.logbooks (id),
  paid_by_id uuid references public.users (id),
  proof_document_id uuid references public.documents (id),
  tutor_id uuid not null references public.users (id),
  updated_by_id uuid references public.users (id),
  amount numeric(14, 2) not null check (amount >= 0),
  payment_method public.enum_payment_method,
  payment_number text not null unique,
  payment_reference text,
  status public.enum_payment_status not null default 'unpaid',
  status_history jsonb not null default '[]'::jsonb,
  constraint tutor_payments_logbook_tutor_key unique (logbook_id, tutor_id),
  -- Tagihan dibuat dari logbook approved yang tidak bisa diubah, jadi tidak pernah perlu void
  constraint tutor_payments_status_check check (status in ('unpaid', 'paid')),
  constraint tutor_payments_paid_check check (
    (status = 'paid') = (paid_at is not null and payment_method is not null)
  )
);

create index tutor_payments_tutor_id_idx on public.tutor_payments (tutor_id);

create table public.tutor_earnings (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by_id uuid references public.users (id),
  schedule_id uuid not null unique references public.schedules (id),
  tutor_id uuid not null references public.users (id),
  tutor_payment_id uuid not null references public.tutor_payments (id),
  updated_by_id uuid references public.users (id),
  amount numeric(14, 2) not null,
  hourly_rate numeric(14, 2) not null,
  hours numeric(6, 2) not null,
  constraint tutor_earnings_amount_total_check check (amount = round(hours * hourly_rate, 2))
);

create index tutor_earnings_tutor_id_idx on public.tutor_earnings (tutor_id);
create index tutor_earnings_tutor_payment_id_idx on public.tutor_earnings (tutor_payment_id);

-- ---------------------------------------------------------------------------
-- Helper
-- ---------------------------------------------------------------------------

-- Satu tagihan per tutor; tutor pengganti mendapat tagihan sendiri
create function private.create_tutor_payments_from_logbook(logbook_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  _tutor_id uuid;
  _payment_id uuid;
begin
  for _tutor_id in
    select distinct schedules.tutor_id
    from public.logbook_items
    join public.schedules on schedules.id = logbook_items.schedule_id
    where logbook_items.logbook_id = create_tutor_payments_from_logbook.logbook_id
  loop
    insert into public.tutor_payments (
      amount,
      logbook_id,
      payment_number,
      status,
      status_history,
      tutor_id
    )
    values (
      0,
      create_tutor_payments_from_logbook.logbook_id,
      private.get_auto_number('PAY', 'public.tutor_payment_number_seq'),
      'unpaid',
      jsonb_build_array(private.inject_status(null, 'unpaid')),
      _tutor_id
    )
    on conflict on constraint tutor_payments_logbook_tutor_key do nothing;

    select tutor_payments.id
    into _payment_id
    from public.tutor_payments
    where tutor_payments.logbook_id = create_tutor_payments_from_logbook.logbook_id
      and tutor_payments.tutor_id = _tutor_id;

    -- schedule_id unik: satu les tidak pernah dibayar dua kali
    insert into public.tutor_earnings (
      amount,
      hourly_rate,
      hours,
      schedule_id,
      tutor_id,
      tutor_payment_id
    )
    select
      round(schedules.duration_hours * schedules.tutor_hourly_rate, 2),
      schedules.tutor_hourly_rate,
      schedules.duration_hours,
      schedules.id,
      schedules.tutor_id,
      _payment_id
    from public.logbook_items
    join public.schedules on schedules.id = logbook_items.schedule_id
    where logbook_items.logbook_id = create_tutor_payments_from_logbook.logbook_id
      and schedules.tutor_id = _tutor_id
      and schedules.status = 'completed'
    on conflict (schedule_id) do nothing;

    update public.tutor_payments
    set amount = (
      select coalesce(sum(tutor_earnings.amount), 0)
      from public.tutor_earnings
      where tutor_earnings.tutor_payment_id = tutor_payments.id
    )
    where tutor_payments.id = _payment_id;
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Akses
-- ---------------------------------------------------------------------------

alter table public.tutor_payments enable row level security;
revoke all on public.tutor_payments from anon;
revoke insert, update, delete, truncate on public.tutor_payments from authenticated;

create trigger update_timestamps
before insert or update on public.tutor_payments
for each row execute function private.update_timestamps();

create trigger create_log
after insert or update or delete on public.tutor_payments
for each row execute function private.create_log();

alter table public.tutor_earnings enable row level security;
revoke all on public.tutor_earnings from anon;
revoke insert, update, delete, truncate on public.tutor_earnings from authenticated;

create trigger update_timestamps
before insert or update on public.tutor_earnings
for each row execute function private.update_timestamps();

create trigger create_log
after insert or update or delete on public.tutor_earnings
for each row execute function private.create_log();

create policy get_tutor_payments on public.tutor_payments
for select to authenticated
using (
  private.has_role(array['admin'])
  or tutor_id = auth.uid()
);

create policy get_tutor_earnings on public.tutor_earnings
for select to authenticated
using (
  private.has_role(array['admin'])
  or tutor_id = auth.uid()
);

-- ---------------------------------------------------------------------------
-- Aksi
-- ---------------------------------------------------------------------------

-- Satu bukti transfer bisa untuk beberapa tagihan sekaligus
create function public.complete_tutor_payments(
  payment_method public.enum_payment_method,
  tutor_payment_ids uuid[],
  file_name text default null,
  mime_type text default null,
  paid_at timestamptz default now(),
  payment_reference text default null,
  size_bytes integer default null,
  storage_path text default null
)
returns setof public.tutor_payments
language plpgsql
security definer
set search_path = ''
as $$
declare
  _document_id uuid;
  _payment public.tutor_payments;
begin
  perform private.validate_role(array['admin']);

  if coalesce(array_length(complete_tutor_payments.tutor_payment_ids, 1), 0) = 0 then
    raise exception 'Pilih minimal satu tagihan.';
  end if;

  if complete_tutor_payments.paid_at > now() then
    raise exception 'Tanggal bayar tidak boleh di masa depan.';
  end if;

  if exists (
    select 1
    from unnest(complete_tutor_payments.tutor_payment_ids) as requested_payments(id)
    left join public.tutor_payments on tutor_payments.id = requested_payments.id
    where tutor_payments.id is null
      or tutor_payments.status <> 'unpaid'
  ) then
    raise exception 'Semua tagihan harus ada dan berstatus Belum dibayar.';
  end if;

  if complete_tutor_payments.storage_path is not null then
    _document_id := private.create_document(
      complete_tutor_payments.file_name,
      complete_tutor_payments.mime_type,
      complete_tutor_payments.size_bytes,
      complete_tutor_payments.storage_path,
      'transfer_proof'
    );
  end if;

  for _payment in
    update public.tutor_payments
    set
      paid_at = complete_tutor_payments.paid_at,
      paid_by_id = auth.uid(),
      payment_method = complete_tutor_payments.payment_method,
      payment_reference = nullif(btrim(complete_tutor_payments.payment_reference), ''),
      proof_document_id = _document_id,
      status = 'paid',
      status_history = tutor_payments.status_history || private.inject_status(null, 'paid')
    where tutor_payments.id = any (complete_tutor_payments.tutor_payment_ids)
    returning tutor_payments.*
  loop
    perform private.create_notifications(
      _payment.payment_number || ' sudah lunas.',
      '/tutor/tutor-payments',
      'Bayaran sudah ditransfer',
      user_ids => array[_payment.tutor_id]
    );
    return next _payment;
  end loop;
end;
$$;

-- Batalkan Lunas yang salah tandai; file bukti tetap ada karena bisa dipakai tagihan lain
create function public.revert_tutor_payment(
  note text,
  tutor_payment_id uuid
)
returns public.tutor_payments
language plpgsql
security definer
set search_path = ''
as $$
declare
  _payment public.tutor_payments;
begin
  perform private.validate_role(array['admin']);

  if nullif(btrim(revert_tutor_payment.note), '') is null then
    raise exception 'Alasan wajib diisi.';
  end if;

  select *
  into _payment
  from public.tutor_payments
  where tutor_payments.id = revert_tutor_payment.tutor_payment_id
  for update;

  if not found then
    raise exception 'Tagihan tidak ditemukan.';
  end if;

  if _payment.status <> 'paid' then
    raise exception 'Hanya tagihan Lunas yang bisa dibatalkan pembayarannya.';
  end if;

  perform private.inject_log_note(revert_tutor_payment.note);

  update public.tutor_payments
  set
    paid_at = null,
    paid_by_id = null,
    payment_method = null,
    payment_reference = null,
    proof_document_id = null,
    status = 'unpaid',
    status_history = tutor_payments.status_history || private.inject_status(revert_tutor_payment.note, 'unpaid')
  where tutor_payments.id = _payment.id
  returning * into _payment;

  perform private.create_notifications(
    _payment.payment_number || ': ' || btrim(revert_tutor_payment.note),
    '/tutor/tutor-payments',
    'Pembayaran dibatalkan',
    user_ids => array[_payment.tutor_id]
  );

  return _payment;
end;
$$;

grant execute on function
  public.complete_tutor_payments(public.enum_payment_method, uuid[], text, text, timestamptz, text, integer, text),
  public.revert_tutor_payment(text, uuid)
to authenticated;
