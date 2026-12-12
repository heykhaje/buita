import React, { useMemo, useState } from 'react';
import { Check, Search } from 'lucide-react';
import {
  AttendanceRecord,
  AttendanceSession,
  AttendanceStatus,
  Course,
  Student
} from '../types/attendify';
import { createAttendance } from '../services/attendifyService';
import { bubbleSortStudents } from '../utils/bubbleSort';
import { handleDatabaseError } from '../utils/errorHandler';

interface AttendanceInputViewProps {
  students: Student[];
  courses: Course[];
  sessions: AttendanceSession[];
  records: AttendanceRecord[];
  initialSessionId?: string | null;
  onRefreshRecords: () => Promise<void>;
}

const STATUS_LABELS: Record<AttendanceStatus, string> = {
  present: 'Hadir',
  permission: 'Izin',
  sick: 'Sakit',
  absent: 'Alfa'
};

export const AttendanceInputView: React.FC<AttendanceInputViewProps> = ({
  students,
  courses,
  sessions,
  records,
  initialSessionId = null,
  onRefreshRecords
}) => {
  const [selectedSessionId, setSelectedSessionId] = useState<string>(
    initialSessionId ?? sessions[0]?.id ?? ''
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [savingStudentId, setSavingStudentId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeSession = sessions.find((s) => s.id === selectedSessionId) ?? null;
  const activeCourse = activeSession
    ? courses.find((c) => c.id === activeSession.course_id) ?? null
    : null;

  const sortedActiveStudents = useMemo(() => {
    const activeOnly = students.filter((s) => s.is_active);
    const filtered = activeOnly.filter((s) => {
      const q = searchTerm.trim().toLowerCase();
      return !q || s.full_name.toLowerCase().includes(q) || s.nim.includes(q);
    });
    return bubbleSortStudents(filtered, 'nim', 'asc').sorted;
  }, [students, searchTerm]);

  const getStudentStatus = (studentId: string): AttendanceStatus | null => {
    if (!selectedSessionId) return null;
    const match = records.find(
      (r) => r.session_id === selectedSessionId && r.student_id === studentId
    );
    return match ? match.status : null;
  };

  const handleMarkStatus = async (studentId: string, status: AttendanceStatus) => {
    if (!selectedSessionId) return;
    setErrorMsg(null);
    setSavingStudentId(studentId);
    try {
      await createAttendance({
        session_id: selectedSessionId,
        student_id: studentId,
        status
      });
      await onRefreshRecords();
    } catch (err) {
      setErrorMsg(handleDatabaseError(err, 'menyimpan status absensi'));
    } finally {
      setSavingStudentId(null);
    }
  };

  const handleMarkAllPresent = async () => {
    if (!selectedSessionId) return;
    setErrorMsg(null);
    setSavingStudentId('ALL');
    try {
      for (const s of sortedActiveStudents) {
        await createAttendance({
          session_id: selectedSessionId,
          student_id: s.id,
          status: 'present'
        });
      }
      await onRefreshRecords();
    } catch (err) {
      setErrorMsg(handleDatabaseError(err, 'menandai seluruh mahasiswa hadir'));
    } finally {
      setSavingStudentId(null);
    }
  };

  return (
    <div className="space-y-6">
      <section className="stock p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-rule pb-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-ink">Pencatatan Kehadiran</h1>
            <p className="text-sm text-muted mt-0.5">
              Pilih sesi perkuliahan dan catat status Hadir, Izin, Sakit, atau Alfa untuk setiap mahasiswa.
            </p>
          </div>

          {selectedSessionId && (
            <button
              type="button"
              disabled={savingStudentId === 'ALL'}
              onClick={() => void handleMarkAllPresent()}
              className="btn btn--card"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>{savingStudentId === 'ALL' ? 'Menyimpan...' : 'Tandai Semua Hadir'}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-7 space-y-1">
            <label htmlFor="input-session-select" className="block text-sm font-medium text-ink">
              Sesi perkuliahan
            </label>
            <select
              id="input-session-select"
              value={selectedSessionId}
              onChange={(e) => setSelectedSessionId(e.target.value)}
              className="input-field cursor-pointer"
            >
              {sessions.length === 0 && <option value="">Belum ada sesi tersedia</option>}
              {sessions.map((s) => {
                const c = courses.find((cr) => cr.id === s.course_id);
                return (
                  <option key={s.id} value={s.id}>
                    {c?.course_code ?? '-'} {c?.course_name ?? 'Kuliah'} - Pertemuan {s.session_number} ({s.attendance_date})
                  </option>
                );
              })}
            </select>
          </div>

          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-muted" aria-hidden="true" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari nama atau NIM mahasiswa..."
              className="input-field pl-9"
            />
          </div>
        </div>

        {activeSession && (
          <div className="well p-3 border border-rule flex flex-wrap items-center justify-between gap-2 text-xs text-ink-2">
            <span>
              Topik: <strong className="text-ink">{activeSession.topic}</strong>
            </span>
            <span className="font-mono">
              {activeCourse?.class_name ?? 'Reguler'} / Tanggal {activeSession.attendance_date}
            </span>
          </div>
        )}

        {errorMsg && (
          <div role="alert" className="p-3 rounded-input border border-error bg-paper text-xs text-error">
            {errorMsg}
          </div>
        )}
      </section>

      <section className="stock p-0 overflow-hidden">
        {!selectedSessionId ? (
          <div className="p-10 text-center text-sm text-muted">
            Buat sesi absensi terlebih dahulu pada halaman Sesi Absensi.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th className="w-12 text-center">No</th>
                  <th>NIM</th>
                  <th>Nama Mahasiswa</th>
                  <th>Status Saat Ini</th>
                  <th className="text-right">Pilih Kehadiran</th>
                </tr>
              </thead>
              <tbody>
                {sortedActiveStudents.map((student, idx) => {
                  const status = getStudentStatus(student.id);
                  const isRowBusy = savingStudentId === student.id;
                  return (
                    <tr key={student.id}>
                      <td className="text-center fig text-xs text-muted">{idx + 1}</td>
                      <td className="fig font-mono text-xs">{student.nim}</td>
                      <td className="font-medium text-ink">{student.full_name}</td>
                      <td>
                        {status ? (
                          <span
                            className={`text-xs font-medium ${
                              status === 'present'
                                ? 'stamp-coral'
                                : status === 'absent'
                                ? 'text-error'
                                : 'text-ink-2'
                            }`}
                          >
                            {STATUS_LABELS[status]}
                          </span>
                        ) : (
                          <span className="text-xs text-muted">Belum dicatat</span>
                        )}
                      </td>
                      <td className="text-right">
                        <div className="inline-flex groove gap-1">
                          {(['present', 'permission', 'sick', 'absent'] as AttendanceStatus[]).map(
                            (st) => (
                              <button
                                key={st}
                                type="button"
                                disabled={isRowBusy}
                                onClick={() => void handleMarkStatus(student.id, st)}
                                className={`btn min-h-[30px] px-2.5 text-xs ${
                                  status === st
                                    ? st === 'present'
                                      ? 'btn--ink font-semibold'
                                      : 'btn--card font-semibold'
                                    : 'bg-transparent text-muted shadow-none'
                                }`}
                              >
                                {STATUS_LABELS[st]}
                              </button>
                            )
                          )}
                        </div>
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
