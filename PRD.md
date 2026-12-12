# PRODUCT REQUIREMENTS DOCUMENT (PRD)
# ATTENDIFY
## Student Attendance Management System

**Version:** 2.0  
**Platform:** Responsive Web Application  
**Database:** Supabase PostgreSQL  
**Development Environment:** OpenCode / Antigravity  
**Project Type:** Academic UTS Project

---

# 1. PROJECT OVERVIEW

Attendify adalah aplikasi website untuk mengelola data mahasiswa dan absensi perkuliahan.

Aplikasi menyediakan fitur login menggunakan QR Code pada KTM mahasiswa. Mahasiswa dapat dikenali melalui QR KTM yang dipindai menggunakan kamera perangkat.

Dosen dan administrator dapat mengelola data mahasiswa, mata kuliah, sesi perkuliahan, dan kehadiran.

Seluruh data tersimpan secara online menggunakan Supabase.

### 1.1 Project Objectives

1. Mempermudah pencatatan absensi mahasiswa.
2. Menggunakan QR Code KTM sebagai metode identifikasi dan login mahasiswa.
3. Menyediakan pengelolaan data mahasiswa.
4. Menyediakan pengelolaan mata kuliah dan sesi perkuliahan.
5. Mengimplementasikan Bubble Sort secara manual.
6. Mengimplementasikan Try Catch untuk menangani kesalahan.
7. Mengimplementasikan Regex untuk validasi data.
8. Menggunakan fungsi terpisah dan dokumentasi kode.
9. Menyediakan statistik kehadiran mahasiswa secara real-time.

# 2. TECHNOLOGY STACK

### Frontend
- React.js
- TypeScript
- Vite
- Tailwind CSS
- Lucide React
- html5-qrcode untuk pemindaian QR KTM.

### Backend
- Supabase Authentication
- Supabase PostgreSQL
- Supabase Edge Functions
- Supabase Row Level Security (RLS)

### Tools
- OpenCode
- Git
- GitHub
- Visual Studio Code

# 3. USER ROLES

### 3.1 Administrator

Administrator memiliki akses:
- Mengelola data mahasiswa.
- Mengelola akun pengguna.
- Mengelola data dosen.
- Mengelola mata kuliah.
- Mengelola kelas.
- Melihat seluruh riwayat absensi.
- Mengelola registrasi QR KTM.
- Melihat statistik seluruh mahasiswa.

### 3.2 Dosen

Dosen memiliki akses:
- Melihat daftar mahasiswa.
- Mengelola mata kuliah yang ditugaskan.
- Membuat sesi absensi.
- Mencatat kehadiran mahasiswa.
- Mengubah status absensi sesuai kewenangan.
- Melihat riwayat absensi.
- Melihat statistik kehadiran.

### 3.3 Mahasiswa

Mahasiswa memiliki akses:
- Login menggunakan QR KTM.
- Melihat profil pribadi.
- Melihat riwayat absensi.
- Melihat persentase kehadiran.
- Melihat mata kuliah.
- Melihat status hadir, izin, sakit, dan alfa.

Mahasiswa tidak boleh mengubah data absensinya sendiri.

# 4. QR KTM AUTHENTICATION SYSTEM

Fitur ini menjadi salah satu fitur utama Attendify.

## 4.1 Login menggunakan QR KTM

Sediakan halaman login dengan tampilan sederhana.

Tampilan terdiri dari:
- Logo Attendify.
- Judul Welcome to Attendify.
- Tombol Scan KTM.
- Area kamera scanner.
- Instruksi pemindaian.
- Alternatif login untuk administrator dan dosen.

### User Flow

1. Mahasiswa membuka halaman Attendify.
2. Mahasiswa memilih tombol Scan KTM.
3. Browser meminta izin akses kamera.
4. Mahasiswa mengarahkan kamera ke QR Code pada KTM.
5. Sistem membaca isi QR.
6. Sistem mengirim hasil pembacaan ke proses verifikasi backend.
7. Sistem mencocokkan QR dengan data mahasiswa yang sudah terdaftar.
8. Jika valid, mahasiswa diminta memasukkan PIN pribadi.
9. Sistem memverifikasi PIN.
10. Supabase Authentication membuat sesi login.
11. Mahasiswa diarahkan ke Student Dashboard.

Jika QR tidak ditemukan, sistem menampilkan pesan:

"QR KTM tidak terdaftar. Silakan hubungi administrator."

Jika PIN salah:

"PIN yang Anda masukkan tidak sesuai."

Jika kamera tidak tersedia:

"Kamera tidak dapat diakses. Periksa izin kamera browser Anda."

## 4.2 QR Code Registration

Jangan membuat QR Code palsu untuk menggantikan QR KTM asli.

Sediakan fitur registrasi QR KTM oleh administrator.

Proses registrasi:

1. Administrator membuka detail mahasiswa.
2. Administrator memilih Register KTM.
3. QR KTM mahasiswa dipindai.
4. Sistem membaca payload QR.
5. Sistem menghubungkan hasil pembacaan dengan NIM mahasiswa.
6. Sistem menyimpan identitas QR dalam bentuk hash.
7. Status registrasi berubah menjadi Registered.

Setiap mahasiswa hanya boleh memiliki satu QR KTM aktif.

Sediakan fitur:
- Register QR.
- Re-register QR.
- Deactivate QR.
- Lihat status QR.
- Reset PIN mahasiswa.

## 4.3 QR Security

Ketentuan keamanan:

- Jangan menyimpan payload QR asli dalam bentuk teks biasa.
- Simpan hash dari payload QR.
- Verifikasi QR melalui backend atau Supabase Edge Function.
- Jangan memberikan akses hanya berdasarkan NIM yang diketik.
- Gunakan PIN pribadi sebagai verifikasi tambahan.
- Batasi percobaan PIN.
- Tambahkan rate limiting.
- Gunakan HTTPS.
- Jangan menampilkan PIN dalam log.
- Jangan menempatkan Supabase Service Role Key di frontend.

QR KTM bersifat statis dan dapat disalin. Karena itu, QR harus diperlakukan sebagai identitas kartu, bukan satu-satunya bukti autentikasi.

### 4.4 QR Payload Compatibility

Format QR KTM bisa berbeda-beda.

Implementasi harus:
- Membaca QR berupa teks.
- Mendukung QR berupa URL.
- Menangani payload yang memiliki format khusus.
- Menyediakan konfigurasi parser QR.
- Menyediakan pemetaan QR ke NIM melalui administrator.

Jangan mengasumsikan bahwa seluruh QR KTM berisi NIM secara langsung.

Buat konfigurasi parser yang dapat disesuaikan setelah sampel QR KTM asli tersedia.

# 5. DATABASE DESIGN (SUPABASE)

Gunakan Supabase PostgreSQL.

Seluruh tabel harus memiliki relasi yang benar, foreign key, unique constraint, dan RLS.

## 5.1 Table: profiles

Menyimpan identitas akun pengguna.

Kolom:
- id: UUID, Primary Key, referensi auth.users.
- full_name: TEXT.
- email: TEXT.
- role: TEXT.
- created_at: TIMESTAMPTZ.

Role:
- admin.
- lecturer.
- student.

## 5.2 Table: students

Menyimpan data mahasiswa.

Kolom:
- id: UUID, Primary Key.
- nim: VARCHAR(12), Unique, Not Null.
- full_name: TEXT, Not Null.
- email: TEXT, Nullable.
- study_program: TEXT, Nullable.
- class_name: TEXT, Nullable.
- qr_code_hash: TEXT, Nullable, Unique.
- qr_registered_at: TIMESTAMPTZ, Nullable.
- pin_hash: TEXT, Nullable.
- is_active: BOOLEAN, Default True.
- created_at: TIMESTAMPTZ.
- updated_at: TIMESTAMPTZ.

Catatan:
- NIM menjadi identitas unik mahasiswa.
- qr_code_hash menyimpan hash hasil pembacaan QR KTM.
- pin_hash menyimpan hash PIN, bukan PIN asli.
- Mahasiswa yang belum melakukan registrasi QR tetap dapat tersimpan dalam database.
- Email, program studi, dan kelas dapat dilengkapi administrator.

## 5.3 Table: courses

Kolom:
- id: UUID, Primary Key.
- course_code: VARCHAR.
- course_name: TEXT.
- lecturer_id: UUID, Foreign Key.
- class_name: TEXT.
- semester: INTEGER.
- created_at: TIMESTAMPTZ.

## 5.4 Table: attendance_sessions

Kolom:
- id: UUID, Primary Key.
- course_id: UUID, Foreign Key.
- session_number: INTEGER.
- attendance_date: DATE.
- topic: TEXT.
- created_by: UUID, Foreign Key.
- created_at: TIMESTAMPTZ.

## 5.5 Table: attendance_records

Kolom:
- id: UUID, Primary Key.
- session_id: UUID, Foreign Key.
- student_id: UUID, Foreign Key.
- status: TEXT.
- recorded_at: TIMESTAMPTZ.
- updated_at: TIMESTAMPTZ.

Status:
- present.
- permission.
- sick.
- absent.

Tambahkan unique constraint untuk kombinasi session_id dan student_id.

## 5.6 Table: qr_login_attempts

Menyimpan informasi percobaan autentikasi QR.

Kolom:
- id: UUID, Primary Key.
- student_id: UUID, Nullable.
- success: BOOLEAN.
- attempted_at: TIMESTAMPTZ.
- failure_reason: TEXT, Nullable.

Jangan menyimpan payload QR asli atau PIN dalam tabel ini.

Batasi akses tabel ini hanya untuk proses backend dan administrator yang berwenang.

## 5.7 Database Relationships

- profiles terhubung dengan students berdasarkan akun pengguna.
- profiles terhubung dengan courses melalui lecturer_id.
- courses memiliki banyak attendance_sessions.
- attendance_sessions memiliki banyak attendance_records.
- students memiliki banyak attendance_records.
- students memiliki informasi QR KTM melalui qr_code_hash.

Gunakan Foreign Key dan kebijakan ON DELETE yang sesuai.

# 6. INITIAL STUDENT DATA

Masukkan 29 mahasiswa berikut sebagai data awal database Supabase.

Data ini wajib dimasukkan ke tabel students melalui seed SQL.

Jangan meminta administrator memasukkan data ini satu per satu.

| No. | Nama Mahasiswa | NIM |
|---:|---|---|
| 1 | Arya Putra Sadewa | 251011400109 |
| 2 | Muhammad Sulta Hafiz | 251011401560 |
| 3 | Ahmad Rifaldo | 251011400095 |
| 4 | Rohmat Fajaruddin | 251011401267 |
| 5 | Gerry Yan | 251011400106 |
| 6 | Ulul Azmi | 251011400118 |
| 7 | Damar Alamsyah | 251011401274 |
| 8 | Adji Prasetyo | 251011400124 |
| 9 | Aisyah Alya Khumaira | 251011400120 |
| 10 | Tiara Ajeng Rachmawati Andryana | 251011400145 |
| 11 | Muhammad Alamsyah | 251011400108 |
| 12 | Arjuna Islami Putra | 251011401986 |
| 13 | Rakan Daffa Syadat | 251011400130 |
| 14 | Muhammad Rizqi Pratama | 251011401276 |
| 15 | Muhamad Fadel Annasyeh | 251011401687 |
| 16 | Affan Shuja | 221011403065 |
| 17 | Satrio Pambudi Sadewo | 251011400133 |
| 18 | Jaysen Syahputra Tibgsantoso | 251011401268 |
| 19 | Wikall Yurendy Pratama | 251011402533 |
| 20 | Kelvin Almustawa | 251011400104 |
| 21 | Nesya Lestari Handayani | 251011401266 |
| 22 | Ani Geatri | 251011400119 |
| 23 | Muhammad Afriansyah | 251011400245 |
| 24 | Muhamad Tirta Febi Fadilah | 251011401575 |
| 25 | Tiara | 251011401402 |
| 26 | Maya Evi Apriliya | 251011402050 |
| 27 | Eri Java Aryanto | 251011400135 |
| 28 | Muhamad Az Zahari | 251011401406 |
| 29 | Arjuna Zaidan Zidna Fann | 251011400701 |

### 6.1 Initial Data Rules

- Total data awal harus tepat 29 mahasiswa.
- Jangan mengubah NIM.
- Pastikan seluruh NIM unik.
- Gunakan nama sesuai daftar.
- Jangan membuat email mahasiswa secara sembarangan.
- Jangan membuat payload QR palsu.
- Jangan membuat PIN default yang sama untuk semua mahasiswa.
- qr_code_hash dan pin_hash harus NULL sampai proses registrasi selesai.
- study_program dan class_name boleh NULL sampai administrator melengkapinya.
- Data awal harus dapat di-seed ulang tanpa menghasilkan duplikasi.

Buat file:

`supabase/seed.sql`

Gunakan INSERT ... ON CONFLICT (nim) DO UPDATE untuk menjaga proses seed tetap idempotent.

## 6.2 SQL Seed Data

Gunakan SQL berikut sebagai seed awal:

```sql
INSERT INTO public.students
    (nim, full_name, is_active)
VALUES
    ('251011400109', 'Arya Putra Sadewa', true),
    ('251011401560', 'Muhammad Sulta Hafiz', true),
    ('251011400095', 'Ahmad Rifaldo', true),
    ('251011401267', 'Rohmat Fajaruddin', true),
    ('251011400106', 'Gerry Yan', true),
    ('251011400118', 'Ulul Azmi', true),
    ('251011401274', 'Damar Alamsyah', true),
    ('251011400124', 'Adji Prasetyo', true),
    ('251011400120', 'Aisyah Alya Khumaira', true),
    ('251011400145', 'Tiara Ajeng Rachmawati Andryana', true),
    ('251011400108', 'Muhammad Alamsyah', true),
    ('251011401986', 'Arjuna Islami Putra', true),
    ('251011400130', 'Rakan Daffa Syadat', true),
    ('251011401276', 'Muhammad Rizqi Pratama', true),
    ('251011401687', 'Muhamad Fadel Annasyeh', true),
    ('221011403065', 'Affan Shuja', true),
    ('251011400133', 'Satrio Pambudi Sadewo', true),
    ('251011401268', 'Jaysen Syahputra Tibgsantoso', true),
    ('251011402533', 'Wikall Yurendy Pratama', true),
    ('251011400104', 'Kelvin Almustawa', true),
    ('251011401266', 'Nesya Lestari Handayani', true),
    ('251011400119', 'Ani Geatri', true),
    ('251011400245', 'Muhammad Afriansyah', true),
    ('251011401575', 'Muhamad Tirta Febi Fadilah', true),
    ('251011401402', 'Tiara', true),
    ('251011402050', 'Maya Evi Apriliya', true),
    ('251011400135', 'Eri Java Aryanto', true),
    ('251011401406', 'Muhamad Az Zahari', true),
    ('251011400701', 'Arjuna Zaidan Zidna Fann', true)
ON CONFLICT (nim)
DO UPDATE SET
    full_name = EXCLUDED.full_name,
    is_active = EXCLUDED.is_active,
    updated_at = NOW();
```

# 7. CORE APPLICATION FEATURES

## 7.1 Dashboard

Tampilkan:
- Total mahasiswa.
- Total dosen.
- Total mata kuliah.
- Total sesi perkuliahan.
- Jumlah hadir.
- Jumlah izin.
- Jumlah sakit.
- Jumlah alfa.
- Grafik statistik kehadiran.
- Aktivitas absensi terbaru.

Dashboard harus menampilkan data aktual dari Supabase.

## 7.2 Student Management

Fitur:
- Melihat seluruh mahasiswa.
- Menambahkan mahasiswa.
- Mengedit data mahasiswa.
- Menghapus atau menonaktifkan mahasiswa.
- Mencari berdasarkan nama dan NIM.
- Mengurutkan mahasiswa menggunakan Bubble Sort.
- Melihat status registrasi QR KTM.

Sediakan tombol Register KTM pada setiap detail mahasiswa.

## 7.3 Course Management

Fitur:
- Menambahkan mata kuliah.
- Mengedit mata kuliah.
- Menghapus mata kuliah.
- Menentukan dosen pengampu.
- Menentukan kelas dan semester.

## 7.4 Attendance Management

Fitur:
- Membuat sesi absensi.
- Memilih mata kuliah.
- Menampilkan daftar mahasiswa.
- Mencatat status kehadiran.
- Mengubah status kehadiran sesuai kewenangan.
- Mencari mahasiswa.
- Memfilter berdasarkan tanggal.
- Melihat riwayat absensi.

Status:
- Hadir.
- Izin.
- Sakit.
- Alfa.

## 7.5 Attendance Statistics

Tampilkan:
- Total pertemuan.
- Jumlah hadir.
- Jumlah izin.
- Jumlah sakit.
- Jumlah alfa.
- Persentase kehadiran.

Rumus:

Persentase Kehadiran = (Jumlah Hadir / Total Pertemuan) × 100%

Mahasiswa dapat melihat statistik miliknya sendiri.

## 7.6 Search, Filter & Sorting

Search:
- Nama mahasiswa.
- NIM mahasiswa.

Filter:
- Mata kuliah.
- Tanggal.
- Status absensi.
- Kelas.

Sorting:
- NIM ascending.
- NIM descending.
- Nama A-Z.
- Nama Z-A.
- Persentase kehadiran tertinggi.
- Persentase kehadiran terendah.

Bubble Sort harus digunakan untuk proses pengurutan utama.

# 8. IMPLEMENTASI 4 KONSEP WAJIB UTS

## 8.1 Bubble Sort

Implementasikan Bubble Sort secara manual.

Gunakan untuk:
- Mengurutkan mahasiswa berdasarkan NIM.
- Mengurutkan mahasiswa berdasarkan nama.
- Mengurutkan statistik kehadiran.

Ketentuan:
- Menggunakan nested loop.
- Membandingkan elemen berdekatan.
- Melakukan pertukaran posisi.
- Mendukung ascending dan descending.
- Tidak menggunakan Array.sort() sebagai pengganti Bubble Sort.

## 8.2 Try Exception

Gunakan Try Catch pada:
- Login QR KTM.
- Validasi PIN.
- Penambahan mahasiswa.
- Pengubahan mahasiswa.
- Penghapusan mahasiswa.
- Penyimpanan absensi.
- Pengambilan data Supabase.
- Pemrosesan statistik.

Tampilkan error message yang jelas dan mudah dipahami.

Jangan mengabaikan error menggunakan catch kosong.

## 8.3 Regex Validation

Gunakan Regex untuk validasi NIM, email, nama, dan PIN.

Contoh:

NIM:

`/^[0-9]{12}$/`

Email:

`/^[^\s@]+@[^\s@]+\.[^\s@]+$/`

Nama:

`/^[A-Za-z\s.'-]+$/`

PIN enam digit:

`/^[0-9]{6}$/`

Catatan: Validasi panjang NIM harus konsisten dengan data mahasiswa. Gunakan validasi tambahan untuk memeriksa apakah NIM benar-benar terdaftar.

## 8.4 Modular Functions

Pisahkan setiap fitur menjadi fungsi tersendiri.

Contoh:

- validateNim()
- validateEmail()
- validatePin()
- validateStudentData()
- addStudent()
- updateStudent()
- deleteStudent()
- bubbleSortStudents()
- scanKtmQr()
- parseKtmPayload()
- verifyKtmQr()
- registerKtmQr()
- verifyStudentPin()
- createAttendance()
- updateAttendance()
- calculateAttendancePercentage()
- fetchAttendance()
- handleDatabaseError()

Gunakan TypeScript interfaces dan types.

Dokumentasikan fungsi penting dengan komentar yang menjelaskan tujuan, parameter, dan nilai kembalian.

# 9. UI/UX DESIGN GUIDELINES

## 9.1 Design Direction

Tema: Simple, Minimalist, Modern, Aesthetic.

Referensi karakter desain:
- Clean dashboard.
- Minimalist SaaS.
- Spacious layout.
- Soft neutral background.
- Subtle borders.
- Rounded corners.
- Consistent spacing.
- Clear typography.

Hindari:
- Gradient berlebihan.
- Glassmorphism berlebihan.
- Animasi yang tidak diperlukan.
- Terlalu banyak warna.
- Komponen dekoratif yang mengganggu.

## 9.2 Color Palette

- Primary: #4F46E5
- Secondary: #818CF8
- Background: #F8FAFC
- Surface: #FFFFFF
- Text Primary: #1E293B
- Text Secondary: #64748B
- Success: #16A34A
- Warning: #F59E0B
- Danger: #DC2626
- Border: #E2E8F0

## 9.3 Typography

Gunakan Inter atau Plus Jakarta Sans.

- Heading: 600-700.
- Body: 400.
- Label: 500.
- Metadata: 400.

## 9.4 Layout

Desktop:
- Sidebar navigation.
- Top header.
- Main content.
- Dashboard cards.
- Data tables.

Mobile:
- Responsive navigation.
- Mobile-friendly cards.
- QR scanner menggunakan kamera belakang jika tersedia.
- Form yang mudah digunakan.
- Tabel yang dapat beradaptasi dengan layar kecil.

## 9.5 Main Navigation

Administrator:
1. Dashboard.
2. Data Mahasiswa.
3. Data Dosen.
4. Mata Kuliah.
5. Absensi.
6. Statistik.
7. Pengaturan.

Dosen:
1. Dashboard.
2. Mahasiswa.
3. Mata Kuliah.
4. Absensi.
5. Statistik.

Mahasiswa:
1. Dashboard.
2. Riwayat Absensi.
3. Statistik Kehadiran.
4. Profil.

# 10. APPLICATION PAGES

Buat halaman berikut:

1. Login Page.
2. QR Scanner Page.
3. PIN Verification Page.
4. Admin Dashboard.
5. Lecturer Dashboard.
6. Student Dashboard.
7. Student Management Page.
8. Student Detail Page.
9. KTM QR Registration Page.
10. Course Management Page.
11. Attendance Session Page.
12. Attendance Input Page.
13. Attendance History Page.
14. Attendance Statistics Page.
15. Student Profile Page.
16. Settings Page.

# 11. NON-FUNCTIONAL REQUIREMENTS

- Website responsif.
- Data tersimpan di Supabase.
- Menggunakan Supabase Authentication.
- Menggunakan RLS.
- Tidak mengekspos Service Role Key.
- Semua input memiliki validasi.
- QR KTM diverifikasi melalui backend.
- Error ditampilkan dengan jelas.
- Database memiliki relasi yang konsisten.
- Tidak boleh ada data mahasiswa duplikat.
- Menggunakan environment variables.
- Kode mudah dibaca dan dikembangkan.

# 12. ACCEPTANCE CRITERIA

Project dinyatakan berhasil apabila:

1. Website dapat dijalankan.
2. Login administrator dan dosen berfungsi.
3. Mahasiswa dapat melakukan login menggunakan QR KTM terdaftar dan PIN.
4. Kamera dapat membaca QR KTM.
5. Sistem dapat mengenali NIM mahasiswa.
6. Sistem dapat menolak QR yang tidak terdaftar.
7. Sistem dapat mengelola registrasi QR KTM.
8. Terdapat 29 mahasiswa pada database awal.
9. Seluruh NIM tersimpan tanpa duplikasi.
10. Admin dapat mengelola mahasiswa.
11. Dosen dapat mencatat absensi.
12. Mahasiswa dapat melihat riwayat absensi.
13. Dashboard menampilkan statistik aktual.
14. Bubble Sort berjalan secara manual.
15. Try Catch menangani kesalahan.
16. Regex memvalidasi input.
17. Fungsi utama terpisah.
18. Kode memiliki dokumentasi.
19. RLS membatasi akses berdasarkan role.
20. Website berjalan pada desktop dan smartphone.

# 13. DEVELOPMENT ROADMAP

### Phase 1: Project Foundation
- Setup React + TypeScript + Vite.
- Setup Tailwind CSS.
- Setup Supabase.
- Membuat database schema.
- Membuat migration.
- Menjalankan seed.sql.
- Memastikan 29 mahasiswa berhasil masuk database.

### Phase 2: Authentication
- Setup Supabase Authentication.
- Login administrator.
- Login dosen.
- Implementasi QR Scanner.
- Implementasi parser QR KTM.
- Implementasi verifikasi QR.
- Implementasi PIN mahasiswa.
- Role-based routing.

### Phase 3: Main Features
- Dashboard.
- Student Management.
- Course Management.
- Attendance Management.
- Attendance History.
- Attendance Statistics.

### Phase 4: Academic Requirements
- Implementasi Bubble Sort.
- Implementasi Try Catch.
- Implementasi Regex.
- Modular Functions.
- Code Documentation.

### Phase 5: UI Polish & Testing
- Responsive design.
- Error handling.
- Loading states.
- Empty states.
- Database testing.
- QR scanner testing.
- RLS testing.
- Final bug fixing.

# 14. INSTRUCTIONS FOR OPENCODE

Ikuti instruksi berikut saat mengerjakan project.

1. Baca seluruh PRD sebelum menulis kode.
2. Periksa struktur project yang sudah ada sebelum melakukan perubahan.
3. Jangan menghapus konfigurasi atau file penting yang sudah tersedia.
4. Buat struktur folder yang modular.
5. Implementasikan database schema melalui Supabase migrations.
6. Masukkan 29 mahasiswa melalui seed.sql.
7. Pastikan proses seed dapat dijalankan berulang kali tanpa duplikasi.
8. Jangan mengarang data QR KTM. Tunggu payload QR asli untuk pengujian integrasi.
9. Siapkan QR parser agar mudah disesuaikan.
10. Implementasikan autentikasi QR dengan verifikasi PIN.
11. Jangan membuat fitur hanya berupa tampilan dummy.
12. Hubungkan semua fitur utama dengan Supabase.
13. Terapkan RLS untuk semua tabel yang memiliki data privat.
14. Jangan menggunakan service role key pada frontend.
15. Implementasikan Bubble Sort manual.
16. Implementasikan Regex dan Try Catch secara nyata.
17. Pisahkan fungsi berdasarkan tanggung jawab.
18. Dokumentasikan bagian kode yang penting.
19. Uji setiap fitur setelah implementasi.
20. Jangan menyatakan fitur selesai jika belum diuji.

Kerjakan secara bertahap. Pastikan setiap phase berjalan sebelum melanjutkan ke phase berikutnya.

Jika Supabase credentials belum tersedia, siapkan konfigurasi environment dan dokumentasikan variabel yang diperlukan. Jangan mengarang kredensial.

# 15. FINAL PROJECT DELIVERABLES

OpenCode harus menghasilkan:

- Source code frontend.
- Supabase database migrations.
- Supabase seed.sql berisi 29 mahasiswa.
- Supabase Edge Functions untuk verifikasi QR jika diperlukan.
- Authentication system.
- QR KTM scanner.
- Admin dashboard.
- Lecturer dashboard.
- Student dashboard.
- Attendance management.
- Attendance statistics.
- Implementasi empat konsep UTS.
- File dokumentasi README.md.
- File .env.example.
- Petunjuk instalasi dan konfigurasi Supabase.

## FINAL PROJECT GOAL

Attendify harus menjadi aplikasi manajemen absensi mahasiswa yang berfungsi secara nyata, menggunakan QR KTM sebagai metode login mahasiswa, memiliki database Supabase dengan 29 data awal, serta menerapkan empat konsep utama UTS.

Prioritaskan fungsionalitas, keamanan, struktur kode, kemudahan penggunaan, dan desain yang simple serta aesthetic.