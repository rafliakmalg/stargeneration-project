# Arsitektur

Satu repo, tanpa server backend terpisah. **Next.js** = tampilan + Server Action tipis. **Supabase (PostgreSQL)** = data **dan** aturan bisnis. Aturan ditulis di database supaya tetap berlaku walau seseorang memanggil API Supabase langsung tanpa melewati UI (brief: logbook tersembunyi dari siswa *"termasuk lewat API"*).

## Diagram data (14 tabel)

![Diagram database](docs/database.svg)

Sumber diagram: [`docs/database.drawio`](docs/database.drawio) (buka di [app.diagrams.net](https://app.diagrams.net)). Kolom `created_by_id` / `updated_by_id` ke `users` ada di semua tabel tapi tidak digambar agar garisnya tidak menumpuk.

Inti alurnya: **invoice** (`student_payments`) menyimpan jam yang dibeli dengan tarif terkunci → saat les selesai, jam dipotong FIFO ke `student_schedules` → les selesai otomatis mendapat logbook Draft + item kosong → saat logbook di-approve, tiap les menjadi satu `tutor_earnings` dan dikumpulkan ke satu `tutor_payments` per tutor.

Semua tabel punya `created_at/by`, `updated_at/by`; `logs` mencatat setiap baris yang berubah (before/after JSON, alasan di `note`). Uang `numeric(14,2)`, waktu `timestamptz` (disimpan UTC, ditampilkan WIB).

## Di mana aturan bisnis dijaga, dan kenapa

Berlapis, dari yang paling sulit ditembus:

| Lapisan | Contoh | Kenapa di sini |
|---|---|---|
| **1. Constraint** | Unik `(course_id, student_id)` (tidak daftar ganda), check `ends_at > starts_at`, exclusion constraint jadwal tutor tidak beririsan, unik `(course_id, month)` logbook, unik `logbook_items.schedule_id`, unik `tutor_earnings.schedule_id` (approve ulang tidak menambah bayaran), kapasitas ≥ 2 | Tidak bisa dilewati siapa pun, termasuk fungsi kita sendiri yang salah |
| **2. RLS** | Aktif di semua tabel, default tolak. Satu policy per tabel per operasi (`get_…`, `create_…`, `update_…`, `delete_…`) memakai helper `is_…`/`has_…`/`can_…`. Siswa hanya melihat kelas yang dibayar, logbook hanya yang approved; tutor hanya kelasnya; bayaran hanya admin & tutor itu | Berlaku untuk setiap query, termasuk `supabase.from(...)` dari browser |
| **3. Fungsi aksi** (`public.*`, `supabase.rpc`) | `create_student_course` (kunci baris kelas → cek kapasitas & bentrok jadwal siswa), `create_schedule`/`update_schedule` (≥ 1 siswa bayar, tidak di waktu lampau), `finish_schedule` (potong jam FIFO), `approve_logbook` (buat tagihan tutor), `verify_student_payment`, … | Aksi yang menyentuh banyak tabel berjalan dalam **satu transaksi**. Urutannya selalu `validate_role` → `validate_<objek>` → ubah data, dengan pesan error yang jelas. Tabel penting (`courses`, `student_payments`, `schedules`, …) tidak bisa ditulis langsung |
| **4. Trigger** | `update_timestamps`, `create_log` (audit), `create_user_from_auth` (akun login → `users`) | Dipasang sekali, tidak mungkin lupa dipanggil |
| **5. pg_cron** (di dalam Postgres) | Tiap menit: batalkan les tanpa peserta 4 jam sebelum mulai. Tiap 23.59 WIB: selesaikan les yang dimulai tapi lupa ditutup | Tidak bergantung pada Next.js atau browser yang terbuka |

**Next.js hanya penghubung.** Setiap `page.tsx` mengambil data, mendefinisikan Server Action inline, lalu merender organism. Server Action memanggil fungsi aksi lewat `supabase.rpc`; perubahan sederhana yang diizinkan RLS (mis. isi entri logbook, catatan pribadi) ditulis langsung ke tabelnya, dan file bukti diunggah ke Storage privat sebelum aksinya dipanggil. `src/proxy.ts` menyegarkan sesi dan mengarahkan `/admin`, `/tutor`, `/student` ke role yang benar. **UI hanya untuk kenyamanan** (menyembunyikan tombol, pesan ramah); tidak ada aturan bisnis yang hanya ada di UI.

### Kolom tarif per role

RLS menyaring **baris**, bukan kolom. Tarif disembunyikan lewat view:

| Pembaca | Sumber | Tidak melihat |
|---|---|---|
| Admin | tabel `courses` | — |
| Tutor | view `get_courses_for_tutor` | `student_hourly_rate` (brief: tutor tidak pernah melihat tarif siswa) |
| Siswa | view `get_courses_for_student` | `tutor_hourly_rate` |

View lain dengan pola yang sama: `get_schedules_for_student` (jadwal tanpa tarif tutor), `get_schedule_participants`, dan `get_student_course_hours` (jam dibeli / terpakai / sisa per siswa per kelas, memakai FIFO yang sama dengan pemotongan, jadi rumus sisa jam hanya ada di satu tempat).

## Design system

Atomic design di `src/components/`, nama file = nama komponen + level:

| Level | Isi | Contoh |
|---|---|---|
| `atoms/` | Tidak memakai komponen lain | `ButtonAtom`, `InputAtom`, `BadgeAtom`, `CardAtom` |
| `molecules/` | Gabungan atom, satu fungsi kecil | `FormFieldMolecule`, `StatCardMolecule`, `ConfirmDialogMolecule`, `StatusHistoryMolecule` |
| `organisms/` | Bagian layar utuh, tahu domain | `CourseFormOrganism`, `LessonFormOrganism`, `AdminInvoiceTableOrganism` |
| `templates/` | Kerangka tanpa data | `DashboardTemplate` (sidebar), `FormTemplate`, `AuthTemplate` |

Level *pages* = `src/app/`. Satu layout per role (`src/app/admin|tutor|student/layout.tsx`) memakai `DashboardTemplate` dengan sidebar; menunya dari `src/lib/navigation.ts`. Buat/ubah data memakai halaman form tersendiri (`…/form`, bukan modal) yang dibungkus `FormTemplate`. Form yang dipakai dua role dibuat sekali sebagai organism.

Komponen tidak mengambil data dan tidak mendefinisikan action; semuanya lewat props dari `page.tsx`.

**Token tema** (`src/app/globals.css`, Tailwind 4 `@theme`): `navy #2F3F5F`, `gold #F1C019`, `surface #FAFDFF`, `cloud #E0E2E7` / `cloud-dark #6E7585`, `success #0AB848`, `danger #FF2819`, font DM Sans, sudut kartu 6px. Komponen memakai kelas token (`bg-navy`, `text-gold`), bukan hex langsung. Sidebar Navy dengan menu aktif Gold, konten di latar Surface.
