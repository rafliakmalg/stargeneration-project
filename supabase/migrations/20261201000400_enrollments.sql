-- Modul: enrollments (pendaftaran & pembayaran siswa)

set check_function_bodies = off;

create type public.enum_student_course_status as enum ('active', 'cancelled');
create type public.enum_payment_status as enum ('unpaid', 'pending_verification', 'paid', 'void');
create type public.enum_payment_method as enum ('transfer', 'cash');

-- ---------------------------------------------------------------------------
-- Tabel
-- ---------------------------------------------------------------------------

create table public.student_courses (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  course_id uuid not null references public.courses (id),
  created_by_id uuid references public.users (id),
  student_id uuid not null references public.users (id),
  updated_by_id uuid references public.users (id),
  status public.enum_student_course_status not null default 'active',
  -- Daftar ulang mengaktifkan baris lama
  constraint student_courses_course_student_key unique (course_id, student_id)
);

create index student_courses_student_id_idx on public.student_courses (student_id);

create sequence public.invoice_number_seq;

create table public.student_payments (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  due_date date not null,
  paid_at timestamptz,
  created_by_id uuid references public.users (id),
  proof_document_id uuid references public.documents (id),
  student_course_id uuid not null references public.student_courses (id),
  updated_by_id uuid references public.users (id),
  verified_by_id uuid references public.users (id),
  amount numeric(14, 2) not null check (amount > 0),
  hourly_rate numeric(14, 2) not null check (hourly_rate > 0),
  hours numeric(6, 2) not null check (hours in (4, 8, 12, 24)),
  invoice_number text not null unique,
  payment_method public.enum_payment_method,
  payment_reference text,
  status public.enum_payment_status not null default 'unpaid',
  status_history jsonb not null default '[]'::jsonb,
  constraint student_payments_amount_total_check check (amount = hours * hourly_rate),
  constraint student_payments_paid_check check (
    (status = 'paid') = (paid_at is not null and payment_method is not null)
  )
);

create index student_payments_student_course_id_idx on public.student_payments (student_course_id);
create index student_payments_status_idx on public.student_payments (status);

-- ---------------------------------------------------------------------------
-- Helper
-- ---------------------------------------------------------------------------

create function private.is_paid_student(course_id uuid)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1
    from public.student_courses
    join public.student_payments on student_payments.student_course_id = student_courses.id
    where student_courses.course_id = is_paid_student.course_id
      and student_courses.student_id = auth.uid()
      and student_courses.status = 'active'
      and student_payments.status = 'paid'
  );
$$;

grant execute on function private.is_paid_student(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Akses
-- ---------------------------------------------------------------------------

alter table public.student_courses enable row level security;
revoke all on public.student_courses from anon;
revoke insert, update, delete, truncate on public.student_courses from authenticated;

create trigger update_timestamps
before insert or update on public.student_courses
for each row execute function private.update_timestamps();

create trigger create_log
after insert or update or delete on public.student_courses
for each row execute function private.create_log();

alter table public.student_payments enable row level security;
revoke all on public.student_payments from anon;
revoke insert, update, delete, truncate on public.student_payments from authenticated;

create trigger update_timestamps
before insert or update on public.student_payments
for each row execute function private.update_timestamps();

create trigger create_log
after insert or update or delete on public.student_payments
for each row execute function private.create_log();

create policy get_student_courses on public.student_courses
for select to authenticated
using (
  private.has_role(array['admin'])
  or student_id = auth.uid()
  or private.is_course_tutor(course_id)
);

-- Tutor tidak boleh melihat tarif siswa
create policy get_student_payments on public.student_payments
for select to authenticated
using (
  private.has_role(array['admin'])
  or exists (
    select 1
    from public.student_courses
    where student_courses.id = student_payments.student_course_id
      and student_courses.student_id = auth.uid()
  )
);

-- Katalog untuk siswa, tanpa tarif tutor
-- View berjalan sebagai pemiliknya (melewati RLS), jadi filter auth.uid() ditulis sendiri
create view public.get_courses_for_student as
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
  (
    select count(*)::integer
    from public.student_courses
    where student_courses.course_id = courses.id
      and student_courses.status = 'active'
  ) as seats_taken,
  courses.student_hourly_rate,
  courses.is_active
from public.courses
where private.has_role(array['student'])
  and (
    courses.is_active
    or exists (
      select 1
      from public.student_courses
      where student_courses.course_id = courses.id
        and student_courses.student_id = auth.uid()
    )
  );

revoke all on public.get_courses_for_student from anon;
revoke insert, update, delete, truncate on public.get_courses_for_student from authenticated;
grant select on public.get_courses_for_student to authenticated;

-- ---------------------------------------------------------------------------
-- Aksi
-- ---------------------------------------------------------------------------

-- Siswa mendaftar kelas, lalu langsung mendapat invoice pertama
create function public.create_student_course(
  course_id uuid,
  hours numeric
)
returns public.student_payments
language plpgsql
security definer
set search_path = ''
as $$
declare
  _user_id uuid := auth.uid();
  _course public.courses;
  _enrollment public.student_courses;
  _seats integer;
begin
  perform private.validate_role(array['student']);

  -- Kunci baris kelas agar dua siswa tidak mengambil kursi terakhir bersamaan
  select *
  into _course
  from public.courses
  where courses.id = create_student_course.course_id
  for update;

  if not found or not _course.is_active then
    raise exception 'Kelas tidak ditemukan atau sudah diarsipkan.';
  end if;

  select *
  into _enrollment
  from public.student_courses
  where student_courses.course_id = _course.id
    and student_courses.student_id = _user_id;

  if found and _enrollment.status = 'active' then
    raise exception 'Anda sudah terdaftar di kelas ini.';
  end if;

  select count(*)
  into _seats
  from public.student_courses
  where student_courses.course_id = _course.id
    and student_courses.status = 'active';

  if _seats >= _course.capacity then
    raise exception 'Kelas sudah penuh.';
  end if;

  -- Les kelas ini yang akan datang tidak boleh bentrok dengan les kelas lain yang ia ikuti
  if exists (
    select 1
    from public.schedules
    where schedules.course_id = _course.id
      and schedules.status <> 'cancelled'
      and schedules.ends_at > now()
      and private.has_student_schedule_conflict(schedules.ends_at, _course.id, schedules.starts_at, _user_id)
  ) then
    raise exception 'Jadwal kelas ini bentrok dengan jadwal kelas lain yang Anda ikuti.';
  end if;

  if _enrollment.id is null then
    insert into public.student_courses (
      course_id,
      student_id
    )
    values (
      _course.id,
      _user_id
    )
    returning * into _enrollment;
  else
    -- Invoice lama tetap menempel di baris ini
    update public.student_courses
    set status = 'active'
    where student_courses.id = _enrollment.id
    returning * into _enrollment;
  end if;

  return public.create_student_payment(create_student_course.hours, _enrollment.id);
end;
$$;

-- Invoice baru: jam × tarif kelas saat ini, jatuh tempo 7 hari
create function public.create_student_payment(
  hours numeric,
  student_course_id uuid
)
returns public.student_payments
language plpgsql
security definer
set search_path = ''
as $$
declare
  _enrollment public.student_courses;
  _course public.courses;
  _payment public.student_payments;
begin
  perform private.validate_role(array['student']);

  select *
  into _enrollment
  from public.student_courses
  where student_courses.id = create_student_payment.student_course_id
    and student_courses.student_id = auth.uid()
    and student_courses.status = 'active';

  if not found then
    raise exception 'Pendaftaran tidak ditemukan.';
  end if;

  select *
  into _course
  from public.courses
  where courses.id = _enrollment.course_id;

  if not _course.is_active then
    raise exception 'Kelas sudah diarsipkan.';
  end if;

  if create_student_payment.hours not in (4, 8, 12, 24) then
    raise exception 'Paket jam hanya 4, 8, 12, atau 24 jam.';
  end if;

  insert into public.student_payments (
    amount,
    due_date,
    hourly_rate,
    hours,
    invoice_number,
    status,
    status_history,
    student_course_id
  )
  values (
    create_student_payment.hours * _course.student_hourly_rate,
    private.get_datetime_wib()::date + 7,
    _course.student_hourly_rate,
    create_student_payment.hours,
    private.get_auto_number('INV', 'public.invoice_number_seq'),
    'unpaid',
    jsonb_build_array(private.inject_status(null, 'unpaid')),
    _enrollment.id
  )
  returning * into _payment;

  return _payment;
end;
$$;

-- Bukti bayar ditolak: kembali ke Belum dibayar, siswa bisa unggah ulang
create function public.reject_student_payment(
  note text,
  student_payment_id uuid
)
returns public.student_payments
language plpgsql
security definer
set search_path = ''
as $$
declare
  _payment public.student_payments;
  _student_id uuid;
begin
  perform private.validate_role(array['admin']);

  if nullif(btrim(reject_student_payment.note), '') is null then
    raise exception 'Alasan wajib diisi.';
  end if;

  select *
  into _payment
  from public.student_payments
  where student_payments.id = reject_student_payment.student_payment_id
  for update;

  if not found then
    raise exception 'Invoice tidak ditemukan.';
  end if;

  if _payment.status <> 'pending_verification' then
    raise exception 'Hanya invoice yang menunggu verifikasi yang bisa ditolak.';
  end if;

  perform private.inject_log_note(reject_student_payment.note);

  update public.student_payments
  set
    proof_document_id = null,
    status = 'unpaid',
    status_history = student_payments.status_history
      || private.inject_status(reject_student_payment.note, 'unpaid')
  where student_payments.id = _payment.id
  returning * into _payment;

  select student_courses.student_id
  into _student_id
  from public.student_courses
  where student_courses.id = _payment.student_course_id;

  perform private.create_notifications(
    _payment.invoice_number || ': ' || btrim(reject_student_payment.note),
    '/student/student-payments',
    'Bukti bayar ditolak',
    user_ids => array[_student_id]
  );

  return _payment;
end;
$$;

-- Batalkan Lunas yang salah tandai, hanya bila jamnya belum terpakai
create function public.revert_student_payment(
  note text,
  student_payment_id uuid
)
returns public.student_payments
language plpgsql
security definer
set search_path = ''
as $$
declare
  _payment public.student_payments;
  _student_id uuid;
begin
  perform private.validate_role(array['admin']);

  if nullif(btrim(revert_student_payment.note), '') is null then
    raise exception 'Alasan wajib diisi.';
  end if;

  select *
  into _payment
  from public.student_payments
  where student_payments.id = revert_student_payment.student_payment_id
  for update;

  if not found then
    raise exception 'Invoice tidak ditemukan.';
  end if;

  if _payment.status <> 'paid' then
    raise exception 'Hanya invoice Lunas yang bisa dibatalkan pembayarannya.';
  end if;

  if exists (
    select 1
    from public.student_schedules
    where student_schedules.student_payment_id = _payment.id
  ) then
    raise exception 'Jam dari invoice ini sudah terpakai, pembayaran tidak bisa dibatalkan.';
  end if;

  perform private.inject_log_note(revert_student_payment.note);

  update public.student_payments
  set
    paid_at = null,
    payment_method = null,
    payment_reference = null,
    proof_document_id = null,
    status = 'unpaid',
    status_history = student_payments.status_history
      || private.inject_status(revert_student_payment.note, 'unpaid'),
    verified_by_id = null
  where student_payments.id = _payment.id
  returning * into _payment;

  select student_courses.student_id
  into _student_id
  from public.student_courses
  where student_courses.id = _payment.student_course_id;

  perform private.create_notifications(
    _payment.invoice_number || ': ' || btrim(revert_student_payment.note),
    '/student/student-payments',
    'Pembayaran dibatalkan',
    user_ids => array[_student_id]
  );

  return _payment;
end;
$$;

-- File sudah diunggah ke Storage lebih dulu oleh aplikasi
create function public.upload_student_payment_proof(
  file_name text,
  mime_type text,
  size_bytes integer,
  storage_path text,
  student_payment_id uuid
)
returns public.student_payments
language plpgsql
security definer
set search_path = ''
as $$
declare
  _payment public.student_payments;
  _document_id uuid;
  _admin_ids uuid[];
begin
  perform private.validate_role(array['student']);

  select student_payments.*
  into _payment
  from public.student_payments
  join public.student_courses on student_courses.id = student_payments.student_course_id
  where student_payments.id = upload_student_payment_proof.student_payment_id
    and student_courses.student_id = auth.uid()
  for update of student_payments;

  if not found then
    raise exception 'Invoice tidak ditemukan.';
  end if;

  if _payment.status <> 'unpaid' then
    raise exception 'Bukti hanya bisa diunggah untuk invoice yang belum dibayar.';
  end if;

  _document_id := private.create_document(
    upload_student_payment_proof.file_name,
    upload_student_payment_proof.mime_type,
    upload_student_payment_proof.size_bytes,
    upload_student_payment_proof.storage_path,
    'payment_proof'
  );

  update public.student_payments
  set
    proof_document_id = _document_id,
    status = 'pending_verification',
    status_history = student_payments.status_history || private.inject_status(null, 'pending_verification')
  where student_payments.id = _payment.id
  returning * into _payment;

  _admin_ids := array(select users.id from private.get_users_by_role(array['admin']) as users);

  perform private.create_notifications(
    _payment.invoice_number || ' menunggu verifikasi.',
    '/admin/student-payments',
    'Bukti bayar baru',
    user_ids => _admin_ids
  );

  return _payment;
end;
$$;

-- Admin bisa langsung menandai Lunas walau tanpa bukti (mis. bayar tunai)
create function public.verify_student_payment(
  payment_method public.enum_payment_method,
  student_payment_id uuid,
  paid_at timestamptz default now(),
  payment_reference text default null
)
returns public.student_payments
language plpgsql
security definer
set search_path = ''
as $$
declare
  _payment public.student_payments;
  _student_id uuid;
begin
  perform private.validate_role(array['admin']);

  select *
  into _payment
  from public.student_payments
  where student_payments.id = verify_student_payment.student_payment_id
  for update;

  if not found then
    raise exception 'Invoice tidak ditemukan.';
  end if;

  if _payment.status not in ('unpaid', 'pending_verification') then
    raise exception 'Invoice berstatus % tidak bisa ditandai Lunas.', _payment.status;
  end if;

  if verify_student_payment.paid_at > now() then
    raise exception 'Tanggal bayar tidak boleh di masa depan.';
  end if;

  update public.student_payments
  set
    paid_at = verify_student_payment.paid_at,
    payment_method = verify_student_payment.payment_method,
    payment_reference = nullif(btrim(verify_student_payment.payment_reference), ''),
    status = 'paid',
    status_history = student_payments.status_history || private.inject_status(null, 'paid'),
    verified_by_id = auth.uid()
  where student_payments.id = _payment.id
  returning * into _payment;

  select student_courses.student_id
  into _student_id
  from public.student_courses
  where student_courses.id = _payment.student_course_id;

  perform private.create_notifications(
    _payment.invoice_number || ' sudah lunas.',
    '/student/student-payments',
    'Pembayaran lunas',
    user_ids => array[_student_id]
  );

  return _payment;
end;
$$;

-- Bila siswa tidak punya invoice lain yang aktif, pendaftarannya ikut batal dan kursi kosong lagi
create function public.void_student_payment(
  note text,
  student_payment_id uuid
)
returns public.student_payments
language plpgsql
security definer
set search_path = ''
as $$
declare
  _payment public.student_payments;
  _student_id uuid;
begin
  perform private.validate_role(array['admin']);

  if nullif(btrim(void_student_payment.note), '') is null then
    raise exception 'Alasan wajib diisi.';
  end if;

  select *
  into _payment
  from public.student_payments
  where student_payments.id = void_student_payment.student_payment_id
  for update;

  if not found then
    raise exception 'Invoice tidak ditemukan.';
  end if;

  if _payment.status not in ('unpaid', 'pending_verification') then
    raise exception 'Hanya invoice yang belum dibayar yang bisa di-void.';
  end if;

  perform private.inject_log_note(void_student_payment.note);

  update public.student_payments
  set
    status = 'void',
    status_history = student_payments.status_history || private.inject_status(void_student_payment.note, 'void')
  where student_payments.id = _payment.id
  returning * into _payment;

  if not exists (
    select 1
    from public.student_payments
    where student_payments.student_course_id = _payment.student_course_id
      and student_payments.status <> 'void'
  ) then
    update public.student_courses
    set status = 'cancelled'
    where student_courses.id = _payment.student_course_id;
  end if;

  select student_courses.student_id
  into _student_id
  from public.student_courses
  where student_courses.id = _payment.student_course_id;

  perform private.create_notifications(
    _payment.invoice_number || ': ' || btrim(void_student_payment.note),
    '/student/student-payments',
    'Invoice dibatalkan',
    user_ids => array[_student_id]
  );

  return _payment;
end;
$$;

grant execute on function
  public.create_student_course(uuid, numeric),
  public.create_student_payment(numeric, uuid),
  public.reject_student_payment(text, uuid),
  public.revert_student_payment(text, uuid),
  public.upload_student_payment_proof(text, text, integer, text, uuid),
  public.verify_student_payment(public.enum_payment_method, uuid, timestamptz, text),
  public.void_student_payment(text, uuid)
to authenticated;
