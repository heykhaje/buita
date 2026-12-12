import { ValidationResult } from '../types/attendify';

export const NIM_REGEX = /^[0-9]{12}$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const NAME_REGEX = /^[A-Za-z\s.'-]+$/;
export const PIN_REGEX = /^[0-9]{6}$/;
export const COURSE_CODE_REGEX = /^[A-Z0-9-]{3,16}$/;

/**
 * Memvalidasi format NIM mahasiswa agar tepat 12 digit angka.
 * @param nim - String NIM yang akan diperiksa.
 * @returns True jika sesuai pola 12 digit numerik.
 */
export function validateNim(nim: string): boolean {
  return NIM_REGEX.test(nim.trim());
}

/**
 * Memvalidasi format alamat email pengguna.
 * @param email - Alamat email yang akan diperiksa.
 * @returns True jika format email valid.
 */
export function validateEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

/**
 * Memvalidasi nama lengkap agar hanya memuat huruf, spasi, titik, apostrof, atau tanda hubung.
 * @param name - Nama lengkap mahasiswa atau dosen.
 * @returns True jika nama valid dan minimal 2 karakter.
 */
export function validateName(name: string): boolean {
  const cleaned = name.trim();
  return cleaned.length >= 2 && NAME_REGEX.test(cleaned);
}

/**
 * Memvalidasi PIN pribadi mahasiswa agar tepat 6 digit angka.
 * @param pin - PIN 6 digit yang dimasukkan pengguna.
 * @returns True jika tepat 6 digit angka.
 */
export function validatePin(pin: string): boolean {
  return PIN_REGEX.test(pin.trim());
}

/**
 * Memvalidasi kode mata kuliah (huruf kapital, angka, tanda hubung, 3-16 karakter).
 * @param code - Kode mata kuliah.
 * @returns True jika sesuai pola kode mata kuliah.
 */
export function validateCourseCode(code: string): boolean {
  return COURSE_CODE_REGEX.test(code.trim().toUpperCase());
}

/**
 * Memvalidasi keseluruhan payload data mahasiswa sebelum disimpan.
 * Memeriksa format NIM, nama lengkap, email (jika diisi), dan keunikan NIM terhadap daftar yang ada.
 * @param input - Data formulir mahasiswa.
 * @param existingNims - Daftar NIM terdaftar untuk mencegah duplikasi.
 * @param currentNim - NIM saat ini jika sedang dalam mode edit.
 * @returns Objek ValidationResult berisi status valid dan peta pesan error per kolom.
 */
export function validateStudentData(
  input: {
    nim: string;
    full_name: string;
    email?: string | null;
  },
  existingNims: string[] = [],
  currentNim?: string
): ValidationResult {
  const errors: Record<string, string> = {};
  const trimmedNim = input.nim.trim();
  const trimmedName = input.full_name.trim();
  const trimmedEmail = (input.email ?? '').trim();

  if (!validateNim(trimmedNim)) {
    errors.nim = 'NIM harus terdiri dari tepat 12 digit angka.';
  } else if (
    trimmedNim !== currentNim &&
    existingNims.some((existing) => existing === trimmedNim)
  ) {
    errors.nim = 'NIM tersebut sudah terdaftar pada basis data mahasiswa.';
  }

  if (!validateName(trimmedName)) {
    errors.full_name = 'Nama hanya boleh berisi huruf, spasi, titik, apostrof, atau tanda hubung.';
  }

  if (trimmedEmail.length > 0 && !validateEmail(trimmedEmail)) {
    errors.email = 'Format email tidak valid. Contoh: nama@kampus.ac.id.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors
  };
}
