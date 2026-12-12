import React, { useMemo } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  QrCode,
  ShieldCheck,
  XCircle
} from 'lucide-react';
import {
  AttendanceRecord,
  AttendanceSession,
  AttendanceStatus,
  AuthSession,
  Course,
  Student
} from '../types/attendify';
import { computeStudentStats } from '../services/attendifyService';

interface StudentDetailViewProps {
  session: AuthSession;
  student: Student;
  courses: Course[];
  sessions: AttendanceSession[];
  records: AttendanceRecord[];
  onBack: () => void;
  onRegisterKtm: (student: Student) => void;
}

const STATUS_TEXT: Record<AttendanceStatus, string> = {
  present: 'Hadir',
  permission: 'Izin',
  sick: 'Sakit',
  absent: 'Alfa'
};

export const StudentDetailView: React.FC<StudentDetailViewProps> = ({
  session,
  student,
  courses,
  sessions,
  records,
  onBack,
  onRegisterKtm
}) => {
  const isAdmin = session.role === 'admin';
  const overall = useMemo(
    () => computeStudentStats([student], records, sessions)[0],
    [student, records, sessions]
  );

  const perCourse = useMemo(() => {
    return courses.map((course) => {
      const stat = computeStudentStats([student], records, sessions, course.id)[0];
      return { course, stat };
    });
  }, [courses, student, records, sessions]);

  const history = useMemo(() => {
    const rows = records
      .filter((r) => r.student_id === student.id)
      .map((record) => {
        const sessionItem = sessions.find((s) => s.id === record.session_id) ?? null;
        const course = sessionItem
          ? courses.find((c) => c.id === sessionItem.course_id) ?? null
          : null;
        return { record, sessionItem, course };
      });

    return rows.sort((a, b) => {
      const da = a.sessionItem?.attendance_date ?? '';
      const db = b.sessionItem?.attendance_date ?? '';
      if (da < db) return 1;
      if (da > db) return -1;
      return 0;
    });
  }, [records, sessions, courses, student.id]);

  return (
    <div className="space-y-6">
      <section className="stock p-6 sm:p-7 space-y-4">
        <button type="button" onClick={onBack} className="btn btn--quiet min-h-[32px] px-2.5 text-xs">
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Daftar mahasiswa</span>
        </button>

        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-rule pb-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold text-ink">{student.full_name}</h1>
            <p className="text-sm font-mono text-muted">NIM {student.nim}</p>
            <p className="text-xs text-ink-2">
              {student.study_program ?? 'Program studi belum diisi'} · Kelas{' '}
              {student.class_name ?? 'belum diisi'}
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            {student.qr_code_hash ? (
              <span className="stamp-coral">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>KTM terdaftar</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs text-muted font-mono">
                <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Belum registrasi KTM</span>
              </span>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={() => onRegisterKtm(student)}
                className="btn btn--card min-h-[34px] px-3 text-xs"
              >
                <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Kelola QR KTM</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="well p-3 border border-rule">
            <span className="text-xs text-muted block">Persentase hadir</span>
            <span className="text-xl font-semibold fig text-ink">{overall.attendancePercentage}%</span>
          </div>
          <div className="well p-3 border border-rule">
            <span className="text-xs text-muted block">Hadir</span>
            <span className="text-xl font-semibold fig text-paid">{overall.presentCount}</span>
          </div>
          <div className="well p-3 border border-rule">
            <span className="text-xs text-muted block">Izin / Sakit</span>
            <span className="text-xl font-semibold fig text-ink">
              {overall.permissionCount + overall.sickCount}
            </span>
          </div>
          <div className="well p-3 border border-rule">
            <span className="text-xs text-muted block">Alfa</span>
            <span className="text-xl font-semibold fig text-error">{overall.absentCount}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
            {student.qr_registered_at
              ? `QR terdaftar ${new Date(student.qr_registered_at).toLocaleDateString('id-ID')}`
              : 'QR KTM belum terhubung'}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            {student.pin_hash ? 'PIN aktif (hash tersimpan)' : 'PIN belum disetel'}
          </span>
        </div>
      </section>

      <section className="stock p-0 overflow-hidden">
        <div className="p-5 border-b border-rule flex items-center justify-between">
          <h2 className="text-base font-semibold text-ink">Kehadiran per mata kuliah</h2>
          <span className="text-xs text-muted font-mono">{sessions.length} sesi total</span>
        </div>
        <div className="overflow-x-auto">
          <table className="ledger-table">
            <thead>
              <tr>
                <th>Mata kuliah</th>
                <th>Kelas</th>
                <th className="text-center">Pertemuan</th>
                <th className="text-center">Hadir</th>
                <th className="text-center">Izin</th>
                <th className="text-center">Sakit</th>
                <th className="text-center">Alfa</th>
                <th className="text-right">Persentase</th>
              </tr>
            </thead>
            <tbody>
              {perCourse.map(({ course, stat }) => (
                <tr key={course.id}>
                  <td>
                    <span className="font-medium text-ink block">{course.course_name}</span>
                    <span className="text-xs font-mono text-muted">{course.course_code}</span>
                  </td>
                  <td className="fig text-xs">{course.class_name}</td>
                  <td className="text-center fig">{stat.totalSessions}</td>
                  <td className="text-center fig text-paid font-semibold">{stat.presentCount}</td>
                  <td className="text-center fig">{stat.permissionCount}</td>
                  <td className="text-center fig">{stat.sickCount}</td>
                  <td className="text-center fig text-error">{stat.absentCount}</td>
                  <td className="text-right fig font-semibold text-ink">{stat.attendancePercentage}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="stock p-0 overflow-hidden">
        <div className="p-5 border-b border-rule flex items-center gap-2">
          <CalendarDays className="w-4 h-4 text-muted" aria-hidden="true" />
          <h2 className="text-base font-semibold text-ink">Riwayat kehadiran</h2>
        </div>
        {history.length === 0 ? (
          <div className="p-10 text-center space-y-1">
            <p className="text-sm font-medium text-ink">Belum ada catatan kehadiran</p>
            <p className="text-xs text-muted">Riwayat muncul setelah dosen mencatat sesi perkuliahan.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Mata kuliah</th>
                  <th>Pertemuan</th>
                  <th>Topik</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {history.map(({ record, sessionItem, course }) => (
                  <tr key={record.id}>
                    <td className="fig text-xs">{sessionItem?.attendance_date ?? '-'}</td>
                    <td className="text-ink">
                      {course?.course_name ?? '-'}
                      <span className="block text-xs font-mono text-muted">
                        {course?.course_code ?? ''}
                      </span>
                    </td>
                    <td className="fig">Ke-{sessionItem?.session_number ?? '-'}</td>
                    <td className="text-xs text-ink-2">{sessionItem?.topic ?? '-'}</td>
                    <td>
                      <span
                        className={
                          record.status === 'present'
                            ? 'stamp-coral text-[11px]'
                            : record.status === 'absent'
                            ? 'text-xs text-error font-medium'
                            : 'text-xs text-ink-2 font-medium'
                        }
                      >
                        {STATUS_TEXT[record.status]}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
