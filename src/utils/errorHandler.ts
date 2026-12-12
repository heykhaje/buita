export class AppError extends Error {
  public readonly code: string;

  constructor(message: string, code = 'APP_ERROR') {
    super(message);
    this.name = 'AppError';
    this.code = code;
  }
}

/**
 * Menerjemahkan error teknis dari Supabase, kamera, atau logika aplikasi
 * menjadi pesan bahasa Indonesia yang jelas bagi pengguna tanpa membocorkan data sensitif.
 *
 * @param error - Objek error yang tertangkap di blok catch.
 * @param context - Nama operasi yang gagal untuk konteks pesan.
 * @returns Pesan kesalahan yang aman dan dapat dipahami pengguna.
 */
export function handleDatabaseError(error: unknown, context: string): string {
  if (error instanceof AppError) {
    return error.message;
  }

  if (typeof error === 'object' && error !== null && 'code' in error) {
    const pgCode = String((error as { code?: unknown }).code ?? '');
    if (pgCode === '23505') {
      return `Gagal ${context}: data duplikat terdeteksi pada kolom unik (NIM atau QR KTM).`;
    }
    if (pgCode === '23503') {
      return `Gagal ${context}: data terkait tidak ditemukan atau sedang dirujuk entitas lain.`;
    }
    if (pgCode === '42501') {
      return `Akses ditolak saat ${context}. Periksa kewenangan akun atau kebijakan RLS.`;
    }
  }

  if (error instanceof Error) {
    const msg = error.message.toLowerCase();
    if (msg.includes('permission') || msg.includes('notallowederror')) {
      return 'Kamera tidak dapat diakses. Periksa izin kamera browser Anda.';
    }
    if (msg.includes('network') || msg.includes('failed to fetch')) {
      return `Koneksi jaringan terputus saat ${context}. Periksa sambungan internet Anda.`;
    }
    return error.message;
  }

  return `Terjadi kesalahan tidak terduga saat ${context}. Silakan coba kembali.`;
}

/**
 * Pembungkus eksekusi asinkron dengan Try-Catch terstandar agar setiap operasi
 * selalu menangani pengecualian secara eksplisit dan tidak pernah mengabaikan error.
 *
 * @param action - Fungsi asinkron yang akan dijalankan.
 * @param context - Keterangan operasi untuk pesan fallback error.
 * @returns Tuple hasil { data, error }.
 */
export async function withTryCatch<T>(
  action: () => Promise<T>,
  context: string
): Promise<{ data: T | null; error: string | null }> {
  try {
    const data = await action();
    return { data, error: null };
  } catch (err) {
    return {
      data: null,
      error: handleDatabaseError(err, context)
    };
  }
}
