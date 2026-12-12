import React, { useMemo, useState } from 'react';
import { Clock, Search } from 'lucide-react';
import {
  AttendanceRecord,
  AttendanceSession,
  AttendanceStatus,
  AuthSession,
  Course,
  Student
} from '../types/attendify';

interface AttendanceHistoryViewProps {
  session: AuthSession;
  students: Student[];
  courses: Course[];
  sessions: AttendanceSession[];
  records: AttendanceRecord[];
}

const STATUS_MAP: Record<AttendanceStatus, { label: string; cls: string }> = {
  present: { label: 'Hadir', cls: 'stamp-coral' },
  permission: { label: 'Izin', cls: 'text-ink font-medium text-xs' },
  sick: { label: 'Sakit', cls: 'text-ink font-medium text-xs' },
  absent: { label: 'Alfa', cls: 'text-error font-medium text-xs' }
};

export const AttendanceHistoryView: React.FC<AttendanceHistoryViewProps> = ({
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

  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const enrichedRows = useMemo(() => {
    return records
      .filter((rec) => {
        if (isStudent && myStudent && rec.student_id !== myStudent.id) {
          return false;
        }
        return true;
      })
      .map((rec) => {
        const student = students.find((s) => s.id === rec.student_id);
        const sessionItem = sessions.find((s) => s.id === rec.session_id);
        const course = sessionItem
          ? courses.find((c) => c.id === sessionItem.course_id)
          : null;

        return {
          record: rec,
          student,
          sessionItem,
          course
        };
      });
  }, [records, students, sessions, courses, isStudent, myStudent]);

  const filteredRows = useMemo(() => {
    return enrichedRows.filter((item) => {
      if (courseFilter !== 'all' && item.course?.id !== courseFilter) {
        return false;
      }
      if (statusFilter !== 'all' && item.record.status !== statusFilter) {
        return false;
      }
      if (dateFilter && item.sessionItem?.attendance_date !== dateFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const nameMatch = item.student?.full_name.toLowerCase().includes(q);
        const nimMatch = item.student?.nim.includes(q);
        if (!nameMatch && !nimMatch) return false;
      }
      return true;
    });
  }, [enrichedRows, courseFilter, statusFilter, dateFilter, searchQuery]);

  return (
    <div className="space-y-6">
      <section className="stock p-6 space-y-4">
        <div className="border-b border-rule pb-3">
          <h1 className="text-xl sm:text-2xl font-semibold text-ink">Riwayat Absensi Perkuliahan</h1>
          <p className="text-sm text-muted mt-0.5">
            {isStudent
              ? 'Seluruh rekaman kehadiran perkuliahan Anda yang telah dicatat dosen.'
              : 'Daftar riwayat lengkap absensi mahasiswa berdasarkan mata kuliah dan tanggal sesi.'}
          </p>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="space-y-1">
            <label htmlFor="hist-course" className="block text-xs font-medium text-ink">
              Mata kuliah
            </label>
            <select
              id="hist-course"
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              className="input-field cursor-pointer"
            >
              <option value="all">Semua Mata Kuliah</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.course_code} - {c.course_name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="hist-status" className="block text-xs font-medium text-ink">
              Status kehadiran
            </label>
            <select
              id="hist-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input-field cursor-pointer"
            >
              <option value="all">Semua Status</option>
              <option value="present">Hadir</option>
              <option value="permission">Izin</option>
              <option value="sick">Sakit</option>
              <option value="absent">Alfa</option>
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="hist-date" className="block text-xs font-medium text-ink">
              Tanggal sesi
            </label>
            <input
              id="hist-date"
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="input-field font-mono"
            />
          </div>

          {!isStudent ? (
            <div className="space-y-1">
              <label htmlFor="hist-search" className="block text-xs font-medium text-ink">
                Cari mahasiswa
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-muted" aria-hidden="true" />
                <input
                  id="hist-search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Nama / NIM..."
                  className="input-field pl-8"
                />
              </div>
            </div>
          ) : (
            <div className="flex items-end">
              <button
                type="button"
                onClick={() => {
                  setCourseFilter('all');
                  setStatusFilter('all');
                  setDateFilter('');
                  setSearchQuery('');
                }}
                className="btn btn--quiet w-full"
              >
                Reset Filter
              </button>
            </div>
          )}
        </div>
      </section>

      <section className="stock p-0 overflow-hidden">
        {filteredRows.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Clock className="w-8 h-8 mx-auto text-muted" aria-hidden="true" />
            <p className="text-sm font-medium text-ink">Tidak ada catatan riwayat absensi</p>
            <p className="text-xs text-muted">Sesuaikan kriteria filter atau pastikan sesi telah dicatat.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th className="w-12 text-center">No</th>
                  {!isStudent && <th>NIM</th>}
                  {!isStudent && <th>Mahasiswa</th>}
                  <th>Mata Kuliah</th>
                  <th>Pertemuan</th>
                  <th>Tanggal</th>
                  <th>Status</th>
                  <th>Waktu Pencatatan</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((item, idx) => {
                  const statusInfo = STATUS_MAP[item.record.status];
                  return (
                    <tr key={item.record.id}>
                      <td className="text-center fig text-xs text-muted">{idx + 1}</td>
                      {!isStudent && (
                        <td className="fig font-mono text-xs">{item.student?.nim ?? '-'}</td>
                      )}
                      {!isStudent && (
                        <td className="font-semibold text-ink">{item.student?.full_name ?? '-'}</td>
                      )}
                      <td>
                        <span className="font-medium text-ink block">
                          {item.course?.course_name ?? 'Mata Kuliah'}
                        </span>
                        <span className="text-xs font-mono text-muted">
                          {item.course?.course_code ?? '-'}
                        </span>
                      </td>
                      <td className="fig">Ke-{item.sessionItem?.session_number ?? '-'}</td>
                      <td className="fig text-xs">{item.sessionItem?.attendance_date ?? '-'}</td>
                      <td>
                        <span className={statusInfo.cls}>{statusInfo.label}</span>
                      </td>
                      <td className="fig text-xs text-muted">
                        {new Date(item.record.recorded_at).toLocaleTimeString('id-ID', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
