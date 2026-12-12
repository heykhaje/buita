import React from 'react';
import { CheckCircle2, QrCode, ShieldCheck, User } from 'lucide-react';
import {
  AttendanceRecord,
  AttendanceSession,
  AuthSession,
  Course,
  Student
} from '../types/attendify';
import { computeStudentStats } from '../services/attendifyService';

interface StudentProfileViewProps {
  session: AuthSession;
  students: Student[];
  courses: Course[];
  sessions: AttendanceSession[];
  records: AttendanceRecord[];
}

export const StudentProfileView: React.FC<StudentProfileViewProps> = ({
  session,
  students,
  courses,
  sessions,
  records
}) => {
  const myStudent = students.find(
    (s) => s.id === session.studentId || s.profile_id === session.profile.id
  );

  if (!myStudent) {
    return (
      <section className="stock p-8 text-center space-y-2">
        <User className="w-8 h-8 mx-auto text-muted" aria-hidden="true" />
        <h1 className="text-lg font-semibold text-ink">Profil mahasiswa tidak ditemukan</h1>
        <p className="text-sm text-muted">Silakan login kembali menggunakan QR KTM Anda.</p>
      </section>
    );
  }

  const [stats] = computeStudentStats([myStudent], records, sessions);

  return (
    <div className="space-y-6">
      <section className="stock p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-rule pb-5">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold text-ink">{myStudent.full_name}</h1>
            <p className="text-sm font-mono text-muted">NIM {myStudent.nim}</p>
          </div>
          {myStudent.qr_code_hash ? (
            <span className="stamp-coral">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>KTM Terverifikasi</span>
            </span>
          ) : (
            <span className="text-xs text-muted font-mono">Belum registrasi KTM</span>
          )}
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          <div className="well p-4 border border-rule">
            <dt className="text-xs text-muted">Program studi</dt>
            <dd className="font-semibold text-ink mt-1">
              {myStudent.study_program ?? 'Belum dilengkapi administrator'}
            </dd>
          </div>

          <div className="well p-4 border border-rule">
            <dt className="text-xs text-muted">Kelas</dt>
            <dd className="font-semibold text-ink mt-1">
              {myStudent.class_name ?? 'Belum dilengkapi administrator'}
            </dd>
          </div>

          <div className="well p-4 border border-rule">
            <dt className="text-xs text-muted">Email akademik</dt>
            <dd className="font-semibold text-ink mt-1 break-all">
              {myStudent.email ?? 'Belum dilengkapi administrator'}
            </dd>
          </div>

          <div className="well p-4 border border-rule">
            <dt className="text-xs text-muted">Status QR KTM</dt>
            <dd className="font-semibold text-ink mt-1 flex items-center gap-1.5">
              <QrCode className="w-4 h-4 text-muted" aria-hidden="true" />
              <span>{myStudent.qr_code_hash ? 'Aktif dan Terdaftar' : 'Belum Terdaftar'}</span>
            </dd>
          </div>

          <div className="well p-4 border border-rule">
            <dt className="text-xs text-muted">Tanggal registrasi QR</dt>
            <dd className="font-mono text-ink mt-1">
              {myStudent.qr_registered_at
                ? new Date(myStudent.qr_registered_at).toLocaleDateString('id-ID')
                : '-'}
            </dd>
          </div>

          <div className="well p-4 border border-rule">
            <dt className="text-xs text-muted">Keamanan PIN</dt>
            <dd className="font-semibold text-ink mt-1 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-paid" aria-hidden="true" />
              <span>{myStudent.pin_hash ? 'PIN 6 Digit Aktif (Hash)' : 'Belum disetel'}</span>
            </dd>
          </div>
        </dl>
      </section>

      <section className="stock p-6 space-y-4">
        <h2 className="text-base font-semibold text-ink border-b border-rule pb-3">
          Ringkasan Kehadiran Mahasiswa
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
          <div className="well p-3 border border-rule">
            <span className="text-xs text-muted block">Pertemuan</span>
            <span className="text-xl font-semibold fig text-ink">{stats.totalSessions}</span>
          </div>
          <div className="well p-3 border border-rule">
            <span className="text-xs text-muted block">Hadir</span>
            <span className="text-xl font-semibold fig text-paid">{stats.presentCount}</span>
          </div>
          <div className="well p-3 border border-rule">
            <span className="text-xs text-muted block">Izin</span>
            <span className="text-xl font-semibold fig text-ink">{stats.permissionCount}</span>
          </div>
          <div className="well p-3 border border-rule">
            <span className="text-xs text-muted block">Sakit</span>
            <span className="text-xl font-semibold fig text-ink">{stats.sickCount}</span>
          </div>
          <div className="well p-3 border border-rule">
            <span className="text-xs text-muted block">Persentase</span>
            <span className="text-xl font-semibold fig text-ink">{stats.attendancePercentage}%</span>
          </div>
        </div>
        <p className="text-xs text-muted">
          Catatan: Mahasiswa hanya memiliki hak lihat dan tidak dapat mengubah status kehadirannya sendiri.
        </p>
      </section>

      <section className="stock p-6 space-y-3">
        <h2 className="text-base font-semibold text-ink">Daftar Mata Kuliah Terdaftar</h2>
        <div className="overflow-x-auto">
          <table className="ledger-table">
            <thead>
              <tr>
                <th>Kode</th>
                <th>Mata Kuliah</th>
                <th>Kelas</th>
                <th>Semester</th>
              </tr>
            </thead>
            <tbody>
              {courses.map((c) => (
                <tr key={c.id}>
                  <td className="fig font-mono text-xs">{c.course_code}</td>
                  <td className="font-medium text-ink">{c.course_name}</td>
                  <td className="fig text-xs">{c.class_name}</td>
                  <td className="fig text-xs">Semester {c.semester}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
