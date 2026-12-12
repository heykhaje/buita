import { SortDirection, Student, StudentAttendanceStats } from '../types/attendify';

export interface BubbleSortMetrics {
  comparisons: number;
  swaps: number;
  passes: number;
}

/**
 * Mengurutkan daftar mahasiswa secara manual menggunakan algoritma Bubble Sort.
 * Tidak menggunakan Array.prototype.sort().
 *
 * @param students - Array objek mahasiswa yang akan diurutkan.
 * @param field - Kolom pengurutan: 'nim' atau 'full_name'.
 * @param direction - Arah pengurutan: 'asc' (menaik) atau 'desc' (menurun).
 * @returns Objek berisi array mahasiswa terurut dan metrik eksekusi Bubble Sort.
 */
export function bubbleSortStudents(
  students: Student[],
  field: 'nim' | 'full_name',
  direction: SortDirection
): { sorted: Student[]; metrics: BubbleSortMetrics } {
  const arr = [...students];
  const n = arr.length;
  let comparisons = 0;
  let swaps = 0;
  let passes = 0;

  for (let i = 0; i < n - 1; i++) {
    let swappedInPass = false;
    passes++;

    for (let j = 0; j < n - 1 - i; j++) {
      comparisons++;
      const leftVal =
        field === 'nim' ? arr[j].nim : arr[j].full_name.toLowerCase();
      const rightVal =
        field === 'nim' ? arr[j + 1].nim : arr[j + 1].full_name.toLowerCase();

      const shouldSwap =
        direction === 'asc' ? leftVal > rightVal : leftVal < rightVal;

      if (shouldSwap) {
        const temp = arr[j];
        arr[j] = arr[j + 1];
        arr[j + 1] = temp;
        swaps++;
        swappedInPass = true;
      }
    }

    if (!swappedInPass) {
      break;
    }
  }

  return {
    sorted: arr,
    metrics: { comparisons, swaps, passes }
  };
}

/**
 * Mengurutkan statistik kehadiran mahasiswa secara manual menggunakan algoritma Bubble Sort.
 * Mendukung pengurutan berdasarkan persentase kehadiran, NIM, atau nama mahasiswa.
 *
 * @param stats - Array statistik kehadiran mahasiswa.
 * @param field - Kriteria pengurutan ('attendance_rate', 'nim', atau 'full_name').
 * @param direction - Arah pengurutan ('asc' atau 'desc').
 * @returns Objek berisi array statistik terurut dan metrik perbandingan/pertukaran.
 */
export function bubbleSortStats(
  stats: StudentAttendanceStats[],
  field: 'attendance_rate' | 'nim' | 'full_name',
  direction: SortDirection
): { sorted: StudentAttendanceStats[]; metrics: BubbleSortMetrics } {
  const arr = [...stats];
  const n = arr.length;
  let comparisons = 0;
  let swaps = 0;
  let passes = 0;

  for (let i = 0; i < n - 1; i++) {
    let swappedInPass = false;
    passes++;

    for (let j = 0; j < n - 1 - i; j++) {
      comparisons++;
      let shouldSwap = false;

      if (field === 'attendance_rate') {
        const a = arr[j].attendancePercentage;
        const b = arr[j + 1].attendancePercentage;
        shouldSwap = direction === 'asc' ? a > b : a < b;
      } else if (field === 'nim') {
        const a = arr[j].student.nim;
        const b = arr[j + 1].student.nim;
        shouldSwap = direction === 'asc' ? a > b : a < b;
      } else {
        const a = arr[j].student.full_name.toLowerCase();
        const b = arr[j + 1].student.full_name.toLowerCase();
        shouldSwap = direction === 'asc' ? a > b : a < b;
      }

      if (shouldSwap) {
        const temp = arr[j];
        arr[j] = arr[j + 1];
        arr[j + 1] = temp;
        swaps++;
        swappedInPass = true;
      }
    }

    if (!swappedInPass) {
      break;
    }
  }

  return {
    sorted: arr,
    metrics: { comparisons, swaps, passes }
  };
}
