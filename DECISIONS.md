# Decision log

Jawaban untuk setiap keputusan terbuka di brief, improvement yang kami pilih, dan yang akan dibangun berikutnya. Setiap keputusan ditegakkan di database (constraint, RLS, fungsi aksi, pg_cron), bukan hanya di tampilan; lihat [ARCHITECTURE.md](ARCHITECTURE.md).

---

## Keputusan terbuka

### 1. Bagaimana jumlah invoice dihitung, dan bagaimana jam terpakai dipotong dari paket siswa

**Keputusan**

- Invoice = **jam paket × tarif siswa per jam** kelas saat invoice dibuat. Tarif disalin ke invoice, jadi tidak ikut berubah bila tarif kelas diubah.
- Siswa memilih ukuran paket dari pilihan tetap **4 / 8 / 12 / 24 jam**, sama untuk semua kelas.
- Jam dipotong **saat les selesai**, sebesar durasi terjadwal les, untuk setiap siswa yang sudah membayar sebelum les dimulai, **hadir atau tidak**.
- Les dianggap selesai bila tutor menekan **Selesai**, admin menandai les **terlaksana**, atau sistem menutup otomatis pukul 23.59 WIB les yang sudah dimulai tapi lupa ditutup.
- Bila siswa punya beberapa invoice Lunas, jam dipakai **FIFO** (invoice paling lama dulu). Satu les boleh terbagi ke dua invoice, masing-masing dengan tarifnya.

**Alasan**

- Paket seragam per kelas tidak memberi keuntungan karena siswa grup jarang mulai bersamaan. Pilihan tetap mencegah angka aneh (0,5 jam) dan membuat invoice mudah dibaca.
- Seperti tiket bioskop: kursi siswa terpakai dan tutor tetap mengajar dan dibayar. Memotong per kehadiran butuh fitur absensi yang tidak diminta.
- Memotong saat les selesai (bukan saat logbook di-approve) membuat sisa jam selalu terbaru, tidak telat sebulan.
- FIFO membuat pendapatan per les memakai tarif yang benar-benar dibayar siswa, sehingga perhitungan profit akurat.

**Ditegakkan di:** fungsi `create_student_course` / `create_student_payment` (jam hanya 4/8/12/24, tarif disalin), `finish_schedule` dan `complete_missed_schedule` (pemotongan FIFO dalam satu transaksi), view `get_student_course_hours` (sisa jam dihitung dengan FIFO yang sama).

### 2. Apa yang terjadi pada siswa yang sudah bayar bila admin mengubah tarif, kapasitas, atau tutor kelas

Prinsipnya: **tidak ada perubahan yang berlaku surut.**

| Perubahan | Akibat |
|---|---|
| **Tarif siswa** | Invoice lama, Lunas maupun belum, tetap. Tarif baru hanya untuk invoice berikutnya (termasuk perpanjangan). Siswa tidak pernah ditagih ulang atas harga yang sudah disepakati. |
| **Tarif tutor** | Dikunci per les. Les yang sudah dimulai tetap tarif lama; les yang belum dimulai ikut tarif baru. Bayaran untuk les yang sudah diajar tidak berubah walau logbook baru di-approve akhir bulan. |
| **Kapasitas** | Minimal 2 (kelas grup). Boleh dinaikkan kapan saja; **tidak boleh diturunkan di bawah jumlah siswa terdaftar**. Tidak ada siswa yang dikeluarkan paksa. |
| **Tutor** | Alasan wajib. Les yang sudah dimulai tetap milik tutor lama, termasuk bayarannya. Les yang belum dimulai pindah ke tutor baru; bila jadwal tutor baru bentrok, penggantian ditolak. Tutor baru diberi notifikasi. Siswa tidak terdampak. |

Form ubah kelas menampilkan teks dampak di field tarif dan tutor, jadi admin tahu akibatnya sebelum menyimpan.

**Ditegakkan di:** `update_course` + `validate_course` (kapasitas, tutor aktif), `update_schedules_from_course` (memindahkan les yang belum dimulai), exclusion constraint jadwal tutor, tarif tersimpan di `student_payments.hourly_rate` dan `schedules.tutor_hourly_rate`.

### 3a. Apa yang terjadi bila jam siswa habis

**Keputusan**

- **Tidak ada saldo minus.** Siswa ikut sebuah les hanya bila sisa jamnya ≥ durasi les. Bila kurang, les tetap berjalan untuk siswa lain; siswa itu tidak terhitung peserta dan jamnya tidak dipotong.
- Sisa jam kecil (mis. 0,5 jam) **tidak hangus**; tersimpan dan bergabung dengan paket berikutnya.
- Siswa menekan **Perpanjang**, memilih paket, dan mendapat invoice baru dengan tarif kelas saat itu. Kursinya tetap miliknya selama terdaftar.
- Dashboard siswa menampilkan sisa jam per kelas dan **peringatan** bila tidak cukup untuk les berikutnya.

**Alasan:** tidak ada utang yang harus ditagih belakangan, siswa lain tidak dirugikan, dan siswa tahu kapan harus perpanjang. Opsi "boleh minus sampai −2 jam" kami tolak karena menambah pelacakan utang.

### 3b. Apa yang terjadi bila les dibatalkan setelah dijadwalkan

**Sebelum les dimulai**

- Tutor (untuk kelasnya sendiri) atau admin membatalkan dengan **kategori alasan wajib**: Tutor berhalangan, Kesepakatan kelas, Force majeure, Libur nasional, atau Lainnya (catatan wajib).
- Les tidak dihapus. Statusnya **Dibatalkan** dan siswa tetap melihat alasannya.
- Jam siswa tidak dipotong, tutor tidak dibayar, les tidak masuk logbook, dan slot jadwal kosong lagi.
- Les pengganti cukup dibuat sebagai les baru.

**Les tanpa peserta**

- Les hanya bisa dijadwalkan bila kelas punya minimal satu siswa yang sudah bayar.
- **4 jam sebelum mulai**, sistem (pg_cron) mengecek peserta. Bila tidak ada siswa yang sudah bayar dengan sisa jam cukup, les **dibatalkan otomatis** ("Tidak ada peserta") dan tutor diberi notifikasi.
- Les baru yang dibuat kurang dari 4 jam sebelum mulai ditolak bila pesertanya 0.
- Alasannya: tutor dibayar per les berapa pun jumlah siswanya, jadi les kosong adalah rugi penuh, dan tutor tidak datang sia-sia.

**Setelah les dimulai** (mis. tutor tidak datang)

- Les terkunci saat jam mulai. Hanya **admin**, dengan alasan wajib dan selama logbook bulan itu belum disubmit, bisa:
  - **Batalkan**: jam siswa dikembalikan, tidak ada bayaran.
  - **Ganti tutor**: les tetap terjadi, bayaran dan entri logbook menjadi milik tutor pengganti.
- Les yang tidak pernah dimulai tampil sebagai **Terlewat**. Admin memilih **Tandai terlaksana** atau **Batalkan**, karena sistem tidak bisa membedakan tutor lupa menekan tombol dengan tutor tidak datang.

**Ditegakkan di:** `cancel_schedule`, `start_schedule` (membatalkan les tanpa peserta), `complete_missed_schedule`, `validate_schedule`, cron `cron_cancel_empty_schedules`.

### 4. Apa yang terjadi bila admin menemukan masalah di logbook yang disubmit

**Keputusan**

- Alur status: **Draft → Menunggu review → Approved**. Dari Menunggu review, admin bisa **mengembalikan** → Perlu revisi → tutor submit ulang.
- Admin mengembalikan dengan **catatan wajib**. Catatan tersimpan di riwayat status logbook dan tampil ke tutor.
- **Admin tidak mengedit isi.** Observasi adalah tanggung jawab tutor; tutor yang memperbaiki lalu submit ulang.
- Bila masalahnya les yang sebenarnya tidak terjadi: admin mengembalikan logbook, lalu membatalkan les itu. Entrinya hilang otomatis dan jam siswa kembali.
- Tutor hanya bisa submit setelah **bulan berakhir** (WIB) dan semua les punya entri lengkap (topik, aktivitas, observasi, rekomendasi). Tutor hanya bisa mengedit saat Draft atau Perlu revisi.
- Setelah Approved, logbook **tidak bisa diubah oleh siapa pun**, dan bayaran tutor tetap.
- Setiap perubahan tercatat di `logs` (siapa, kapan, sebelum/sesudah, alasan).

**Alasan:** jelas siapa memegang logbook di setiap tahap, dan logbook yang dibaca orang tua tetap tulisan tutor.

**Ditegakkan di:** `update_logbook_status`, `request_logbook_revision`, `approve_logbook`, policy `can_update_logbook_items`, policy baca siswa (hanya Approved).

### 5. Bagaimana invoice menjadi Paid, siapa yang bisa menandai, dan apakah bisa dibatalkan

**Keputusan**

- **Hanya admin** yang menandai Lunas.
- Siswa **mengunggah bukti transfer** → status **Menunggu verifikasi** dan admin diberi notifikasi. Admin lalu:
  - **memverifikasi** → Lunas, atau
  - **menolak** dengan catatan wajib → kembali Belum dibayar, dan siswa bisa mengunggah ulang.
- Admin juga bisa langsung menandai Lunas tanpa bukti (mis. bayar tunai).
- Saat Lunas dicatat tanggal bayar, metode (transfer/tunai), nomor referensi, bukti, dan admin yang memverifikasi.
- **Bisa dibatalkan, dengan batas:** admin bisa mengembalikan Lunas → Belum dibayar dengan alasan wajib, **hanya bila belum ada jam yang terpakai** dari invoice itu. Bila jam sudah terpakai, tidak bisa; refund berada di luar cakupan versi ini.
- Invoice jatuh tempo 7 hari; lewat itu tampil **Lewat jatuh tempo**. Admin bisa **void** invoice yang belum dibayar dengan alasan. Invoice tidak pernah diedit: koreksi = void + invoice baru. Bila siswa tidak punya invoice Lunas lain di kelas itu, void membatalkan pendaftarannya dan kursinya kosong lagi.
- Bukti bayar disimpan di storage privat, hanya bisa dibuka siswa pemilik dan admin.

**Alasan:** uang adalah tanggung jawab admin. Unggah bukti menggantikan kirim foto lewat WhatsApp. Batas "belum ada jam terpakai" memungkinkan koreksi salah tandai tanpa membuka celah memakai les gratis. Void mencegah invoice tak dibayar mengunci kursi selamanya.

**Ditegakkan di:** `upload_student_payment_proof`, `verify_student_payment`, `reject_student_payment`, `revert_student_payment`, `void_student_payment`; policy storage bucket `documents`.

---

## Improvement

Brief menyebut empat masalah nyata. Kami memilih satu improvement untuk masing-masing, dan memprioritaskan **aturan dan data di database** lebih dulu, supaya angka di setiap halaman berasal dari satu sumber.

### 1. Sisa jam setiap siswa

*Masalah: admin tidak tahu sisa jam tiap siswa.*

- **Yang dibuat:**
  - View `get_student_course_hours`: jam dibeli, terpakai, dan sisa per siswa per kelas. View ini memakai FIFO yang sama dengan pemotongan jam, jadi angka di layar selalu sama dengan yang benar-benar dipotong.
  - Akses per role: admin melihat semua, tutor kelasnya, siswa hanya miliknya.
  - Halaman admin `/admin/student-courses`: semua siswa per kelas, urut dari sisa jam paling sedikit, dengan tanda apakah jamnya cukup untuk les berikutnya.
  - Dashboard siswa menampilkan sisa jam, les berikutnya, dan peringatan bila jam tidak cukup, dengan tombol Perpanjang.
  - **Proyeksi peserta** di form les (admin & tutor): saat membuat atau mengubah les, tampil setiap siswa terdaftar beserta sisa jamnya setelah les-les sebelumnya, dan apakah ia ikut atau jamnya tidak cukup untuk les ini. Les yang berpotensi tanpa peserta langsung terlihat sebelum disimpan.
- **Siapa terbantu:**
  - Admin tahu siapa yang perlu ditagih perpanjangan.
  - Siswa dan orang tua tahu kapan harus perpanjang.
  - Tutor tahu les mana yang berpotensi kosong.
- **Kenapa ini, bukan opsi lain:** sisa jam menentukan siapa ikut les, kapan les dibatalkan otomatis, dan berapa pendapatan. Menghitungnya sekali di database lebih aman daripada rumus terpisah di tiap halaman atau kolom saldo yang bisa tidak sinkron.
- **Yang tidak dikerjakan:**
  - Pengingat otomatis lewat email/WhatsApp; notifikasi cukup di dalam aplikasi.
  - Kolom saldo jam yang disimpan; sisa jam selalu dihitung dari invoice Lunas dan pemotongan.

### 2. Invoice yang belum dibayar

*Masalah: admin tidak tahu invoice mana yang belum dibayar.*

- **Yang dibuat:**
  - Halaman Invoice admin dengan kartu ringkasan: total Rp belum dibayar, jumlah lewat jatuh tempo, jumlah menunggu verifikasi.
  - Tab per status (default: Perlu verifikasi) dan tanda **Lewat jatuh tempo**.
  - Satu halaman proses per invoice: pratinjau bukti, riwayat status, dan aksi sesuai status.
  - Siswa mengunggah bukti sendiri dan melihat alasan bila ditolak.
  - Dashboard admin menampilkan kartu antrean: jumlah bukti bayar menunggu verifikasi, dan jumlah serta nominal invoice lewat jatuh tempo.
- **Siapa terbantu:**
  - Admin melihat antrean kerjanya langsung.
  - Siswa tahu cara membayar tanpa WhatsApp.
- **Kenapa ini, bukan opsi lain:** pembayaran adalah pekerjaan admin yang paling sering dan saat ini dilacak manual. Opsi "admin mengubah status sendiri tanpa bukti" kami tolak karena tidak meninggalkan jejak.
- **Yang tidak dikerjakan:**
  - Payment gateway (brief meminta simulasi).
  - Ekspor CSV.
  - Pengingat jatuh tempo otomatis.

### 3. Profit per kelas

*Masalah: admin tidak tahu apakah sebuah kelas menguntungkan.*

- **Yang dibuat:**
  - Data yang jujur: setiap pemotongan jam menyimpan tarif invoice yang terpakai (`student_schedules`) dan setiap les menyimpan tarif tutornya (`schedules`).
  - Laporan profit per kelas per bulan di dashboard admin (tab per bulan), berisi jumlah les terlaksana dan:
    - Pendapatan = jumlah (jam terpotong × tarif invoice yang terpakai) dari siswa peserta.
    - Biaya = durasi les × tarif tutor les itu.
    - Margin = selisihnya.
  - Angka **final** (logbook sudah approved) dipisah dari **proyeksi** (les selesai tapi logbook belum approved); uang masuk dari invoice Lunas ditampilkan terpisah sebagai info kas.
- **Siapa terbantu:** pemilik dan admin saat memutuskan tarif, kapasitas, atau menutup kelas.
- **Kenapa ini, bukan opsi lain:** menghitung margin dari tarif kelas saat ini akan salah begitu tarif berubah. Dengan menyimpan tarif yang benar-benar terjadi, laporan tetap benar untuk bulan-bulan lalu.
- **Yang tidak dikerjakan:**
  - Biaya lain (ruang, iklan, admin); laporan hanya pendapatan les dikurangi bayaran tutor, sesuai definisi margin di brief.
  - Ekspor laporan ke spreadsheet.

### 4. Bayaran tutor

*Masalah: tutor bertanya setiap bulan berapa bayarannya.*

- **Yang dibuat:**
  - Sebelum approve, admin melihat **preview bayaran** per les (durasi × tarif tutor les itu) dan totalnya di halaman review logbook.
  - Saat logbook di-approve, sistem otomatis membuat **satu tagihan per tutor** (termasuk tutor pengganti) berisi satu baris bayaran per les. Bayaran unik per les, jadi approve ulang tidak menambah bayaran.
  - Halaman tutor `/tutor/tutor-payments`: total bayaran, yang sudah dan belum ditransfer, rincian per les, dan bukti transfer.
  - Halaman admin `/admin/tutor-payments`: tagihan per status; admin memilih beberapa tagihan, mengunggah satu bukti transfer, lalu semuanya langsung Lunas dan tutor diberi notifikasi. Lunas yang salah tandai bisa dibatalkan dengan alasan wajib.
- **Siapa terbantu:**
  - Tutor tidak perlu bertanya lagi.
  - Admin tidak menghitung manual dari logbook.
- **Kenapa ini, bukan opsi lain:** tagihan yang dibuat dari logbook approved mengikuti aturan bayaran di brief secara langsung. Satu tagihan per tutor per logbook membuat logbook yang telat di-approve tetap punya tagihan sendiri.
- **Yang tidak dikerjakan:**
  - Slip PDF dan potongan pajak.
  - Status Void, karena logbook approved tidak bisa diubah sehingga tagihannya juga tetap.

### Pendukung

- **Audit log:** setiap baris yang berubah tercatat otomatis (siapa, kapan, sebelum/sesudah, alasan) dan bisa ditelusuri admin di `/admin/logs`. Menggantikan WhatsApp sebagai jejak keputusan.
- **Catatan pribadi per siswa** di entri logbook: tabel terpisah dengan RLS sehingga hanya siswa itu, tutor les, dan admin yang bisa membacanya; siswa melihatnya di halaman logbook. Isi entri umum tetap sama untuk seluruh kelas.
- **Notifikasi** dibuat otomatis oleh fungsi aksi dan disimpan per penerima (tabel `notifications`) untuk kejadian yang menunggu tindakan: bukti bayar baru, bukti ditolak, les dibatalkan, logbook dikembalikan/di-approve, tagihan tutor Lunas.

---

## Yang akan dibangun berikutnya

- **Kotak notifikasi di aplikasi:** datanya sudah dibuat oleh database untuk setiap kejadian penting; tinggal ditampilkan di header dengan tanda belum dibaca.
- **Form catatan pribadi per siswa** di halaman logbook tutor; tabel dan aturan aksesnya sudah ada.
- **Jadwal berulang:** slot mingguan (mis. "setiap Jumat 19.30–21.00 selama Januari") menghasilkan semua les sekaligus, tiap les tetap dicek bentrok. Semua kelas grup Star Generation memakai slot mingguan tetap, jadi ini yang paling menghemat waktu tutor dan admin.
- **Pindah kelas:** sisa jam dikonversi ke nilai uang (sisa jam × tarif lama) lalu dipakai di kelas baru.
- **Batas perubahan jadwal** (N jam sebelum les) yang bisa diatur admin.
- **Refund** untuk pembayaran yang jamnya sudah terpakai.
- **Pengingat otomatis** lewat email/WhatsApp untuk invoice jatuh tempo dan sisa jam yang menipis.
- Siswa membatalkan sendiri pendaftaran yang belum dibayar.
- Kelas privat (1 siswa) dengan tarif berbeda.
- Tampilan bahasa Inggris.
