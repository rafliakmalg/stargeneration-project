-- Modul: documents (file yang diunggah: bukti bayar siswa & bukti transfer ke tutor)

set check_function_bodies = off;

create type public.enum_document_type as enum ('payment_proof', 'transfer_proof');

-- ---------------------------------------------------------------------------
-- Tabel
-- ---------------------------------------------------------------------------

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by_id uuid references public.users (id),
  updated_by_id uuid references public.users (id),
  file_name text not null,
  mime_type text not null check (
    mime_type in ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')
  ),
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 5 * 1024 * 1024),
  storage_path text not null unique,
  type public.enum_document_type not null
);

-- ---------------------------------------------------------------------------
-- Helper
-- ---------------------------------------------------------------------------

-- File sudah diunggah aplikasi ke folder "<user id>/" sebelum barisnya dibuat
create function private.create_document(
  file_name text,
  mime_type text,
  size_bytes integer,
  storage_path text,
  type public.enum_document_type
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  _document_id uuid;
begin
  if split_part(create_document.storage_path, '/', 1) <> auth.uid()::text then
    raise exception 'Lokasi file tidak valid.';
  end if;

  insert into public.documents (
    file_name,
    mime_type,
    size_bytes,
    storage_path,
    type
  )
  values (
    create_document.file_name,
    create_document.mime_type,
    create_document.size_bytes,
    create_document.storage_path,
    create_document.type
  )
  returning id into _document_id;

  return _document_id;
end;
$$;

create function private.is_payment_proof_from_student(document_id uuid)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1
    from public.student_payments
    join public.student_courses on student_courses.id = student_payments.student_course_id
    where student_payments.proof_document_id = is_payment_proof_from_student.document_id
      and student_courses.student_id = auth.uid()
  );
$$;

create function private.is_transfer_proof_from_tutor(document_id uuid)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1
    from public.tutor_payments
    where tutor_payments.proof_document_id = is_transfer_proof_from_tutor.document_id
      and tutor_payments.tutor_id = auth.uid()
  );
$$;

grant execute on function
  private.is_payment_proof_from_student(uuid),
  private.is_transfer_proof_from_tutor(uuid)
to authenticated;

-- ---------------------------------------------------------------------------
-- Akses
-- ---------------------------------------------------------------------------

alter table public.documents enable row level security;
revoke all on public.documents from anon;
revoke insert, update, delete, truncate on public.documents from authenticated;

create trigger update_timestamps
before insert or update on public.documents
for each row execute function private.update_timestamps();

create trigger create_log
after insert or update or delete on public.documents
for each row execute function private.create_log();

create policy get_documents on public.documents
for select to authenticated
using (
  private.has_role(array['admin'])
  or created_by_id = auth.uid()
  or private.is_payment_proof_from_student(id)
  or private.is_transfer_proof_from_tutor(id)
);

-- ---------------------------------------------------------------------------
-- Storage: bucket privat, file diunggah ke folder "<user id>/"
-- ---------------------------------------------------------------------------

insert into storage.buckets (
  allowed_mime_types,
  file_size_limit,
  id,
  name,
  public
)
values (
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
  5 * 1024 * 1024,
  'documents',
  'documents',
  false
);

create policy create_documents_bucket on storage.objects
for insert to authenticated
with check (
  bucket_id = 'documents'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy get_documents_bucket on storage.objects
for select to authenticated
using (
  bucket_id = 'documents'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (
      select 1
      from public.documents
      where documents.storage_path = objects.name
    )
  )
);
