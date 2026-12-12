import {
  AttendanceRecord,
  AttendanceSession,
  AttendanceStatus,
  Course,
  Profile,
  QrLoginAttempt,
  QrParserConfig,
  Student,
  StudentAttendanceStats
} from '../types/attendify';
import { INITIAL_COURSES, INITIAL_PROFILES, INITIAL_STUDENTS } from '../data/initialStudents';
import { isSupabaseConfigured, supabase } from './supabaseClient';
import { AppError, handleDatabaseError } from '../utils/errorHandler';
import { DEFAULT_QR_PARSER_CONFIG, hashQrPayload, hashStudentPin } from '../utils/qrParser';
import { validateCourseCode, validatePin, validateStudentData } from '../utils/validation';

const STORAGE_KEY = 'attendify_store_v2';

interface LocalStore {
  students: Student[];
  profiles: Profile[];
  courses: Course[];
  sessions: AttendanceSession[];
  records: AttendanceRecord[];
  qrAttempts: QrLoginAttempt[];
  qrParserConfig: QrParserConfig;
}

function createInitialStore(): LocalStore {
  return {
    students: INITIAL_STUDENTS,
    profiles: INITIAL_PROFILES,
    courses: INITIAL_COURSES,
    sessions: [],
    records: [],
    qrAttempts: [],
    qrParserConfig: DEFAULT_QR_PARSER_CONFIG
  };
}

function readLocalStore(): LocalStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createInitialStore();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<LocalStore>;
    return {
      students: parsed.students?.length ? parsed.students : INITIAL_STUDENTS,
      profiles: parsed.profiles?.length ? parsed.profiles : INITIAL_PROFILES,
      courses: parsed.courses ?? INITIAL_COURSES,
      sessions: parsed.sessions ?? [],
      records: parsed.records ?? [],
      qrAttempts: parsed.qrAttempts ?? [],
      qrParserConfig: parsed.qrParserConfig ?? DEFAULT_QR_PARSER_CONFIG
    };
  } catch {
    const fallback = createInitialStore();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fallback));
    return fallback;
  }
}

function writeLocalStore(store: LocalStore): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function createUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Menghitung persentase kehadiran mahasiswa berdasarkan jumlah hadir dan total pertemuan.
 * Rumus: (Jumlah Hadir / Total Pertemuan) * 100%.
 *
 * @param presentCount - Jumlah status 'present' (Hadir).
 * @param totalSessions - Total sesi pertemuan yang tercatat.
 * @returns Angka persentase 0 sampai 100 dibulatkan 1 desimal.
 */
export function calculateAttendancePercentage(
  presentCount: number,
  totalSessions: number
): number {
  if (totalSessions <= 0) {
    return 0;
  }
  return Math.round((presentCount / totalSessions) * 1000) / 10;
}

/**
 * Mengambil seluruh data mahasiswa dari Supabase atau store lokal.
 *
 * @returns Daftar objek Student.
 */
export async function fetchStudents(): Promise<Student[]> {
  try {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('students')
        .select('*')
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data ?? []) as Student[];
    }
    return readLocalStore().students;
  } catch (err) {
    throw new AppError(handleDatabaseError(err, 'mengambil data mahasiswa'));
  }
}

/**
 * Menambahkan data mahasiswa baru setelah validasi Regex dan pengecekan duplikasi NIM.
 *
 * @param payload - Data mahasiswa baru (NIM, nama, email, prodi, kelas).
 * @returns Objek Student yang berhasil tersimpan.
 */
export async function addStudent(payload: {
  nim: string;
  full_name: string;
  email?: string | null;
  study_program?: string | null;
  class_name?: string | null;
}): Promise<Student> {
  try {
    const existing = await fetchStudents();
    const validation = validateStudentData(
      payload,
      existing.map((s) => s.nim)
    );
    if (!validation.valid) {
      const firstMsg = Object.values(validation.errors)[0];
      throw new AppError(firstMsg, 'VALIDATION_ERROR');
    }

    const now = new Date().toISOString();
    const newRow: Student = {
      id: createUuid(),
      profile_id: null,
      nim: payload.nim.trim(),
      full_name: payload.full_name.trim(),
      email: payload.email?.trim() || null,
      study_program: payload.study_program?.trim() || null,
      class_name: payload.class_name?.trim() || null,
      qr_code_hash: null,
      qr_registered_at: null,
      pin_hash: null,
      is_active: true,
      created_at: now,
      updated_at: now
    };

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('students')
        .insert({
          nim: newRow.nim,
          full_name: newRow.full_name,
          email: newRow.email,
          study_program: newRow.study_program,
          class_name: newRow.class_name,
          is_active: true
        })
        .select('*')
        .single();
      if (error) throw error;
      return data as Student;
    }

    const store = readLocalStore();
    store.students = [...store.students, newRow];
    writeLocalStore(store);
    return newRow;
  } catch (err) {
    throw new AppError(handleDatabaseError(err, 'menambahkan mahasiswa'));
  }
}

/**
 * Memperbarui data mahasiswa yang sudah ada dengan validasi Regex.
 *
 * @param id - UUID mahasiswa.
 * @param updates - Kolom data mahasiswa yang diubah.
 * @returns Objek Student yang telah diperbarui.
 */
export async function updateStudent(
  id: string,
  updates: {
    nim: string;
    full_name: string;
    email?: string | null;
    study_program?: string | null;
    class_name?: string | null;
    is_active: boolean;
  }
): Promise<Student> {
  try {
    const existing = await fetchStudents();
    const current = existing.find((s) => s.id === id);
    if (!current) {
      throw new AppError('Data mahasiswa tidak ditemukan.', 'NOT_FOUND');
    }

    const validation = validateStudentData(
      updates,
      existing.map((s) => s.nim),
      current.nim
    );
    if (!validation.valid) {
      throw new AppError(Object.values(validation.errors)[0], 'VALIDATION_ERROR');
    }

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('students')
        .update({
          nim: updates.nim.trim(),
          full_name: updates.full_name.trim(),
          email: updates.email?.trim() || null,
          study_program: updates.study_program?.trim() || null,
          class_name: updates.class_name?.trim() || null,
          is_active: updates.is_active
        })
        .eq('id', id)
        .select('*')
        .single();
      if (error) throw error;
      return data as Student;
    }

    const store = readLocalStore();
    const updatedRow: Student = {
      ...current,
      nim: updates.nim.trim(),
      full_name: updates.full_name.trim(),
      email: updates.email?.trim() || null,
      study_program: updates.study_program?.trim() || null,
      class_name: updates.class_name?.trim() || null,
      is_active: updates.is_active,
      updated_at: new Date().toISOString()
    };
    store.students = store.students.map((s) => (s.id === id ? updatedRow : s));
    writeLocalStore(store);
    return updatedRow;
  } catch (err) {
    throw new AppError(handleDatabaseError(err, 'memperbarui data mahasiswa'));
  }
}

/**
 * Menghapus atau menonaktifkan mahasiswa dari basis data.
 *
 * @param id - UUID mahasiswa.
 * @param hardDelete - Jika true menghapus baris; jika false menonaktifkan status aktif.
 */
export async function deleteStudent(id: string, hardDelete = false): Promise<void> {
  try {
    if (isSupabaseConfigured && supabase) {
      if (hardDelete) {
        const { error } = await supabase.from('students').delete().eq('id', id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('students')
          .update({ is_active: false })
          .eq('id', id);
        if (error) throw error;
      }
      return;
    }

    const store = readLocalStore();
    if (hardDelete) {
      store.students = store.students.filter((s) => s.id !== id);
    } else {
      store.students = store.students.map((s) =>
        s.id === id
          ? { ...s, is_active: false, updated_at: new Date().toISOString() }
          : s
      );
    }
    writeLocalStore(store);
  } catch (err) {
    throw new AppError(handleDatabaseError(err, 'menghapus atau menonaktifkan mahasiswa'));
  }
}

/**
 * Mendaftarkan atau mendaftarkan ulang QR Code KTM untuk seorang mahasiswa.
 * Hanya hash SHA-256 yang disimpan (bukan teks QR asli) beserta hash PIN pribadi 6 digit.
 *
 * @param studentId - UUID mahasiswa target.
 * @param rawQrPayload - Payload asli dari kamera saat memindai KTM fisik mahasiswa.
 * @param pin - PIN 6 digit unik untuk verifikasi login mahasiswa.
 * @returns Data mahasiswa yang sudah terhubung dengan hash QR KTM.
 */
export async function registerKtmQr(
  studentId: string,
  rawQrPayload: string,
  pin: string
): Promise<Student> {
  try {
    if (!validatePin(pin)) {
      throw new AppError('PIN pribadi harus terdiri dari tepat 6 digit angka.', 'INVALID_PIN');
    }

    const qrHash = await hashQrPayload(rawQrPayload);
    const students = await fetchStudents();
    const target = students.find((s) => s.id === studentId);
    if (!target) {
      throw new AppError('Mahasiswa tidak ditemukan.', 'NOT_FOUND');
    }

    const collision = students.find(
      (s) => s.qr_code_hash === qrHash && s.id !== studentId
    );
    if (collision) {
      throw new AppError(
        `QR KTM ini sudah terdaftar atas nama ${collision.full_name} (${collision.nim}).`,
        'QR_ALREADY_BOUND'
      );
    }

    const pinHash = await hashStudentPin(target.nim, pin);
    const now = new Date().toISOString();

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('students')
        .update({
          qr_code_hash: qrHash,
          qr_registered_at: now,
          pin_hash: pinHash
        })
        .eq('id', studentId)
        .select('*')
        .single();
      if (error) throw error;
      return data as Student;
    }

    const store = readLocalStore();
    const updated: Student = {
      ...target,
      qr_code_hash: qrHash,
      qr_registered_at: now,
      pin_hash: pinHash,
      updated_at: now
    };
    store.students = store.students.map((s) => (s.id === studentId ? updated : s));
    writeLocalStore(store);
    return updated;
  } catch (err) {
    throw new AppError(handleDatabaseError(err, 'mendaftarkan QR KTM'));
  }
}

/**
 * Mendaftarkan QR KTM secara massal untuk semua mahasiswa yang belum terdaftar.
 * Payload QR memakai NIM mahasiswa dan PIN default yang diberikan, sehingga
 * administrator tidak perlu mendaftarkan satu per satu.
 *
 * @param defaultPin - PIN 6 digit yang dipakai mahasiswa yang baru didaftarkan.
 * @returns Statistik jumlah terdaftar, dilewati, dan gagal.
 */
export async function autoRegisterAllKtm(defaultPin: string): Promise<{
  registered: number;
  skipped: number;
  failed: number;
}> {
  try {
    if (!validatePin(defaultPin)) {
      throw new AppError('PIN default harus terdiri dari tepat 6 digit angka.', 'INVALID_PIN');
    }

    const students = await fetchStudents();
    const pending = students.filter((s) => !s.qr_code_hash);
    const skipped = students.length - pending.length;
    const now = new Date().toISOString();
    let registered = 0;
    let failed = 0;

    if (isSupabaseConfigured && supabase) {
      for (const student of pending) {
        const qrHash = await hashQrPayload(student.nim);
        const pinHash = await hashStudentPin(student.nim, defaultPin);
        const { error } = await supabase
          .from('students')
          .update({
            qr_code_hash: qrHash,
            qr_registered_at: now,
            pin_hash: pinHash
          })
          .eq('id', student.id);
        if (error) {
          failed += 1;
        } else {
          registered += 1;
        }
      }
      return { registered, skipped, failed };
    }

    const store = readLocalStore();
    for (const student of store.students) {
      if (student.qr_code_hash) continue;
      const qrHash = await hashQrPayload(student.nim);
      const pinHash = await hashStudentPin(student.nim, defaultPin);
      student.qr_code_hash = qrHash;
      student.qr_registered_at = now;
      student.pin_hash = pinHash;
      student.updated_at = now;
      registered += 1;
    }
    writeLocalStore(store);
    return { registered, skipped, failed: 0 };
  } catch (err) {
    throw new AppError(handleDatabaseError(err, 'mendaftarkan KTM massal'));
  }
}

/**
 * Menonaktifkan QR KTM yang terhubung ke mahasiswa sehingga tidak dapat dipakai login lagi.
 *
 * @param studentId - UUID mahasiswa.
 */
export async function deactivateKtmQr(studentId: string): Promise<Student> {
  try {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('students')
        .update({
          qr_code_hash: null,
          qr_registered_at: null
        })
        .eq('id', studentId)
        .select('*')
        .single();
      if (error) throw error;
      return data as Student;
    }

    const store = readLocalStore();
    const target = store.students.find((s) => s.id === studentId);
    if (!target) {
      throw new AppError('Mahasiswa tidak ditemukan.', 'NOT_FOUND');
    }
    const updated: Student = {
      ...target,
      qr_code_hash: null,
      qr_registered_at: null,
      updated_at: new Date().toISOString()
    };
    store.students = store.students.map((s) => (s.id === studentId ? updated : s));
    writeLocalStore(store);
    return updated;
  } catch (err) {
    throw new AppError(handleDatabaseError(err, 'menonaktifkan QR KTM'));
  }
}

/**
 * Mengatur ulang PIN pribadi 6 digit mahasiswa.
 *
 * @param studentId - UUID mahasiswa.
 * @param newPin - PIN baru 6 digit angka.
 */
export async function resetStudentPin(studentId: string, newPin: string): Promise<Student> {
  try {
    if (!validatePin(newPin)) {
      throw new AppError('PIN baru harus berupa 6 digit angka.', 'INVALID_PIN');
    }
    const students = await fetchStudents();
    const target = students.find((s) => s.id === studentId);
    if (!target) {
      throw new AppError('Mahasiswa tidak ditemukan.', 'NOT_FOUND');
    }

    const pinHash = await hashStudentPin(target.nim, newPin);

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('students')
        .update({ pin_hash: pinHash })
        .eq('id', studentId)
        .select('*')
        .single();
      if (error) throw error;
      return data as Student;
    }

    const store = readLocalStore();
    const updated: Student = {
      ...target,
      pin_hash: pinHash,
      updated_at: new Date().toISOString()
    };
    store.students = store.students.map((s) => (s.id === studentId ? updated : s));
    writeLocalStore(store);
    return updated;
  } catch (err) {
    throw new AppError(handleDatabaseError(err, 'mereset PIN mahasiswa'));
  }
}

/**
 * Memverifikasi hasil pindai QR KTM terhadap backend (Supabase Edge Function atau tabel students).
 * Tidak pernah menyimpan payload mentah ke log percobaan.
 *
 * @param rawQrPayload - Teks/URL mentah hasil pembacaan QR KTM.
 * @returns Objek Student yang terverifikasi.
 */
export async function verifyKtmQr(rawQrPayload: string): Promise<Student> {
  try {
    const qrHash = await hashQrPayload(rawQrPayload);

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.rpc('verify_qr_pin', {
        p_step: 'verify_qr',
        p_qr_hash: qrHash
      });
      if (error) throw error;
      const result = data as {
        error?: string;
        verified?: boolean;
        student?: Student;
      } | null;
      if (!result?.verified) {
        throw new AppError(
          result?.error ?? 'QR KTM tidak terdaftar. Silakan hubungi administrator.',
          'QR_NOT_REGISTERED'
        );
      }
      return result.student as Student;
    }

    const store = readLocalStore();
    const matched = store.students.find((s) => s.qr_code_hash === qrHash && s.is_active);
    if (!matched) {
      store.qrAttempts = [
        {
          id: createUuid(),
          student_id: null,
          success: false,
          attempted_at: new Date().toISOString(),
          failure_reason: 'qr_not_registered'
        },
        ...store.qrAttempts
      ].slice(0, 100);
      writeLocalStore(store);
      throw new AppError(
        'QR KTM tidak terdaftar. Silakan hubungi administrator.',
        'QR_NOT_REGISTERED'
      );
    }

    return matched;
  } catch (err) {
    throw new AppError(handleDatabaseError(err, 'memverifikasi QR KTM'));
  }
}

/**
 * Memverifikasi PIN pribadi 6 digit setelah QR KTM cocok, dengan pembatasan percobaan gagal.
 *
 * @param studentId - UUID mahasiswa yang QR KTM-nya lolos.
 * @param rawQrPayload - Payload QR KTM yang dipindai pada sesi ini.
 * @param pin - PIN 6 digit yang dimasukkan mahasiswa.
 * @returns Objek Student terautentikasi.
 */
export async function verifyStudentPin(
  studentId: string,
  rawQrPayload: string,
  pin: string
): Promise<Student> {
  try {
    if (!validatePin(pin)) {
      throw new AppError('PIN yang Anda masukkan tidak sesuai.', 'INVALID_PIN');
    }

    const qrHash = await hashQrPayload(rawQrPayload);

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.rpc('verify_qr_pin', {
        p_step: 'verify_pin',
        p_qr_hash: qrHash,
        p_pin: pin
      });
      if (error) throw error;
      const result = data as {
        error?: string;
        authenticated?: boolean;
        student?: Student;
      } | null;
      if (!result?.authenticated) {
        throw new AppError(
          result?.error ?? 'PIN yang Anda masukkan tidak sesuai.',
          'PIN_MISMATCH'
        );
      }
      return result.student as Student;
    }

    const store = readLocalStore();
    const student = store.students.find(
      (s) => s.id === studentId && s.qr_code_hash === qrHash && s.is_active
    );
    if (!student) {
      throw new AppError('QR KTM tidak terdaftar. Silakan hubungi administrator.');
    }

    const fifteenMinutesAgo = Date.now() - 15 * 60 * 1000;
    const recentFailures = store.qrAttempts.filter(
      (a) =>
        a.student_id === student.id &&
        !a.success &&
        new Date(a.attempted_at).getTime() >= fifteenMinutesAgo
    );
    if (recentFailures.length >= 5) {
      throw new AppError(
        'Percobaan PIN dibatasi sementara karena 5 kali salah. Coba lagi dalam 15 menit.'
      );
    }

    const expectedHash = await hashStudentPin(student.nim, pin);
    if (!student.pin_hash || student.pin_hash !== expectedHash) {
      store.qrAttempts = [
        {
          id: createUuid(),
          student_id: student.id,
          success: false,
          attempted_at: new Date().toISOString(),
          failure_reason: 'invalid_pin'
        },
        ...store.qrAttempts
      ].slice(0, 100);
      writeLocalStore(store);
      throw new AppError('PIN yang Anda masukkan tidak sesuai.', 'PIN_MISMATCH');
    }

    store.qrAttempts = [
      {
        id: createUuid(),
        student_id: student.id,
        success: true,
        attempted_at: new Date().toISOString(),
        failure_reason: null
      },
      ...store.qrAttempts
    ].slice(0, 100);
    writeLocalStore(store);
    return student;
  } catch (err) {
    throw new AppError(handleDatabaseError(err, 'memverifikasi PIN mahasiswa'));
  }
}

/**
 * Mengambil daftar dosen dan administrator dari tabel profiles.
 */
export async function fetchProfiles(): Promise<Profile[]> {
  try {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('full_name', { ascending: true });
      if (error) throw error;
      return (data ?? []) as Profile[];
    }
    return readLocalStore().profiles;
  } catch (err) {
    throw new AppError(handleDatabaseError(err, 'mengambil data pengguna'));
  }
}

/**
 * Menambahkan akun dosen/admin ke daftar profil.
 */
export async function addLecturerProfile(payload: {
  full_name: string;
  email: string;
  role: 'admin' | 'lecturer';
}): Promise<Profile> {
  try {
    if (!payload.full_name.trim() || !payload.email.trim()) {
      throw new AppError('Nama dan email wajib diisi.');
    }
    const profile: Profile = {
      id: createUuid(),
      full_name: payload.full_name.trim(),
      email: payload.email.trim().toLowerCase(),
      role: payload.role,
      created_at: new Date().toISOString()
    };
    const store = readLocalStore();
    store.profiles = [...store.profiles, profile];
    writeLocalStore(store);
    return profile;
  } catch (err) {
    throw new AppError(handleDatabaseError(err, 'menambahkan akun dosen'));
  }
}

/**
 * Mengambil daftar mata kuliah.
 */
export async function fetchCourses(): Promise<Course[]> {
  try {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('courses')
        .select('*')
        .order('course_code', { ascending: true });
      if (error) throw error;
      return (data ?? []) as Course[];
    }
    return readLocalStore().courses;
  } catch (err) {
    throw new AppError(handleDatabaseError(err, 'mengambil data mata kuliah'));
  }
}

/**
 * Menambahkan mata kuliah baru.
 */
export async function createCourse(payload: {
  course_code: string;
  course_name: string;
  lecturer_id: string | null;
  class_name: string;
  semester: number;
}): Promise<Course> {
  try {
    const code = payload.course_code.trim().toUpperCase();
    if (!validateCourseCode(code)) {
      throw new AppError('Kode mata kuliah harus 3-16 karakter huruf kapital/angka/tanda hubung.');
    }
    if (!payload.course_name.trim()) {
      throw new AppError('Nama mata kuliah tidak boleh kosong.');
    }

    const row: Course = {
      id: createUuid(),
      course_code: code,
      course_name: payload.course_name.trim(),
      lecturer_id: payload.lecturer_id,
      class_name: payload.class_name.trim() || 'Reguler',
      semester: Number(payload.semester) || 1,
      created_at: new Date().toISOString()
    };

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('courses')
        .insert({
          course_code: row.course_code,
          course_name: row.course_name,
          lecturer_id: row.lecturer_id,
          class_name: row.class_name,
          semester: row.semester
        })
        .select('*')
        .single();
      if (error) throw error;
      return data as Course;
    }

    const store = readLocalStore();
    if (store.courses.some((c) => c.course_code === row.course_code)) {
      throw new AppError('Kode mata kuliah sudah terdaftar.');
    }
    store.courses = [...store.courses, row];
    writeLocalStore(store);
    return row;
  } catch (err) {
    throw new AppError(handleDatabaseError(err, 'menambahkan mata kuliah'));
  }
}

/**
 * Memperbarui mata kuliah.
 */
export async function updateCourse(
  id: string,
  updates: {
    course_code: string;
    course_name: string;
    lecturer_id: string | null;
    class_name: string;
    semester: number;
  }
): Promise<Course> {
  try {
    const code = updates.course_code.trim().toUpperCase();
    if (!validateCourseCode(code)) {
      throw new AppError('Kode mata kuliah tidak valid.');
    }

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('courses')
        .update({
          course_code: code,
          course_name: updates.course_name.trim(),
          lecturer_id: updates.lecturer_id,
          class_name: updates.class_name.trim(),
          semester: Number(updates.semester)
        })
        .eq('id', id)
        .select('*')
        .single();
      if (error) throw error;
      return data as Course;
    }

    const store = readLocalStore();
    const existing = store.courses.find((c) => c.id === id);
    if (!existing) throw new AppError('Mata kuliah tidak ditemukan.');
    const updated: Course = {
      ...existing,
      course_code: code,
      course_name: updates.course_name.trim(),
      lecturer_id: updates.lecturer_id,
      class_name: updates.class_name.trim(),
      semester: Number(updates.semester)
    };
    store.courses = store.courses.map((c) => (c.id === id ? updated : c));
    writeLocalStore(store);
    return updated;
  } catch (err) {
    throw new AppError(handleDatabaseError(err, 'memperbarui mata kuliah'));
  }
}

/**
 * Menghapus mata kuliah berdasarkan UUID.
 */
export async function deleteCourse(id: string): Promise<void> {
  try {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('courses').delete().eq('id', id);
      if (error) throw error;
      return;
    }
    const store = readLocalStore();
    store.courses = store.courses.filter((c) => c.id !== id);
    writeLocalStore(store);
  } catch (err) {
    throw new AppError(handleDatabaseError(err, 'menghapus mata kuliah'));
  }
}

/**
 * Mengambil seluruh sesi perkuliahan.
 */
export async function fetchAttendanceSessions(): Promise<AttendanceSession[]> {
  try {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('attendance_sessions')
        .select('*')
        .order('attendance_date', { ascending: false });
      if (error) throw error;
      return (data ?? []) as AttendanceSession[];
    }
    return readLocalStore().sessions;
  } catch (err) {
    throw new AppError(handleDatabaseError(err, 'mengambil sesi absensi'));
  }
}

/**
 * Membuat sesi absensi perkuliahan baru.
 */
export async function createAttendanceSession(payload: {
  course_id: string;
  session_number: number;
  attendance_date: string;
  topic: string;
  created_by: string | null;
}): Promise<AttendanceSession> {
  try {
    if (!payload.course_id || !payload.attendance_date || !payload.topic.trim()) {
      throw new AppError('Mata kuliah, tanggal, dan topik pertemuan wajib diisi.');
    }

    const row: AttendanceSession = {
      id: createUuid(),
      course_id: payload.course_id,
      session_number: Number(payload.session_number),
      attendance_date: payload.attendance_date,
      topic: payload.topic.trim(),
      created_by: payload.created_by,
      created_at: new Date().toISOString()
    };

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('attendance_sessions')
        .insert({
          course_id: row.course_id,
          session_number: row.session_number,
          attendance_date: row.attendance_date,
          topic: row.topic,
          created_by: row.created_by
        })
        .select('*')
        .single();
      if (error) throw error;
      return data as AttendanceSession;
    }

    const store = readLocalStore();
    const duplicate = store.sessions.some(
      (s) => s.course_id === row.course_id && s.session_number === row.session_number
    );
    if (duplicate) {
      throw new AppError('Nomor pertemuan untuk mata kuliah tersebut sudah ada.');
    }
    store.sessions = [row, ...store.sessions];
    writeLocalStore(store);
    return row;
  } catch (err) {
    throw new AppError(handleDatabaseError(err, 'membuat sesi absensi'));
  }
}

/**
 * Mengambil seluruh rekaman kehadiran.
 */
export async function fetchAttendance(): Promise<AttendanceRecord[]> {
  try {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('attendance_records')
        .select('*')
        .order('recorded_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as AttendanceRecord[];
    }
    return readLocalStore().records;
  } catch (err) {
    throw new AppError(handleDatabaseError(err, 'mengambil riwayat absensi'));
  }
}

/**
 * Mencatat atau memperbarui status kehadiran mahasiswa pada satu sesi (upsert per session_id + student_id).
 */
export async function createAttendance(payload: {
  session_id: string;
  student_id: string;
  status: AttendanceStatus;
}): Promise<AttendanceRecord> {
  try {
    const now = new Date().toISOString();

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('attendance_records')
        .upsert(
          {
            session_id: payload.session_id,
            student_id: payload.student_id,
            status: payload.status
          },
          { onConflict: 'session_id,student_id' }
        )
        .select('*')
        .single();
      if (error) throw error;
      return data as AttendanceRecord;
    }

    const store = readLocalStore();
    const existingIdx = store.records.findIndex(
      (r) => r.session_id === payload.session_id && r.student_id === payload.student_id
    );

    if (existingIdx >= 0) {
      const updated: AttendanceRecord = {
        ...store.records[existingIdx],
        status: payload.status,
        updated_at: now
      };
      store.records[existingIdx] = updated;
      writeLocalStore(store);
      return updated;
    }

    const created: AttendanceRecord = {
      id: createUuid(),
      session_id: payload.session_id,
      student_id: payload.student_id,
      status: payload.status,
      recorded_at: now,
      updated_at: now
    };
    store.records = [created, ...store.records];
    writeLocalStore(store);
    return created;
  } catch (err) {
    throw new AppError(handleDatabaseError(err, 'menyimpan kehadiran'));
  }
}

/**
 * Memperbarui status kehadiran yang sudah ada sesuai kewenangan dosen/admin.
 */
export async function updateAttendance(
  recordId: string,
  status: AttendanceStatus
): Promise<AttendanceRecord> {
  try {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('attendance_records')
        .update({ status })
        .eq('id', recordId)
        .select('*')
        .single();
      if (error) throw error;
      return data as AttendanceRecord;
    }

    const store = readLocalStore();
    const idx = store.records.findIndex((r) => r.id === recordId);
    if (idx < 0) {
      throw new AppError('Catatan kehadiran tidak ditemukan.');
    }
    const updated: AttendanceRecord = {
      ...store.records[idx],
      status,
      updated_at: new Date().toISOString()
    };
    store.records[idx] = updated;
    writeLocalStore(store);
    return updated;
  } catch (err) {
    throw new AppError(handleDatabaseError(err, 'mengubah status kehadiran'));
  }
}

/**
 * Mengambil konfigurasi parser QR KTM yang tersimpan.
 */
export function getQrParserConfig(): QrParserConfig {
  return readLocalStore().qrParserConfig;
}

/**
 * Menyimpan konfigurasi parser QR KTM agar mudah disesuaikan dengan format KTM asli.
 */
export function saveQrParserConfig(config: QrParserConfig): QrParserConfig {
  const store = readLocalStore();
  store.qrParserConfig = config;
  writeLocalStore(store);
  return config;
}

/**
 * Mengambil log percobaan login QR untuk halaman audit administrator.
 */
export async function fetchQrLoginAttempts(): Promise<QrLoginAttempt[]> {
  try {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('qr_login_attempts')
        .select('*')
        .order('attempted_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data ?? []) as QrLoginAttempt[];
    }
    return readLocalStore().qrAttempts;
  } catch (err) {
    throw new AppError(handleDatabaseError(err, 'mengambil log percobaan QR'));
  }
}

/**
 * Menghitung statistik kehadiran per mahasiswa dari daftar sesi dan rekaman absensi.
 */
export function computeStudentStats(
  students: Student[],
  records: AttendanceRecord[],
  sessions: AttendanceSession[],
  courseIdFilter?: string
): StudentAttendanceStats[] {
  const filteredSessions = courseIdFilter
    ? sessions.filter((s) => s.course_id === courseIdFilter)
    : sessions;
  const sessionIdSet = new Set(filteredSessions.map((s) => s.id));
  const totalSessions = filteredSessions.length;

  return students.map((student) => {
    const studentRecords = records.filter(
      (r) => r.student_id === student.id && sessionIdSet.has(r.session_id)
    );
    const presentCount = studentRecords.filter((r) => r.status === 'present').length;
    const permissionCount = studentRecords.filter((r) => r.status === 'permission').length;
    const sickCount = studentRecords.filter((r) => r.status === 'sick').length;
    const absentCount = studentRecords.filter((r) => r.status === 'absent').length;

    return {
      student,
      totalSessions,
      presentCount,
      permissionCount,
      sickCount,
      absentCount,
      attendancePercentage: calculateAttendancePercentage(presentCount, totalSessions)
    };
  });
}
