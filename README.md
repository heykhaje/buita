# ATTENDIFY v2.0
## Student Attendance Management System

Attendify adalah aplikasi web manajemen absensi perkuliahan berbasis verifikasi Kartu Tanda Mahasiswa (KTM) QR Code dan PIN pribadi enam digit. Dibangun menggunakan React, TypeScript, Vite, Tailwind CSS, dan Supabase PostgreSQL.

---

## 1. Fitur Utama

1. **Autentikasi QR KTM & PIN:**
   - Pemindaian QR Code KTM secara langsung menggunakan kamera browser (kamera belakang pada smartphone).
   - Pengenalan format QR fleksibel: URL, teks mentah, JSON, atau delimiter.
   - Verifikasi hash SHA-256 di backend / Supabase Edge Functions (tidak pernah menyimpan payload mentah atau PIN).
   - Proteksi brute force PIN (maksimal 5 kesalahan per 15 menit).

2. **Manajemen Mahasiswa & Data Awal:**
   - 29 data mahasiswa awal terdaftar sesuai daftar UTS (dengan NIM unik 12 digit).
   - Registrasi KTM massal otomatis: satu klik untuk semua mahasiswa yang belum terdaftar (payload QR = NIM, PIN awal `123123`), dan mahasiswa baru otomatis langsung terdaftar saat ditambahkan.
   - Fitur Registrasi, Registrasi Ulang, dan Deaktivasi QR KTM.
   - Reset PIN pribadi mahasiswa.

3. **Manajemen Perkuliahan & Absensi:**
   - Pengelolaan mata kuliah, kelas, semester, dan dosen pengampu.
   - Pembuatan sesi absensi perkuliahan per tanggal dan topik.
   - Pencatatan kehadiran real-time: Hadir (Present), Izin (Permission), Sakit (Sick), dan Alfa (Absent).
   - Riwayat absensi lengkap dengan filter mata kuliah, status, tanggal, dan nama mahasiswa.

4. **Analisis & Statistik Kehadiran:**
   - Penghitungan persentase kehadiran: `(Jumlah Hadir / Total Pertemuan) × 100%`.
   - Ringkasan statistik dan distribusi kehadiran mahasiswa.
   - Dasbor khusus berdasarkan peran: Administrator, Dosen, dan Mahasiswa.

---

## 2. Implementasi 4 Konsep Wajib UTS

| No | Konsep UTS | Lokasi Implementasi & Keterangan |
|---:|---|---|
| 1 | **Bubble Sort Manual** | `src/utils/bubbleSort.ts`<br>Mengimplementasikan nested loop manual dengan perbandingan elemen berdampingan dan pertukaran posisi tanpa menggunakan `Array.sort()`. Digunakan untuk pengurutan NIM (asc/desc), Nama (A-Z/Z-A), dan Persentase Kehadiran. Menyajikan metrik jumlah perbandingan (*comparisons*), pertukaran (*swaps*), dan lintasan (*passes*). |
| 2 | **Try Exception Handling** | `src/utils/errorHandler.ts`<br>Seluruh pemanggilan database, akses kamera pemindai, hashing kriptografi, dan parsing data dilindungi oleh blok `try-catch` terstruktur. Pesan kesalahan diterjemahkan ke bahasa Indonesia yang ramah pengguna tanpa membocorkan rincian sistem. |
| 3 | **Regex Validation** | `src/utils/validation.ts`<br>• NIM 12 digit: `/^[0-9]{12}$/`<br>• PIN 6 digit: `/^[0-9]{6}$/`<br>• Email: `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`<br>• Nama: `/^[A-Za-z\s.'-]+$/`<br>• Kode Matkul: `/^[A-Z0-9-]{3,16}$/` |
| 4 | **Fungsi Terpisah & Modular** | `src/services/attendifyService.ts`<br>Fungsi modular terpisah dengan dokumentasi JSDoc lengkap (`fetchStudents`, `addStudent`, `registerKtmQr`, `verifyKtmQr`, `verifyStudentPin`, `createAttendance`, `computeStudentStats`, dll). |

---

## 3. Struktur Direktori Proyek

```
buita/
├── supabase/
│   ├── migrations/
│   │   ├── 20261212000001_attendify_schema.sql  # Schema PostgreSQL + RLS + GRANT
│   │   └── 20261212000002_verify_qr_pin_rpc.sql # RPC verifikasi QR + PIN
│   ├── seed.sql                                  # 29 Mahasiswa awal (Idempotent)
│   └── functions/
│       └── verify-qr-pin/                        # Supabase Edge Function
├── src/
│   ├── components/       # AppShell, KtmQrScanner, BrandMark
│   ├── data/             # 29 Initial students seed data
│   ├── pages/            # Login, Dashboard, Students, Student Detail, Lecturers,
│   │                     # QR, Courses, Attendance, History, Stats, Profile, Settings
│   ├── services/         # Supabase client & attendify service functions
│   ├── styles/           # Hallmark tokens, base, cotton/felt SVG, app.css
│   ├── types/            # TypeScript interfaces & types
│   ├── utils/            # Bubble Sort, Regex validation, Try-Catch handler, QR parser
│   ├── App.tsx           # Router & central application state
│   └── main.tsx          # React root entrypoint
├── .env.example
├── PRD.md
├── package.json
└── vite.config.ts
```

---

## 4. Panduan Menjalankan Aplikasi

### A. Persiapan Lingkungan
Pastikan Node.js (>= 18) telah terpasang di komputer Anda.

```bash
# Pasang dependensi
npm install
```

### B. Menjalankan Server Development
```bash
npm run dev
```
Buka browser pada alamat `http://localhost:5173`.

### C. Menghubungkan Supabase (Opsional / Produksi)
1. Buat project baru pada [Supabase](https://supabase.com).
2. Buka menu **SQL Editor** pada dashboard Supabase.
3. Jalankan berurutan di SQL Editor:
   - `supabase/migrations/20261212000001_attendify_schema.sql` (skema + RLS + GRANT)
   - `supabase/migrations/20261212000002_verify_qr_pin_rpc.sql` (RPC verifikasi QR + PIN)
4. Jalankan isi file `supabase/seed.sql` untuk memasukkan 29 data mahasiswa awal.
5. Salin Project URL dan Anon Key ke file `.env`:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```
6. Pastikan **blok GRANT** pada bagian akhir migrasi skema sudah ikut tereksekusi. Tanpa ini role `authenticated` gagal membaca tabel (`42501 permission denied`).
7. Aktifkan **Anonymous sign-ins** (Authentication → Sign In / Providers → Anonymous) agar mahasiswa dapat login QR + PIN dan membaca datanya sendiri.
8. Verifikasi mahasiswa dilakukan oleh RPC `verify_qr_pin` (migrasi #2), jadi Edge Function tidak wajib di-deploy. Folder `supabase/functions/verify-qr-pin` disimpan sebagai alternatif.
9. Bila kredensial Supabase belum diisi, aplikasi **otomatis berjalan dalam mode penyimpanan lokal yang telah memuat 29 data mahasiswa secara lengkap**.

### D. Mengakses dari HP saat Development
```bash
npm run dev:host
```
Lalu buka `http://<IP-LAN-laptop>:5173` di HP (Wi-Fi sama) dan izinkan Node.js pada Windows Firewall. Catatan: kamera hanya aktif pada **HTTPS atau localhost**; akses lewat IP `http://` tidak bisa memakai kamera (gunakan kolom payload manual). Untuk menguji kamera di HP tanpa deploy, buat tunnel HTTPS:
```bash
npx cloudflared tunnel --url http://localhost:5173
```

---

## 5. Akun Pengujian Cepat

- **Administrator:** `admin@attendify.example.com` (Pilih tab *Admin & Dosen* di halaman masuk)
- **Dosen:** `dosen@attendify.example.com` (Pilih tab *Admin & Dosen* di halaman masuk)
- **Mahasiswa:** Masuk via tab *Masuk QR KTM* menggunakan kamera atau tempelkan payload QR KTM yang telah diregistrasikan oleh administrator.
