import React, { useState } from 'react';
import { CalendarCheck, CheckCircle2, Plus } from 'lucide-react';
import { AttendanceSession, AuthSession, Course } from '../types/attendify';
import { createAttendanceSession } from '../services/attendifyService';
import { handleDatabaseError } from '../utils/errorHandler';

interface AttendanceSessionsViewProps {
  session: AuthSession;
  courses: Course[];
  sessions: AttendanceSession[];
  onRefreshSessions: () => Promise<void>;
  onOpenInputForSession: (sessionId: string) => void;
}

export const AttendanceSessionsView: React.FC<AttendanceSessionsViewProps> = ({
  session,
  courses,
  sessions,
  onRefreshSessions,
  onOpenInputForSession
}) => {
  const [courseId, setCourseId] = useState(courses[0]?.id ?? '');
  const [sessionNumber, setSessionNumber] = useState(1);
  const [attendanceDate, setAttendanceDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [topic, setTopic] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsBusy(true);
    try {
      await createAttendanceSession({
        course_id: courseId,
        session_number: sessionNumber,
        attendance_date: attendanceDate,
        topic,
        created_by: session.profile.id
      });
      await onRefreshSessions();
      setTopic('');
      setSessionNumber((n) => n + 1);
    } catch (err) {
      setErrorMsg(handleDatabaseError(err, 'membuat sesi absensi'));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="stock p-6 space-y-2">
        <h1 className="text-xl sm:text-2xl font-semibold text-ink">Sesi Perkuliahan & Absensi</h1>
        <p className="text-sm text-muted">
          Buat pertemuan perkuliahan baru untuk mencatat kehadiran mahasiswa.
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 stock p-6 space-y-4">
          <h2 className="text-base font-semibold text-ink border-b border-rule pb-3">
            Buat Sesi Baru
          </h2>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1">
              <label htmlFor="sess-course" className="block text-sm font-medium text-ink">
                Mata kuliah
              </label>
              <select
                id="sess-course"
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                required
                className="input-field cursor-pointer"
              >
                {courses.length === 0 && <option value="">Belum ada mata kuliah</option>}
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.course_code} - {c.course_name} ({c.class_name})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="sess-num" className="block text-sm font-medium text-ink">
                  Pertemuan ke
                </label>
                <input
                  id="sess-num"
                  type="number"
                  min={1}
                  max={32}
                  required
                  value={sessionNumber}
                  onChange={(e) => setSessionNumber(Number(e.target.value))}
                  className="input-field font-mono"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="sess-date" className="block text-sm font-medium text-ink">
                  Tanggal
                </label>
                <input
                  id="sess-date"
                  type="date"
                  required
                  value={attendanceDate}
                  onChange={(e) => setAttendanceDate(e.target.value)}
                  className="input-field font-mono"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="sess-topic" className="block text-sm font-medium text-ink">
                Topik perkuliahan
              </label>
              <input
                id="sess-topic"
                type="text"
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Contoh: Implementasi Bubble Sort & Regex"
                className="input-field"
              />
            </div>

            {errorMsg && (
              <div role="alert" className="p-3 rounded-input border border-error bg-paper text-xs text-error">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={isBusy || !courseId}
              className="btn btn--ink w-full"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{isBusy ? 'Membuat sesi...' : 'Buka Sesi Absensi'}</span>
            </button>
          </form>
        </section>

        <section className="lg:col-span-7 stock p-0 overflow-hidden">
          <div className="p-5 border-b border-rule flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">Daftar Sesi Tersedia</h2>
            <span className="text-xs text-muted font-mono">{sessions.length} sesi</span>
          </div>

          {sessions.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <CalendarCheck className="w-8 h-8 mx-auto text-muted" aria-hidden="true" />
              <p className="text-sm font-medium text-ink">Belum ada sesi pertemuan</p>
              <p className="text-xs text-muted">Gunakan formulir di samping untuk membuat sesi baru.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="ledger-table">
                <thead>
                  <tr>
                    <th>Mata Kuliah</th>
                    <th>Pertemuan</th>
                    <th>Tanggal</th>
                    <th>Topik</th>
                    <th className="text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.map((item) => {
                    const course = courses.find((c) => c.id === item.course_id);
                    return (
                      <tr key={item.id}>
                        <td>
                          <span className="font-medium text-ink block">{course?.course_name ?? '-'}</span>
                          <span className="text-xs font-mono text-muted">{course?.course_code ?? '-'}</span>
                        </td>
                        <td className="fig">Ke-{item.session_number}</td>
                        <td className="fig text-xs">{item.attendance_date}</td>
                        <td className="text-xs text-ink-2">{item.topic}</td>
                        <td className="text-right">
                          <button
                            type="button"
                            onClick={() => onOpenInputForSession(item.id)}
                            className="btn btn--card min-h-[30px] px-2.5 text-xs"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Catat Hadir</span>
                          </button>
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
    </div>
  );
};
