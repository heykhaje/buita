import React, { useEffect, useState } from 'react';
import {
  AppPageId,
  AttendanceRecord,
  AttendanceSession,
  AuthSession,
  Course,
  Profile,
  Student
} from './types/attendify';
import { LoginPage } from './pages/LoginPage';
import { AppShell } from './components/AppShell';
import { DashboardView } from './pages/DashboardView';
import { StudentsView } from './pages/StudentsView';
import { StudentDetailView } from './pages/StudentDetailView';
import { LecturersView } from './pages/LecturersView';
import { QrRegistrationView } from './pages/QrRegistrationView';
import { CoursesView } from './pages/CoursesView';
import { AttendanceSessionsView } from './pages/AttendanceSessionsView';
import { AttendanceInputView } from './pages/AttendanceInputView';
import { AttendanceHistoryView } from './pages/AttendanceHistoryView';
import { AttendanceStatsView } from './pages/AttendanceStatsView';
import { StudentProfileView } from './pages/StudentProfileView';
import { SettingsView } from './pages/SettingsView';
import {
  fetchAttendance,
  fetchAttendanceSessions,
  fetchCourses,
  fetchProfiles,
  fetchStudents
} from './services/attendifyService';
import { isSupabaseConfigured, supabase } from './services/supabaseClient';
import { handleDatabaseError } from './utils/errorHandler';

const SESSION_KEY = 'attendify_auth_session_v2';

export const App: React.FC = () => {
  const [session, setSession] = useState<AuthSession | null>(() => {
    try {
      const stored = localStorage.getItem(SESSION_KEY);
      return stored ? (JSON.parse(stored) as AuthSession) : null;
    } catch {
      return null;
    }
  });

  const [currentPage, setCurrentPage] = useState<AppPageId>('dashboard');
  const [selectedStudentForQr, setSelectedStudentForQr] = useState<Student | null>(null);
  const [selectedStudentDetail, setSelectedStudentDetail] = useState<Student | null>(null);
  const [selectedSessionForInput, setSelectedSessionForInput] = useState<string | null>(null);

  const [students, setStudents] = useState<Student[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const reloadAllData = async () => {
    try {
      const [stList, prList, crList, seList, rcList] = await Promise.all([
        fetchStudents(),
        fetchProfiles(),
        fetchCourses(),
        fetchAttendanceSessions(),
        fetchAttendance()
      ]);
      setStudents(stList);
      setProfiles(prList);
      setCourses(crList);
      setSessions(seList);
      setRecords(rcList);
    } catch (err) {
      console.error('Failed to load initial data:', handleDatabaseError(err, 'memuat data awal'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const bootstrap = async () => {
      if (isSupabaseConfigured && supabase) {
        await supabase.auth.getSession();
      }
      await reloadAllData();
    };
    void bootstrap();
  }, []);

  useEffect(() => {
    if (session) {
      void reloadAllData();
    }
    // reload whenever a new session is established so RLS-scoped data is fetched with its token
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  const handleAuthenticated = (newSession: AuthSession) => {
    setSession(newSession);
    localStorage.setItem(SESSION_KEY, JSON.stringify(newSession));
    setCurrentPage('dashboard');
  };

  const handleLogout = () => {
    if (isSupabaseConfigured && supabase) {
      void supabase.auth.signOut();
    }
    setSession(null);
    localStorage.removeItem(SESSION_KEY);
    setCurrentPage('login');
  };

  const handleSelectRegisterKtm = (student: Student) => {
    setSelectedStudentForQr(student);
    setCurrentPage('qr-registration');
  };

  const handleSelectDetail = (student: Student) => {
    setSelectedStudentDetail(student);
    setCurrentPage('student-detail');
  };

  const handleOpenInputForSession = (sessionId: string) => {
    setSelectedSessionForInput(sessionId);
    setCurrentPage('attendance-input');
  };

  if (isLoading) {
    return (
      <div className="min-h-[100dvh] desk flex flex-col items-center justify-center p-6 text-center space-y-3">
        <div className="w-8 h-8 border-2 border-ink border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium text-ink">Menyiapkan basis data Attendify...</p>
        <p className="text-xs text-muted">Memeriksa 29 mahasiswa awal dan skema tabel Supabase.</p>
      </div>
    );
  }

  if (!session) {
    return <LoginPage onAuthenticated={handleAuthenticated} />;
  }

  return (
    <AppShell
      session={session}
      currentPage={currentPage}
      onNavigate={setCurrentPage}
      onLogout={handleLogout}
    >
      {currentPage === 'dashboard' && (
        <DashboardView
          session={session}
          students={students}
          profiles={profiles}
          courses={courses}
          sessions={sessions}
          records={records}
          onNavigate={setCurrentPage}
        />
      )}

      {currentPage === 'students' && (
        <StudentsView
          session={session}
          students={students}
          onRefreshStudents={reloadAllData}
          onSelectRegisterKtm={handleSelectRegisterKtm}
          onSelectDetail={handleSelectDetail}
        />
      )}

      {currentPage === 'student-detail' &&
        (selectedStudentDetail ? (
          <StudentDetailView
            session={session}
            student={selectedStudentDetail}
            courses={courses}
            sessions={sessions}
            records={records}
            onBack={() => setCurrentPage('students')}
            onRegisterKtm={handleSelectRegisterKtm}
          />
        ) : (
          <StudentsView
            session={session}
            students={students}
            onRefreshStudents={reloadAllData}
            onSelectRegisterKtm={handleSelectRegisterKtm}
            onSelectDetail={handleSelectDetail}
          />
        ))}

      {currentPage === 'lecturers' && (
        <LecturersView
          session={session}
          profiles={profiles}
          onRefreshProfiles={reloadAllData}
        />
      )}

      {currentPage === 'qr-registration' && (
        <QrRegistrationView
          students={students}
          initialSelectedStudent={selectedStudentForQr}
          onRefreshStudents={reloadAllData}
        />
      )}

      {currentPage === 'courses' && (
        <CoursesView
          session={session}
          courses={courses}
          profiles={profiles}
          onRefreshCourses={reloadAllData}
        />
      )}

      {currentPage === 'attendance-sessions' && (
        <AttendanceSessionsView
          session={session}
          courses={courses}
          sessions={sessions}
          onRefreshSessions={reloadAllData}
          onOpenInputForSession={handleOpenInputForSession}
        />
      )}

      {currentPage === 'attendance-input' && (
        <AttendanceInputView
          students={students}
          courses={courses}
          sessions={sessions}
          records={records}
          initialSessionId={selectedSessionForInput}
          onRefreshRecords={reloadAllData}
        />
      )}

      {currentPage === 'attendance-history' && (
        <AttendanceHistoryView
          session={session}
          students={students}
          courses={courses}
          sessions={sessions}
          records={records}
        />
      )}

      {currentPage === 'attendance-statistics' && (
        <AttendanceStatsView
          session={session}
          students={students}
          courses={courses}
          sessions={sessions}
          records={records}
        />
      )}

      {currentPage === 'student-profile' && (
        <StudentProfileView
          session={session}
          students={students}
          courses={courses}
          sessions={sessions}
          records={records}
        />
      )}

      {currentPage === 'settings' && (
        <SettingsView profiles={profiles} onRefreshProfiles={reloadAllData} />
      )}
    </AppShell>
  );
};
