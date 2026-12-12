import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarCheck,
  CheckCircle,
  Clock,
  Sparkles,
  Users,
  XCircle
} from 'lucide-react';
import {
  AppPageId,
  AttendanceRecord,
  AttendanceSession,
  AuthSession,
  Course,
  Profile,
  Student
} from '../types/attendify';
import { calculateAttendancePercentage } from '../services/attendifyService';

interface DashboardViewProps {
  session: AuthSession;
  students: Student[];
  profiles: Profile[];
  courses: Course[];
  sessions: AttendanceSession[];
  records: AttendanceRecord[];
  onNavigate: (page: AppPageId) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  session,
  students,
  profiles,
  courses,
  sessions,
  records,
  onNavigate
}) => {
  const isStudent = session.role === 'student';
  const myStudent = isStudent
    ? students.find((s) => s.id === session.studentId || s.profile_id === session.profile.id)
    : null;

  // Filter records based on role
  const relevantRecords = isStudent && myStudent
    ? records.filter((r) => r.student_id === myStudent.id)
    : records;

  const totalStudents = students.length;
  const totalLecturers = profiles.filter((p) => p.role === 'lecturer').length || 1;
  const totalCourses = courses.length;
  const totalSessions = sessions.length;

  const presentCount = relevantRecords.filter((r) => r.status === 'present').length;
  const permissionCount = relevantRecords.filter((r) => r.status === 'permission').length;
  const sickCount = relevantRecords.filter((r) => r.status === 'sick').length;
  const absentCount = relevantRecords.filter((r) => r.status === 'absent').length;

  const totalAttendanceEntries = presentCount + permissionCount + sickCount + absentCount;
  const overallPercentage = calculateAttendancePercentage(
    presentCount,
    isStudent ? totalSessions || relevantRecords.length : totalAttendanceEntries || 1
  );

  const registeredKtmCount = students.filter((s) => Boolean(s.qr_code_hash)).length;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section className="stock p-6 sm:p-7 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-ink">
              {isStudent
                ? `Halo, ${myStudent?.full_name ?? session.profile.full_name}`
                : `Dasbor ${session.role === 'admin' ? 'Administrator' : 'Dosen'}`}
            </h1>
            <p className="text-sm text-ink-2 mt-1">
              {isStudent
                ? `NIM ${myStudent?.nim ?? '-'} · Kelas ${myStudent?.class_name ?? 'Reguler'} · Status KTM: ${
                    myStudent?.qr_code_hash ? 'Terdaftar' : 'Belum Registrasi'
                  }`
                : 'Ringkasan aktivitas perkuliahan, status absensi, dan registrasi QR KTM.'}
            </p>
          </div>
          <span className="stamp-coral">Sistem Aktif</span>
        </div>
      </section>

      {/* KPI Stats Grid */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {!isStudent ? (
          <>
            <div className="stock-flat p-4 space-y-1">
              <div className="flex items-center justify-between text-muted text-xs">
                <span>Total Mahasiswa</span>
                <Users className="w-4 h-4" aria-hidden="true" />
              </div>
              <p className="text-2xl font-semibold fig text-ink">{totalStudents}</p>
              <p className="text-[11px] text-muted">
                {registeredKtmCount} terdaftar QR KTM ({Math.round((registeredKtmCount / (totalStudents || 1)) * 100)}%)
              </p>
            </div>

            <div className="stock-flat p-4 space-y-1">
              <div className="flex items-center justify-between text-muted text-xs">
                <span>Dosen Pengampu</span>
                <Sparkles className="w-4 h-4" aria-hidden="true" />
              </div>
              <p className="text-2xl font-semibold fig text-ink">{totalLecturers}</p>
              <p className="text-[11px] text-muted">Akun akademik aktif</p>
            </div>

            <div className="stock-flat p-4 space-y-1">
              <div className="flex items-center justify-between text-muted text-xs">
                <span>Mata Kuliah</span>
                <BookOpen className="w-4 h-4" aria-hidden="true" />
              </div>
              <p className="text-2xl font-semibold fig text-ink">{totalCourses}</p>
              <p className="text-[11px] text-muted">{totalSessions} sesi pertemuan dibuat</p>
            </div>

            <div className="stock-flat p-4 space-y-1">
              <div className="flex items-center justify-between text-muted text-xs">
                <span>Rerata Kehadiran</span>
                <CheckCircle className="w-4 h-4" aria-hidden="true" />
              </div>
              <p className="text-2xl font-semibold fig text-ink">{overallPercentage}%</p>
              <p className="text-[11px] text-muted">Dari {totalAttendanceEntries} entri absensi</p>
            </div>
          </>
        ) : (
          <>
            <div className="stock-flat p-4 space-y-1">
              <div className="flex items-center justify-between text-muted text-xs">
                <span>Persentase Kehadiran</span>
                <CheckCircle className="w-4 h-4" aria-hidden="true" />
              </div>
              <p className="text-2xl font-semibold fig text-ink">{overallPercentage}%</p>
              <p className="text-[11px] text-muted">
                {presentCount} dari {totalSessions} total pertemuan
              </p>
            </div>

            <div className="stock-flat p-4 space-y-1">
              <div className="flex items-center justify-between text-muted text-xs">
                <span>Sesi Hadir</span>
                <CheckCircle className="w-4 h-4 text-paid" aria-hidden="true" />
              </div>
              <p className="text-2xl font-semibold fig text-ink">{presentCount}</p>
              <p className="text-[11px] text-muted">Pertemuan diikuti</p>
            </div>

            <div className="stock-flat p-4 space-y-1">
              <div className="flex items-center justify-between text-muted text-xs">
                <span>Izin & Sakit</span>
                <AlertTriangle className="w-4 h-4 text-warning" aria-hidden="true" />
              </div>
              <p className="text-2xl font-semibold fig text-ink">{permissionCount + sickCount}</p>
              <p className="text-[11px] text-muted">
                {permissionCount} izin · {sickCount} sakit
              </p>
            </div>

            <div className="stock-flat p-4 space-y-1">
              <div className="flex items-center justify-between text-muted text-xs">
                <span>Tanpa Keterangan (Alfa)</span>
                <XCircle className="w-4 h-4 text-error" aria-hidden="true" />
              </div>
              <p className="text-2xl font-semibold fig text-ink">{absentCount}</p>
              <p className="text-[11px] text-muted">Sesi tidak hadir</p>
            </div>
          </>
        )}
      </section>

      {/* Attendance Breakdown Card */}
      <section className="stock p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule pb-3">
          <div>
            <h2 className="text-base font-semibold text-ink">Distribusi Status Kehadiran</h2>
            <p className="text-xs text-muted">
              {isStudent ? 'Catatan absensi pribadi Anda' : 'Rekapitulasi seluruh sesi perkuliahan'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('attendance-statistics')}
            className="btn btn--quiet min-h-[32px] px-2.5 text-xs"
          >
            <span>Buka Analisis Lengkap</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
          <div className="well p-3 border border-rule">
            <span className="text-xs text-muted block mb-1">Hadir (Present)</span>
            <span className="text-2xl font-semibold fig text-ink block">{presentCount}</span>
            <span className="text-[11px] text-paid font-medium">Hadir perkuliahan</span>
          </div>

          <div className="well p-3 border border-rule">
            <span className="text-xs text-muted block mb-1">Izin (Permission)</span>
            <span className="text-2xl font-semibold fig text-ink block">{permissionCount}</span>
            <span className="text-[11px] text-ink-2 font-medium">Izin resmi</span>
          </div>

          <div className="well p-3 border border-rule">
            <span className="text-xs text-muted block mb-1">Sakit (Sick)</span>
            <span className="text-2xl font-semibold fig text-ink block">{sickCount}</span>
            <span className="text-[11px] text-ink-2 font-medium">Keterangan sakit</span>
          </div>

          <div className="well p-3 border border-rule">
            <span className="text-xs text-muted block mb-1">Alfa (Absent)</span>
            <span className="text-2xl font-semibold fig text-ink block">{absentCount}</span>
            <span className="text-[11px] text-error font-medium">Tanpa keterangan</span>
          </div>
        </div>

        {/* Visual Distribution Bar */}
        <div className="space-y-2 pt-2">
          <div className="flex justify-between text-xs text-muted">
            <span>Rasio Kehadiran</span>
            <span className="fig font-mono">{overallPercentage}%</span>
          </div>
          <div className="h-3 w-full rounded-full bg-paper-2 overflow-hidden flex">
            <div
              style={{ width: `${(presentCount / (totalAttendanceEntries || 1)) * 100}%` }}
              className="bg-paid"
              title={`Hadir: ${presentCount}`}
            />
            <div
              style={{ width: `${(permissionCount / (totalAttendanceEntries || 1)) * 100}%` }}
              className="bg-accent"
              title={`Izin: ${permissionCount}`}
            />
            <div
              style={{ width: `${(sickCount / (totalAttendanceEntries || 1)) * 100}%` }}
              className="bg-rule-2"
              title={`Sakit: ${sickCount}`}
            />
            <div
              style={{ width: `${(absentCount / (totalAttendanceEntries || 1)) * 100}%` }}
              className="bg-error"
              title={`Alfa: ${absentCount}`}
            />
          </div>
        </div>
      </section>

      {/* Recent Activity / Sessions Ledger */}
      <section className="stock p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-rule pb-3">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-muted" aria-hidden="true" />
            <h2 className="text-base font-semibold text-ink">Sesi Pertemuan Terbaru</h2>
          </div>
          {!isStudent && (
            <button
              type="button"
              onClick={() => onNavigate('attendance-sessions')}
              className="btn btn--quiet min-h-[32px] px-2.5 text-xs"
            >
              <span>Kelola Sesi</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {sessions.length === 0 ? (
          <div className="well p-8 text-center space-y-2">
            <CalendarCheck className="w-8 h-8 mx-auto text-muted" aria-hidden="true" />
            <p className="text-sm font-medium text-ink">Belum ada sesi absensi perkuliahan</p>
            <p className="text-xs text-muted max-w-sm mx-auto">
              {isStudent
                ? 'Dosen belum membuka sesi absensi untuk mata kuliah yang Anda ikuti.'
                : 'Buat sesi absensi baru pada menu Sesi Absensi untuk mulai mencatat kehadiran mahasiswa.'}
            </p>
            {!isStudent && (
              <button
                type="button"
                onClick={() => onNavigate('attendance-sessions')}
                className="btn btn--ink min-h-[34px] text-xs mt-3"
              >
                Buat Sesi Pertama
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Mata Kuliah</th>
                  <th>Pertemuan</th>
                  <th>Tanggal</th>
                  <th>Topik Perkuliahan</th>
                  <th className="text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {sessions.slice(0, 5).map((sessionItem) => {
                  const course = courses.find((c) => c.id === sessionItem.course_id);
                  return (
                    <tr key={sessionItem.id}>
                      <td className="font-medium text-ink">
                        {course?.course_name ?? 'Mata Kuliah'}
                        <span className="block text-xs text-muted font-mono">
                          {course?.course_code ?? '-'} · Kelas {course?.class_name ?? '-'}
                        </span>
                      </td>
                      <td className="fig">Ke-{sessionItem.session_number}</td>
                      <td className="fig text-xs">{sessionItem.attendance_date}</td>
                      <td className="max-w-xs truncate text-xs text-ink-2">{sessionItem.topic}</td>
                      <td className="text-right">
                        <button
                          type="button"
                          onClick={() => onNavigate('attendance-input')}
                          className="btn btn--quiet min-h-[30px] px-2 text-xs"
                        >
                          Catat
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
  );
};
