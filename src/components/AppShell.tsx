import React from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  Clock,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  QrCode,
  Settings,
  User,
  Users
} from 'lucide-react';
import { AppPageId, AuthSession } from '../types/attendify';
import { BrandMark } from './BrandMark';

interface AppShellProps {
  session: AuthSession;
  currentPage: AppPageId;
  onNavigate: (page: AppPageId) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

interface NavItem {
  id: AppPageId;
  label: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>;
}

export const AppShell: React.FC<AppShellProps> = ({
  session,
  currentPage,
  onNavigate,
  onLogout,
  children
}) => {
  const getNavItems = (): NavItem[] => {
    if (session.role === 'admin') {
      return [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'students', label: 'Data Mahasiswa', icon: Users },
        { id: 'lecturers', label: 'Data Dosen', icon: GraduationCap },
        { id: 'qr-registration', label: 'Registrasi QR KTM', icon: QrCode },
        { id: 'courses', label: 'Mata Kuliah', icon: BookOpen },
        { id: 'attendance-sessions', label: 'Sesi Absensi', icon: CalendarCheck },
        { id: 'attendance-input', label: 'Pencatatan Absensi', icon: CheckCircle2 },
        { id: 'attendance-history', label: 'Riwayat Absensi', icon: Clock },
        { id: 'attendance-statistics', label: 'Statistik Kehadiran', icon: BarChart3 },
        { id: 'settings', label: 'Pengaturan & Audit', icon: Settings }
      ];
    }

    if (session.role === 'lecturer') {
      return [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'students', label: 'Mahasiswa', icon: Users },
        { id: 'courses', label: 'Mata Kuliah', icon: BookOpen },
        { id: 'attendance-sessions', label: 'Sesi Absensi', icon: CalendarCheck },
        { id: 'attendance-input', label: 'Catat Absensi', icon: CheckCircle2 },
        { id: 'attendance-history', label: 'Riwayat Absensi', icon: Clock },
        { id: 'attendance-statistics', label: 'Statistik', icon: BarChart3 }
      ];
    }

    // student role
    return [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'attendance-history', label: 'Riwayat Absensi', icon: Clock },
      { id: 'attendance-statistics', label: 'Statistik Kehadiran', icon: BarChart3 },
      { id: 'student-profile', label: 'Profil Saya', icon: User }
    ];
  };

  const navItems = getNavItems();

  const roleBadgeLabel = {
    admin: 'Administrator',
    lecturer: 'Dosen Pengampu',
    student: 'Mahasiswa'
  }[session.role];

  return (
    <div className="min-h-[100dvh] flex flex-col desk">
      {/* Top Header Bar */}
      <header className="sticky top-0 z-[var(--z-sticky-nav)] bg-cotton/95 backdrop-blur-sm border-b border-rule px-4 sm:px-8 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <BrandMark size={28} />
          <div>
            <span className="font-semibold text-base tracking-tight text-ink block leading-none">
              Attendify
            </span>
            <span className="text-xs text-muted">Sistem Manajemen Absensi</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex flex-col text-right">
            <span className="text-xs font-semibold text-ink">{session.profile.full_name}</span>
            <span className="text-[11px] text-muted">{roleBadgeLabel}</span>
          </div>
          <span className="stamp-coral text-[11px]">{roleBadgeLabel}</span>
          <button
            type="button"
            onClick={onLogout}
            className="btn btn--quiet min-h-[34px] px-2.5 text-xs text-ink-2"
            title="Keluar dari sesi"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Keluar</span>
          </button>
        </div>
      </header>

      {/* Main Responsive Grid Layout */}
      <div className="container max-w-7xl flex-1 py-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Sidebar Nav */}
        <nav
          aria-label="Menu Utama"
          className="md:col-span-3 lg:col-span-3 stock-flat p-3.5 space-y-1 overflow-x-auto md:overflow-visible"
        >
          <div className="px-2.5 py-1.5 text-xs font-medium text-muted hidden md:block">
            Menu utama
          </div>
          <div className="flex md:flex-col gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`btn w-full justify-start text-left min-h-[38px] px-3 text-xs sm:text-sm font-medium ${
                    isActive
                      ? 'btn--card text-ink font-semibold'
                      : 'bg-transparent text-ink-2 shadow-none hover:bg-paper-2'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0 text-muted" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="pt-3 mt-3 border-t border-rule hidden md:block px-2 text-[11px] text-muted space-y-1">
            <div className="flex items-center justify-between">
              <span>UTS Mandat:</span>
              <span className="font-mono text-ink">4 Konsep Aktif</span>
            </div>
            <p className="text-[10px] text-muted leading-tight">
              Bubble Sort manual, Try-Catch terstruktur, Regex validator, fungsi terpisah
            </p>
          </div>
        </nav>

        {/* Content Area */}
        <main className="md:col-span-9 lg:col-span-9 space-y-6">
          {children}
        </main>
      </div>

      {/* Footer */}
      <footer className="border-t border-rule bg-cotton/60 py-4 px-4 sm:px-8 text-xs text-muted flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Attendify v2.0, Academic UTS Project</span>
        </div>
        <span>Supabase PostgreSQL + QR KTM Authentication</span>
      </footer>
    </div>
  );
};
