-- Data awal. Semua password: admin123
--   admin@stargeneration.test     admin
--   mahendra@stargeneration.test  tutor IGCSE Mathematics (+ 2 kelas lain)
--   fajar@stargeneration.test     tutor IGCSE Physics, OSN Fisika SMP (+ 1 kelas diarsipkan)
--   andi@stargeneration.test      siswa IGCSE Mathematics, sudah bayar, ada bukti bayar menunggu verifikasi
--   budi@stargeneration.test      siswa IGCSE Mathematics, sudah bayar, ada invoice lewat jatuh tempo
--   citra@stargeneration.test     siswa, belum daftar (IGCSE Mathematics penuh, kelas lain terbuka)
--
-- Tanggal dihitung dari hari seed dijalankan:
--   bulan lalu: 4 les IGCSE Mathematics selesai, logbook menunggu review admin
--   minggu depan: 4 les IGCSE Mathematics terjadwal

-- ---------------------------------------------------------------------------
-- Akun (public.users terisi otomatis lewat trigger)
-- ---------------------------------------------------------------------------

insert into auth.users (
  aud,
  confirmation_token,
  created_at,
  email,
  email_change,
  email_change_token_new,
  email_confirmed_at,
  encrypted_password,
  id,
  instance_id,
  raw_app_meta_data,
  raw_user_meta_data,
  recovery_token,
  role,
  updated_at
)
select
  'authenticated',
  '',
  now(),
  account.email,
  '',
  '',
  now(),
  extensions.crypt('admin123', extensions.gen_salt('bf')),
  account.id,
  '00000000-0000-0000-0000-000000000000',
  jsonb_build_object(
    'provider', 'email',
    'providers', jsonb_build_array('email'),
    'role', account.role
  ),
  jsonb_build_object('name', account.name),
  '',
  'authenticated',
  now()
from (
  values
    ('00000000-0000-0000-0000-000000000001'::uuid, 'admin@stargeneration.test', 'Admin Star Generation', 'admin'),
    ('00000000-0000-0000-0000-000000000011'::uuid, 'mahendra@stargeneration.test', 'Mahendra Putra', 'tutor'),
    ('00000000-0000-0000-0000-000000000012'::uuid, 'fajar@stargeneration.test', 'Fajar Nugroho', 'tutor'),
    ('00000000-0000-0000-0000-000000000021'::uuid, 'andi@stargeneration.test', 'Andi Pratama', 'student'),
    ('00000000-0000-0000-0000-000000000022'::uuid, 'budi@stargeneration.test', 'Budi Santoso', 'student'),
    ('00000000-0000-0000-0000-000000000023'::uuid, 'citra@stargeneration.test', 'Citra Lestari', 'student')
) as account (id, email, name, role);

insert into auth.identities (
  created_at,
  id,
  identity_data,
  last_sign_in_at,
  provider,
  provider_id,
  updated_at,
  user_id
)
select
  now(),
  gen_random_uuid(),
  jsonb_build_object(
    'email', users.email,
    'email_verified', true,
    'sub', users.id::text
  ),
  now(),
  'email',
  users.id::text,
  now(),
  users.id
from auth.users;

-- ---------------------------------------------------------------------------
-- Kelas, pendaftaran, les, logbook
-- ---------------------------------------------------------------------------

do $$
declare
  _admin_id uuid := '00000000-0000-0000-0000-000000000001';
  _mahendra_id uuid := '00000000-0000-0000-0000-000000000011';
  _fajar_id uuid := '00000000-0000-0000-0000-000000000012';
  _andi_id uuid := '00000000-0000-0000-0000-000000000021';
  _budi_id uuid := '00000000-0000-0000-0000-000000000022';
  _course_id uuid := '10000000-0000-0000-0000-000000000001';
  -- Tanggal 1 bulan lalu, 00.00 WIB
  _last_month timestamp := date_trunc('month', now() at time zone 'Asia/Jakarta') - interval '1 month';
  _first_friday timestamp;
  _next_friday timestamp;
  _starts_at timestamptz;
  _schedule_id uuid;
  _enrollment_id uuid;
  _payment_id uuid;
  _logbook_id uuid;
  _week integer;
  _topics text[] := array[
    'Algebraic fractions',
    'Quadratic equations',
    'Simultaneous equations',
    'Linear inequalities'
  ];
begin
  insert into public.courses (
    capacity,
    created_by_id,
    description,
    id,
    level,
    mode,
    name,
    student_hourly_rate,
    tutor_hourly_rate,
    tutor_id
  )
  values (
    2,
    _admin_id,
    'Persiapan Cambridge IGCSE Mathematics (0580) untuk siswa Grade 10: algebra, geometry, dan statistics, dengan latihan soal past paper setiap pertemuan.',
    _course_id,
    'Grade 10',
    'online',
    'Cambridge IGCSE Mathematics, Grade 10',
    180000,
    100000,
    _mahendra_id
  );

  -- Kelas lain dari katalog kelas grup stargeneration.id, belum ada siswa
  insert into public.courses (
    capacity,
    created_by_id,
    description,
    id,
    is_active,
    level,
    mode,
    name,
    student_hourly_rate,
    tutor_hourly_rate,
    tutor_id
  )
  values
    (
      4,
      _admin_id,
      'Persiapan Cambridge IGCSE Physics (0625): mechanics, electricity, dan waves, dengan latihan soal past paper.',
      '10000000-0000-0000-0000-000000000002',
      true,
      'Grade 10',
      'online',
      'Cambridge IGCSE Physics, Grade 10',
      180000,
      100000,
      _fajar_id
    ),
    (
      6,
      _admin_id,
      'Kelas olimpiade matematika untuk siswa SD kelas 5–6: logika, pola bilangan, dan geometri dasar.',
      '10000000-0000-0000-0000-000000000003',
      true,
      'Grade 5–6',
      'offline',
      'Math Olympiad Grade 5–6',
      250000,
      120000,
      _mahendra_id
    ),
    (
      3,
      _admin_id,
      'Pembinaan OSN IPA bidang Fisika untuk siswa SMP, dari konsep dasar sampai soal tingkat kabupaten.',
      '10000000-0000-0000-0000-000000000004',
      true,
      'SMP',
      'online',
      'OSN Fisika SMP',
      180000,
      100000,
      _fajar_id
    ),
    (
      5,
      _admin_id,
      'Pembinaan OSN Matematika untuk siswa SMA: aljabar, kombinatorika, teori bilangan, dan geometri.',
      '10000000-0000-0000-0000-000000000005',
      true,
      'SMA',
      'online',
      'OSN Matematika SMA',
      180000,
      110000,
      _mahendra_id
    ),
    (
      4,
      _admin_id,
      'Persiapan Cambridge Primary Checkpoint Science untuk siswa Grade 6. Diarsipkan: tidak dibuka untuk pendaftaran baru.',
      '10000000-0000-0000-0000-000000000006',
      false,
      'Grade 6',
      'online',
      'Cambridge Primary Checkpoint Science, Grade 6',
      120000,
      80000,
      _fajar_id
    );

  -- Andi & Budi membeli 12 jam, lunas sebelum bulan lalu dimulai
  foreach _enrollment_id in array array[_andi_id, _budi_id] loop
    insert into public.student_courses (
      course_id,
      created_at,
      created_by_id,
      student_id
    )
    values (
      _course_id,
      (_last_month - interval '5 days') at time zone 'Asia/Jakarta',
      _enrollment_id,
      _enrollment_id
    )
    returning id into _payment_id;

    insert into public.student_payments (
      amount,
      created_at,
      created_by_id,
      due_date,
      hourly_rate,
      hours,
      invoice_number,
      paid_at,
      payment_method,
      payment_reference,
      status,
      status_history,
      student_course_id,
      verified_by_id
    )
    values (
      12 * 180000,
      (_last_month - interval '5 days') at time zone 'Asia/Jakarta',
      _enrollment_id,
      (_last_month + interval '2 days')::date,
      180000,
      12,
      'INV-' || to_char(_last_month - interval '5 days', 'YYYY') || '-'
        || lpad(nextval('public.invoice_number_seq')::text, 4, '0'),
      (_last_month - interval '3 days' + interval '10 hours') at time zone 'Asia/Jakarta',
      'transfer',
      'BCA ' || upper(substr(md5(_enrollment_id::text), 1, 8)),
      'paid',
      jsonb_build_array(
        jsonb_build_object(
          'note', null,
          'status', 'unpaid',
          'updated_at', (_last_month - interval '5 days') at time zone 'Asia/Jakarta',
          'updated_by_id', _enrollment_id
        ),
        jsonb_build_object(
          'note', null,
          'status', 'paid',
          'updated_at', (_last_month - interval '3 days' + interval '10 hours') at time zone 'Asia/Jakarta',
          'updated_by_id', _admin_id
        )
      ),
      _payment_id,
      _admin_id
    );
  end loop;

  -- Bulan lalu: 4 les Jumat 19.30–21.00 WIB, semuanya selesai
  _first_friday := _last_month
    + make_interval(days => ((5 - extract(isodow from _last_month)::integer + 7) % 7))
    + interval '19 hours 30 minutes';

  for _week in 0..3 loop
    _starts_at := (_first_friday + make_interval(weeks => _week)) at time zone 'Asia/Jakarta';

    insert into public.schedules (
      course_id,
      created_by_id,
      ends_at,
      started_at,
      starts_at,
      status,
      status_history,
      tutor_hourly_rate,
      tutor_id
    )
    values (
      _course_id,
      _mahendra_id,
      _starts_at + interval '90 minutes',
      _starts_at,
      _starts_at,
      'ongoing',
      '[]'::jsonb,
      100000,
      _mahendra_id
    )
    returning id into _schedule_id;

    -- Sama seperti tombol Selesai: potong jam & buat item logbook
    perform private.complete_schedule(null, _schedule_id);

    alter table public.schedules disable trigger update_timestamps;
    update public.schedules
    set
      finished_at = schedules.ends_at,
      status_history = jsonb_build_array(
        jsonb_build_object('note', null, 'status', 'scheduled', 'updated_at', schedules.starts_at - interval '7 days', 'updated_by_id', _mahendra_id),
        jsonb_build_object('note', null, 'status', 'ongoing', 'updated_at', schedules.starts_at, 'updated_by_id', _mahendra_id),
        jsonb_build_object('note', null, 'status', 'completed', 'updated_at', schedules.ends_at, 'updated_by_id', _mahendra_id)
      )
    where schedules.id = _schedule_id;
    alter table public.schedules enable trigger update_timestamps;

    update public.logbook_items
    set
      activities = 'Pembahasan konsep, contoh soal bersama, lalu latihan past paper ' || _topics[_week + 1] || ' (Paper 2 & 4).',
      observation = 'Kelas aktif bertanya. Sebagian besar langkah pengerjaan sudah runtut; kesalahan yang paling sering muncul ada pada tanda negatif saat memindahkan suku.',
      recommendation = 'Kerjakan 10 soal latihan ' || _topics[_week + 1] || ' dari worksheet sebelum pertemuan berikutnya.',
      topic = _topics[_week + 1]
    where logbook_items.schedule_id = _schedule_id;
  end loop;

  -- Catatan pribadi untuk Andi
  insert into public.logbook_item_notes (
    created_by_id,
    logbook_item_id,
    note,
    student_id
  )
  select
    _mahendra_id,
    logbook_items.id,
    'Andi sudah lancar menyederhanakan pecahan aljabar; perlu lebih teliti saat memfaktorkan selisih dua kuadrat.',
    _andi_id
  from public.logbook_items
  join public.schedules on schedules.id = logbook_items.schedule_id
  where schedules.course_id = _course_id
  order by schedules.starts_at
  limit 1;

  select logbooks.id
  into _logbook_id
  from public.logbooks
  where logbooks.course_id = _course_id;

  -- Mulai sini bertindak sebagai user (auth.uid() membaca claim ini)
  -- dan memanggil aksi asli agar aturan tetap dicek
  -- Logbook bulan lalu disubmit tutor dan dibiarkan menunggu review admin
  perform set_config('request.jwt.claims', jsonb_build_object('sub', _mahendra_id, 'role', 'authenticated')::text, true);
  perform public.update_logbook_status(_logbook_id);

  -- Andi perpanjang 8 jam dan sudah mengunggah bukti; menunggu verifikasi admin.
  -- File bukti diunggah CLI dari supabase/seed-files/documents
  select student_courses.id
  into _enrollment_id
  from public.student_courses
  where student_courses.course_id = _course_id
    and student_courses.student_id = _andi_id;

  perform set_config('request.jwt.claims', jsonb_build_object('sub', _andi_id, 'role', 'authenticated')::text, true);
  select (public.create_student_payment(8, _enrollment_id)).id into _payment_id;
  perform public.upload_student_payment_proof(
    'bukti-transfer.png',
    'image/png',
    99322,
    _andi_id || '/bukti-transfer.png',
    _payment_id
  );

  -- Budi perpanjang 4 jam 10 hari lalu dan belum bayar
  select student_courses.id
  into _enrollment_id
  from public.student_courses
  where student_courses.course_id = _course_id
    and student_courses.student_id = _budi_id;

  perform set_config('request.jwt.claims', jsonb_build_object('sub', _budi_id, 'role', 'authenticated')::text, true);
  select (public.create_student_payment(4, _enrollment_id)).id into _payment_id;

  alter table public.student_payments disable trigger update_timestamps;
  update public.student_payments
  set
    created_at = now() - interval '10 days',
    due_date = private.get_datetime_wib()::date - 3,
    status_history = jsonb_build_array(
      jsonb_build_object('note', null, 'status', 'unpaid', 'updated_at', now() - interval '10 days', 'updated_by_id', _budi_id)
    ),
    updated_at = now() - interval '10 days'
  where student_payments.id = _payment_id;
  alter table public.student_payments enable trigger update_timestamps;

  -- Minggu depan: 4 les Jumat (sisa 6 jam = pas 4 les)
  _next_friday := date_trunc('day', now() at time zone 'Asia/Jakarta')
    + make_interval(days => ((5 - extract(isodow from now() at time zone 'Asia/Jakarta')::integer + 7) % 7))
    + interval '19 hours 30 minutes';

  if _next_friday at time zone 'Asia/Jakarta' <= now() + interval '4 hours' then
    _next_friday := _next_friday + interval '7 days';
  end if;

  perform set_config('request.jwt.claims', jsonb_build_object('sub', _mahendra_id, 'role', 'authenticated')::text, true);

  for _week in 0..3 loop
    _starts_at := (_next_friday + make_interval(weeks => _week)) at time zone 'Asia/Jakarta';
    perform public.create_schedule(
      course_id => _course_id,
      ends_at => _starts_at + interval '90 minutes',
      starts_at => _starts_at
    );
  end loop;

  perform set_config('request.jwt.claims', '', true);
end;
$$;
