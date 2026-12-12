import React, { useMemo, useState } from 'react';
import { ArrowDownWideNarrow, ArrowUpWideNarrow, BarChart3 } from 'lucide-react';
import {
  AttendanceRecord,
  AttendanceSession,
  AuthSession,
  Course,
  SortDirection,
  SortField,
  Student
} from '../types/attendify';
import { computeStudentStats } from '../services/attendifyService';
import { bubbleSortStats } from '../utils/bubbleSort';

interface AttendanceStatsViewProps {
  session: AuthSession;
  students: Student[];
  courses: Course[];
  sessions: AttendanceSession[];
  records: AttendanceRecord[];
}

export const AttendanceStatsView: React.FC<AttendanceStatsViewProps> = ({
  session,
  students,
  courses,
  sessions,
  records
}) => {
  const isStudent = session.role === 'student';
  const myStudent = isStudent
    ? students.find((s) => s.id === session.studentId || s.profile_id === session.profile.id)
    : null;

  const [courseFilter, setCourseFilter] = useState<string>('');
  const [sortField, setSortField] = useState<SortField>('attendance_rate');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');

  const rawStats = useMemo(() => {
    const targetStudents = isStudent && myStudent ? [myStudent] : students;
    return computeStudentStats(
      targetStudents,
      records,
      sessions,
      courseFilter || undefined
    );
  }, [students, records, sessions, courseFilter, isStudent, myStudent]);

  // Pengurutan menggunakan Bubble Sort manual
  const { sorted: sortedStats, metrics } = useMemo(() => {
    return bubbleSortStats(rawStats, sortField, sortDir);
  }, [rawStats, sortField, sortDir]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'attendance_rate' ? 'desc' : 'asc');
    }
  };

  return (
    <div className="space-y-6">
      <section className="stock p-6 space-y-4">
        <div className="border-b border-rule pb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-ink">Statistik Kehadiran</h1>
            <p className="text-sm text-muted mt-0.5">
              Persentase kehadiran dihitung dari (Jumlah Hadir / Total Pertemuan) × 100%.
            </p>
          </div>
          <BarChart3 className="w-5 h-5 text-muted" aria-hidden="true" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-5 space-y-1">
            <label htmlFor="stats-course-filter" className="block text-sm font-medium text-ink">
              Filter mata kuliah
            </label>
            <select
              id="stats-course-filter"
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              className="input-field cursor-pointer"
            >
              <option value="">Seluruh Mata Kuliah</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.course_code} - {c.course_name}
                </option>
              ))}
            </select>
          </div>

          {!isStudent && (
            <div className="md:col-span-7 flex flex-wrap items-center gap-1 groove">
              <button
                type="button"
                onClick={() => toggleSort('attendance_rate')}
                className={`btn min-h-[34px] px-3 text-xs flex-1 ${
                  sortField === 'attendance_rate'
                    ? 'btn--card font-semibold'
                    : 'bg-transparent text-muted shadow-none'
                }`}
              >
                {sortField === 'attendance_rate' && sortDir === 'asc' ? (
                  <ArrowUpWideNarrow className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ArrowDownWideNarrow className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>
                  Kehadiran {sortField === 'attendance_rate' ? (sortDir === 'desc' ? 'Tertinggi' : 'Terendah') : ''}
                </span>
              </button>

              <button
                type="button"
                onClick={() => toggleSort('nim')}
                className={`btn min-h-[34px] px-3 text-xs flex-1 ${
                  sortField === 'nim'
                    ? 'btn--card font-semibold'
                    : 'bg-transparent text-muted shadow-none'
                }`}
              >
                <span>NIM {sortField === 'nim' ? (sortDir === 'asc' ? '0-9' : '9-0') : ''}</span>
              </button>

              <button
                type="button"
                onClick={() => toggleSort('full_name')}
                className={`btn min-h-[34px] px-3 text-xs flex-1 ${
                  sortField === 'full_name'
                    ? 'btn--card font-semibold'
                    : 'bg-transparent text-muted shadow-none'
                }`}
              >
                <span>Nama {sortField === 'full_name' ? (sortDir === 'asc' ? 'A-Z' : 'Z-A') : ''}</span>
              </button>
            </div>
          )}
        </div>

        <div className="pt-2 border-t border-rule flex flex-wrap justify-between gap-2 text-xs text-muted font-mono">
          <span>
            Bubble Sort manual: {metrics.comparisons} perbandingan, {metrics.swaps} pertukaran
          </span>
          <span>Total sesi terhitung: {sortedStats[0]?.totalSessions ?? 0} pertemuan</span>
        </div>
      </section>

      <section className="stock p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="ledger-table">
            <thead>
              <tr>
                <th className="w-12 text-center">No</th>
                <th>NIM</th>
                <th>Nama Mahasiswa</th>
                <th className="text-center">Pertemuan</th>
                <th className="text-center">Hadir</th>
                <th className="text-center">Izin</th>
                <th className="text-center">Sakit</th>
                <th className="text-center">Alfa</th>
                <th className="text-right">Persentase</th>
              </tr>
            </thead>
            <tbody>
              {sortedStats.map((row, idx) => (
                <tr key={row.student.id}>
                  <td className="text-center fig text-xs text-muted">{idx + 1}</td>
                  <td className="fig font-mono text-xs">{row.student.nim}</td>
                  <td className="font-semibold text-ink">{row.student.full_name}</td>
                  <td className="text-center fig">{row.totalSessions}</td>
                  <td className="text-center fig text-paid font-semibold">{row.presentCount}</td>
                  <td className="text-center fig">{row.permissionCount}</td>
                  <td className="text-center fig">{row.sickCount}</td>
                  <td className="text-center fig text-error">{row.absentCount}</td>
                  <td className="text-right">
                    <div className="inline-flex items-center gap-2.5 justify-end">
                      <div className="w-16 h-2 rounded-full bg-paper-2 overflow-hidden hidden sm:block">
                        <div
                          className="h-full bg-paid"
                          style={{ width: `${row.attendancePercentage}%` }}
                        />
                      </div>
                      <span className="fig font-semibold text-ink w-12 text-right">
                        {row.attendancePercentage}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
