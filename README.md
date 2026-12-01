# Star Generation — Group Class Enrollment & Billing

Aplikasi kelas grup untuk Star Generation dengan tiga tampilan per role: admin membuat kelas dan mengawasi siswa, invoice, jadwal, serta logbook; tutor menjadwalkan les, mengisi logbook bulanan, dan melihat bayarannya; siswa mendaftar, membayar paket jam, lalu melihat jadwal, logbook approved, dan sisa jamnya.

**Stack:** TypeScript · Next.js 16 (App Router) · Tailwind CSS 4 · Supabase (Auth, PostgreSQL, Storage, pg_cron) · Docker. Login memakai akun seed, tanpa sign-up.

Dokumen lain:

- [ARCHITECTURE.md](ARCHITECTURE.md): diagram data, di mana aturan bisnis dijaga dan kenapa, susunan design system
- [DECISIONS.md](DECISIONS.md): jawaban setiap keputusan terbuka, improvement, dan yang akan dibangun berikutnya

## Fitur sesuai brief

| Brief | Di aplikasi |
|---|---|
| **Admin:** buat kelas dengan tarif siswa, tarif tutor, kapasitas, tutor | `/admin/courses` + form buat/ubah (termasuk arsip) |
| **Admin:** awasi siswa, invoice, jadwal, logbook | `/admin/dashboard` (ringkasan antrean + profit per kelas), `/admin/student-courses` (sisa jam), `/admin/student-payments`, `/admin/schedules` + proses les, `/admin/logbooks`, `/admin/logs` (audit log) |
| **Admin:** preview bayaran tutor sebelum approve logbook | `/admin/logbooks/form?id=…`: rincian per les (durasi × tarif) dan total, lalu Approve / Kembalikan untuk revisi |
| **Tutor:** jadwalkan les untuk kelasnya | `/tutor/schedules` + form buat/ubah/batal, tombol Mulai/Selesai |
| **Tutor:** isi entri logbook per les, submit saat bulan selesai | `/tutor/logbooks` + form isi entri & submit |
| **Tutor:** lihat bayaran per les dan total | `/tutor/tutor-payments` |
| **Siswa:** daftar kelas dan menerima invoice paket | `/student/courses` → pilih paket → invoice di `/student/student-payments` |
| **Siswa (setelah bayar):** jadwal, logbook approved, sisa jam | `/student/schedules`, `/student/logbooks`, `/student/dashboard` |
| **Aturan** (daftar ganda, kapasitas, WIB, bentrok jadwal, satu logbook per kelas per bulan, approved read-only, akses data per role termasuk lewat API, bayaran sekali per les, pembayaran simulasi) | Ditegakkan di database: constraint, RLS, fungsi aksi, pg_cron. Lihat [ARCHITECTURE.md](ARCHITECTURE.md) |
| **Tema** Star Generation (Navy, Gold, Surface, Cloud, Status, DM Sans, radius 6px) | Token Tailwind di `src/app/globals.css` |

## Kebutuhan

- Docker Desktop (berjalan)
- Git
- Node.js 22 LTS di host (disarankan untuk menjalankan Next.js, lihat langkah 4)

## Setup dari fresh clone

### 1. Jalankan Supabase (migrations + seed)

Supabase CLI berjalan di dalam container, jadi tidak perlu dipasang di host.

```bash
git clone https://github.com/rafliakmalg/stargeneration-project.git
cd stargeneration-project
docker compose run --rm supabase start
```

Perintah ini menjalankan stack Supabase lokal (API `54321`, DB `54322`, Studio `54323`), menjalankan semua file di `supabase/migrations/` berurutan, lalu `supabase/seed.sql` (akun + data demo, termasuk file bukti bayar contoh dari `supabase/seed-files/`). Jalan pertama mengunduh beberapa GB image Docker.

### 2. Ambil anon key

```bash
docker compose run --rm supabase status -o env
```

Catat `API_URL` dan `ANON_KEY`.

### 3. Isi environment

```bash
cp .env.example .env.local
```

Isi `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=<ANON_KEY dari langkah 2>
```

### 4. Jalankan Next.js

**Dengan Node di host:**

```bash
npm install
npm run dev
```

**Tanpa Node di host (cara yang kami pakai selama pengembangan):** jalankan Next.js di container Node. Di dalam container, `127.0.0.1:54321` diteruskan ke Supabase di host, karena Next.js memanggil Supabase dari sisi server dan URL-nya harus tetap `127.0.0.1` (nama cookie login diambil dari URL itu).

```bash
docker run --rm -it -p 3000:3000 --add-host host.docker.internal:host-gateway \
  -v "$PWD":/app -w /app node:22-bookworm-slim sh -c \
  "node -e \"const n=require('net');n.createServer(c=>{const u=n.connect(54321,'host.docker.internal');c.pipe(u).pipe(c)}).listen(54321,'127.0.0.1')\" & npm install && npx next dev -H 0.0.0.0"
```

Buka http://localhost:3000/login.

> **Catatan:** service `app` di `docker-compose.yml` ditujukan untuk build produksi. Untuk menjalankan lokal, pakai salah satu cara di atas, karena halaman dan Server Action memanggil `127.0.0.1:54321` dari sisi server, dan alamat itu di dalam container tidak mengarah ke Supabase di host.

### Reset data

Kembalikan database ke kondisi seed (semua data yang dibuat saat tes hilang):

```bash
docker compose run --rm supabase db reset --yes
```

Perintah lain: `docker compose run --rm supabase stop` (matikan stack), `docker compose up -d pgadmin` (pgAdmin di http://127.0.0.1:5050, database lokal sudah terdaftar). Studio Supabase: http://127.0.0.1:54323.

## Akun seed

Password **semua akun: `admin123`**. Tidak ada halaman sign-up (sesuai brief).

| Role | Email | Nama | Kondisi di seed |
|---|---|---|---|
| Admin | `admin@stargeneration.test` | Admin Star Generation | Antrean: 1 bukti bayar menunggu verifikasi (Andi), 1 logbook menunggu review, 1 invoice lewat jatuh tempo (Budi) |
| Tutor | `mahendra@stargeneration.test` | Mahendra Putra | Tutor IGCSE Mathematics (4 les bulan lalu + 4 les minggu depan), Math Olympiad Grade 5–6, OSN Matematika SMA |
| Tutor | `fajar@stargeneration.test` | Fajar Nugroho | Tutor IGCSE Physics, OSN Fisika SMP (belum ada siswa), Primary Checkpoint Science (diarsipkan) |
| Siswa | `andi@stargeneration.test` | Andi Pratama | IGCSE Mathematics, sudah bayar 12 jam (sisa 6); perpanjang 8 jam: bukti bayar menunggu verifikasi |
| Siswa | `budi@stargeneration.test` | Budi Santoso | IGCSE Mathematics, sudah bayar 12 jam (sisa 6); perpanjang 4 jam: belum dibayar, lewat jatuh tempo |
| Siswa | `citra@stargeneration.test` | Citra Lestari | Belum daftar; IGCSE Mathematics penuh (2/2), kelas lain terbuka |

**Kelas (6):**

| Kelas | Tutor | Mode | Kapasitas | Tarif siswa/jam |
|---|---|---|---|---|
| Cambridge IGCSE Mathematics, Grade 10 | Pak Mahendra | online | 2 (Andi, Budi) | Rp180.000 |
| Cambridge IGCSE Physics, Grade 10 | Pak Fajar | online | 4 | Rp180.000 |
| Math Olympiad Grade 5–6 | Pak Mahendra | offline | 6 | Rp250.000 |
| OSN Fisika SMP | Pak Fajar | online | 3 | Rp180.000 |
| OSN Matematika SMA | Pak Mahendra | online | 5 | Rp180.000 |
| Cambridge Primary Checkpoint Science, Grade 6 | Pak Fajar | online | 4 | Rp120.000 (diarsipkan) |

Logbook bulan lalu masih menunggu review; tagihan bayaran Pak Mahendra (Rp600.000) baru muncul setelah admin approve.

## Halaman per role

Rute mengikuti nama tabel di database (`courses`, `schedules`, `student-payments`, …), label di layar tetap bahasa Indonesia. Halaman `…/form` tanpa `?id` = buat, dengan `?id=…` = ubah/proses.

**Admin**

| Rute | Isi |
|---|---|
| `/admin/dashboard` | Antrean kerja (bukti bayar menunggu verifikasi, invoice lewat jatuh tempo, logbook menunggu review, les Terlewat, bayaran tutor belum ditransfer) dan profit per kelas per bulan: pendapatan, biaya tutor, margin, tanda final/proyeksi, serta uang masuk bulan itu |
| `/admin/courses`, `/admin/courses/form` | Daftar kelas (tab Aktif/Arsip), buat & ubah kelas dengan penjelasan dampak perubahan tarif/tutor |
| `/admin/student-courses` | Sisa jam semua siswa per kelas, urut dari paling sedikit, dengan status cukup/tidak untuk les berikutnya |
| `/admin/student-payments`, `/admin/student-payments/form?id=…` | Ringkasan tagihan belum dibayar, antrean per status; verifikasi / tolak bukti, tandai Lunas, void, batalkan Lunas |
| `/admin/schedules`, `/admin/schedules/form` | Les semua kelas: Perlu tindakan (Terlewat) / Mendatang / Riwayat; buat les dengan pilihan tutor dan proyeksi peserta; per les: ubah waktu/tutor, ganti tutor, batalkan, tandai terlaksana |
| `/admin/logbooks`, `/admin/logbooks/form?id=…` | Antrean logbook per status; entri, preview bayaran tutor, Approve atau Kembalikan untuk revisi |
| `/admin/tutor-payments`, `/admin/tutor-payments/form` | Tagihan bayaran tutor per status; lunasi beberapa tagihan sekaligus dengan satu bukti transfer, atau batalkan Lunas yang salah tandai |
| `/admin/logs` | Audit log: setiap perubahan data (siapa, kapan, sebelum → sesudah, alasan) |

**Tutor**

| Rute | Isi |
|---|---|
| `/tutor/dashboard` | Les terdekat dengan tombol Mulai/Selesai |
| `/tutor/schedules`, `/tutor/schedules/form`, `/tutor/schedules/cancel?id=…` | Daftar les (Mendatang/Riwayat), buat & ubah les dengan proyeksi peserta, batalkan dengan kategori alasan |
| `/tutor/logbooks`, `/tutor/logbooks/form?id=…` | Isi entri tiap les, submit logbook bulanan, lihat catatan revisi admin |
| `/tutor/tutor-payments` | Bayaran per les dan total, status transfer, bukti transfer |

**Siswa**

| Rute | Isi |
|---|---|
| `/student/dashboard` | Sisa jam per kelas, les berikutnya, peringatan bila jam kurang, tombol Perpanjang |
| `/student/courses`, `/student/student-courses/form?course_id=…` | Katalog kelas, daftar dengan paket 4/8/12/24 jam |
| `/student/schedules` | Jadwal les (Mendatang/Riwayat) dan jam yang terpotong per les |
| `/student/student-payments`, `/student/student-payments/form` | Daftar invoice, unggah bukti bayar, perpanjang paket |
| `/student/logbooks` | Logbook approved dari kelas yang dibayar, beserta catatan pribadi |

## Perintah pengembangan

```bash
npm run lint -- --fix   # gaya kode (props satu per baris, urut abjad)
```
