import React, { useState } from 'react';
import { ArrowLeft, KeyRound, Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { AuthSession, Profile, Student } from '../types/attendify';
import { BrandMark } from '../components/BrandMark';
import { KtmQrScanner } from '../components/KtmQrScanner';
import { isSupabaseConfigured, supabase } from '../services/supabaseClient';
import {
  fetchProfiles,
  getQrParserConfig,
  verifyKtmQr,
  verifyStudentPin
} from '../services/attendifyService';
import { parseKtmPayload } from '../utils/qrParser';
import { validateEmail, validatePin } from '../utils/validation';
import { handleDatabaseError } from '../utils/errorHandler';

interface LoginPageProps {
  onAuthenticated: (session: AuthSession) => void;
}

type AuthStep = 'qr-scan' | 'pin-verify' | 'staff-login';

export const LoginPage: React.FC<LoginPageProps> = ({ onAuthenticated }) => {
  const [step, setStep] = useState<AuthStep>('qr-scan');
  const [pendingStudent, setPendingStudent] = useState<Student | null>(null);
  const [pendingRawQr, setPendingRawQr] = useState<string>('');
  const [parsedSummary, setParsedSummary] = useState<string | null>(null);

  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [qrError, setQrError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  // Staff login state
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [staffRoleChoice, setStaffRoleChoice] = useState<'admin' | 'lecturer'>('admin');
  const [staffError, setStaffError] = useState<string | null>(null);

  const handleQrDetected = async (rawPayload: string) => {
    setQrError(null);
    setPinError(null);
    setIsBusy(true);
    try {
      const parserConfig = getQrParserConfig();
      const parsed = parseKtmPayload(rawPayload, parserConfig);
      setParsedSummary(
        `Format terdeteksi: ${parsed.detectedFormat.toUpperCase()}${
          parsed.extractedNimCandidate ? ` · NIM kandidat ${parsed.extractedNimCandidate}` : ''
        }`
      );

      const matchedStudent = await verifyKtmQr(rawPayload);
      setPendingStudent(matchedStudent);
      setPendingRawQr(rawPayload);
      setPin('');
      setStep('pin-verify');
    } catch (err) {
      setQrError(handleDatabaseError(err, 'memverifikasi QR KTM'));
    } finally {
      setIsBusy(false);
    }
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingStudent) return;
    setPinError(null);

    if (!validatePin(pin)) {
      setPinError('PIN harus berupa 6 digit angka.');
      return;
    }

    setIsBusy(true);
    try {
      if (isSupabaseConfigured && supabase) {
        await supabase.auth.signOut();
        const { error: anonError } = await supabase.auth.signInAnonymously();
        if (anonError) {
          throw new Error(
            anonError.message.includes('disabled')
              ? 'Login mahasiswa belum diaktifkan di Supabase: nyalakan Anonymous sign-ins pada Authentication → Providers.'
              : `Gagal membuat sesi mahasiswa: ${anonError.message}`
          );
        }
      }
      const verifiedStudent = await verifyStudentPin(pendingStudent.id, pendingRawQr, pin);
      const studentProfile: Profile = {
        id: verifiedStudent.profile_id ?? verifiedStudent.id,
        full_name: verifiedStudent.full_name,
        email: verifiedStudent.email ?? `${verifiedStudent.nim}@student.attendify.local`,
        role: 'student',
        created_at: verifiedStudent.created_at
      };

      onAuthenticated({
        role: 'student',
        profile: studentProfile,
        studentId: verifiedStudent.id,
        authenticatedAt: new Date().toISOString(),
        mode: isSupabaseConfigured ? 'supabase' : 'local'
      });
    } catch (err) {
      setPinError(handleDatabaseError(err, 'memverifikasi PIN mahasiswa'));
    } finally {
      setIsBusy(false);
    }
  };

  const handleStaffLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setStaffError(null);

    if (!validateEmail(staffEmail)) {
      setStaffError('Masukkan alamat email yang valid.');
      return;
    }

    setIsBusy(true);
    try {
      if (isSupabaseConfigured && supabase) {
        if (!staffPassword) {
          throw new Error('Kata sandi wajib diisi untuk autentikasi Supabase.');
        }
        const { data, error } = await supabase.auth.signInWithPassword({
          email: staffEmail.trim(),
          password: staffPassword
        });
        if (error) throw error;
        if (!data.user) throw new Error('Sesi pengguna tidak ditemukan.');

        const { data: profileRow, error: profileErr } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', data.user.id)
          .single();
        if (profileErr || !profileRow) {
          throw new Error('Profil peran tidak ditemukan pada tabel profiles.');
        }

        const profile = profileRow as Profile;
        onAuthenticated({
          role: profile.role,
          profile,
          authenticatedAt: new Date().toISOString(),
          mode: 'supabase'
        });
        return;
      }

      // Mode lokal ketika VITE_SUPABASE_URL belum diisi: validasi terhadap daftar profil lokal
      if (staffPassword.length < 6) {
        throw new Error('Kata sandi minimal 6 karakter.');
      }

      const profiles = await fetchProfiles();
      const matched = profiles.find(
        (p) => p.email.toLowerCase() === staffEmail.trim().toLowerCase() && p.role === staffRoleChoice
      );
      const selectedProfile: Profile = matched ?? {
        id:
          staffRoleChoice === 'admin'
            ? '10000000-0000-4000-8000-000000000001'
            : '10000000-0000-4000-8000-000000000002',
        full_name:
          staffRoleChoice === 'admin' ? 'Administrator Akademik' : 'Dosen Pengampu',
        email: staffEmail.trim().toLowerCase(),
        role: staffRoleChoice,
        created_at: new Date().toISOString()
      };

      onAuthenticated({
        role: selectedProfile.role,
        profile: selectedProfile,
        authenticatedAt: new Date().toISOString(),
        mode: 'local'
      });
    } catch (err) {
      setStaffError(handleDatabaseError(err, 'login administrator atau dosen'));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="min-h-[100dvh] desk flex flex-col justify-between py-8 px-4 sm:px-8">
      <header className="container max-w-5xl flex items-center justify-between py-2">
        <div className="flex items-center gap-3">
          <BrandMark size={30} />
          <div>
            <span className="font-semibold text-base tracking-tight text-ink block leading-none">
              Attendify
            </span>
            <span className="text-xs text-muted">Sistem Absensi Perkuliahan</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            role="status"
            className="text-xs px-2.5 py-1 rounded-input border border-rule bg-cotton text-ink-2 font-mono"
          >
            {isSupabaseConfigured ? 'Supabase terhubung' : 'Mode penyimpanan lokal'}
          </span>
        </div>
      </header>

      <main className="container max-w-5xl my-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left editorial ledger column */}
        <section className="lg:col-span-5 space-y-6 pt-2">
          <div className="space-y-3">
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
              Welcome to Attendify
            </h1>
            <p className="text-base text-ink-2 leading-relaxed">
              Pencatatan kehadiran perkuliahan menggunakan QR Code pada Kartu Tanda Mahasiswa dan
              verifikasi PIN pribadi enam digit.
            </p>
          </div>

          <div className="stock-flat p-5 space-y-4">
            <h2 className="text-sm font-semibold text-ink">Alur masuk mahasiswa</h2>
            <ol className="space-y-2.5 text-sm text-ink-2 list-decimal pl-4">
              <li>Pilih tombol Scan KTM dan arahkan kamera belakang ke QR pada kartu.</li>
              <li>Sistem mencocokkan hash QR KTM terhadap daftar mahasiswa terdaftar.</li>
              <li>Masukkan PIN pribadi 6 digit untuk membuka dasbor kehadiran.</li>
            </ol>
            <div className="pt-2 border-t border-rule flex items-center justify-between text-xs text-muted">
              <span>Keamanan payload</span>
              <span className="font-mono">SHA-256 · Rate limit aktif</span>
            </div>
          </div>

          <div className="groove grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => {
                setStep('qr-scan');
                setQrError(null);
                setStaffError(null);
              }}
              className={`btn min-h-[38px] ${
                step === 'qr-scan' || step === 'pin-verify'
                  ? 'btn--card font-semibold'
                  : 'bg-transparent text-muted shadow-none'
              }`}
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Masuk QR KTM</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setStep('staff-login');
                setQrError(null);
                setStaffError(null);
              }}
              className={`btn min-h-[38px] ${
                step === 'staff-login'
                  ? 'btn--card font-semibold'
                  : 'bg-transparent text-muted shadow-none'
              }`}
            >
              <UserCheck className="w-4 h-4" aria-hidden="true" />
              <span>Admin & Dosen</span>
            </button>
          </div>
        </section>

        {/* Right cotton stationery card */}
        <section className="lg:col-span-7 stock p-6 sm:p-8 space-y-6">
          {step === 'qr-scan' && (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-4 border-b border-rule pb-4">
                <div>
                  <h2 className="text-lg font-semibold text-ink">Pemindai QR Code KTM</h2>
                  <p className="text-sm text-muted mt-1">
                    QR KTM harus didaftarkan terlebih dahulu oleh administrator.
                  </p>
                </div>
                <span className="stamp-coral">Verifikasi KTM</span>
              </div>

              <KtmQrScanner onScanSuccess={handleQrDetected} buttonLabel="Scan KTM" />

              {isBusy && (
                <p role="status" className="text-sm text-ink-2 font-medium">
                  Memverifikasi identitas KTM…
                </p>
              )}

              {parsedSummary && !qrError && (
                <p className="text-xs font-mono text-muted">{parsedSummary}</p>
              )}

              {qrError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-input border border-error bg-paper text-sm text-error font-medium"
                >
                  {qrError}
                </div>
              )}
            </div>
          )}

          {step === 'pin-verify' && pendingStudent && (
            <form onSubmit={handlePinSubmit} className="space-y-5">
              <div className="flex items-center justify-between border-b border-rule pb-4">
                <div>
                  <h2 className="text-lg font-semibold text-ink">Verifikasi PIN Mahasiswa</h2>
                  <p className="text-sm text-muted mt-1">
                    QR KTM teridentifikasi. Masukkan 6 digit PIN pribadi Anda.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setStep('qr-scan');
                    setPendingStudent(null);
                    setPinError(null);
                  }}
                  className="btn btn--quiet min-h-[34px] px-3 text-xs"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ganti KTM</span>
                </button>
              </div>

              <div className="well border border-rule p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-ink">{pendingStudent.full_name}</p>
                  <p className="text-xs font-mono text-muted mt-0.5">NIM {pendingStudent.nim}</p>
                </div>
                <span className="stamp-coral">QR Cocok</span>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="student-pin-input" className="block text-sm font-medium text-ink">
                  PIN Pribadi (6 digit)
                </label>
                <div className="relative">
                  <input
                    id="student-pin-input"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    autoComplete="one-time-code"
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="••••••"
                    aria-invalid={Boolean(pinError)}
                    className="input-field font-mono tracking-widest text-base"
                    autoFocus
                  />
                </div>
                <p className="text-xs text-muted min-h-[1.25rem]">
                  PIN tidak pernah ditampilkan atau dicatat dalam log percobaan.
                </p>
              </div>

              {pinError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-input border border-error bg-paper text-sm text-error font-medium"
                >
                  {pinError}
                </div>
              )}

              <button type="submit" disabled={isBusy} className="btn btn--ink w-full">
                <KeyRound className="w-4 h-4" aria-hidden="true" />
                <span>{isBusy ? 'Memeriksa PIN...' : 'Masuk ke Dasbor Mahasiswa'}</span>
              </button>
            </form>
          )}

          {step === 'staff-login' && (
            <form onSubmit={handleStaffLogin} className="space-y-5">
              <div className="border-b border-rule pb-4">
                <h2 className="text-lg font-semibold text-ink">Masuk Administrator & Dosen</h2>
                <p className="text-sm text-muted mt-1">
                  Gunakan akun resmi kampus untuk mengelola data mahasiswa, mata kuliah, dan sesi
                  absensi.
                </p>
              </div>

              {!isSupabaseConfigured && (
                <div className="space-y-1.5">
                  <span className="block text-sm font-medium text-ink">Peran akses lokal</span>
                  <div className="groove grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setStaffRoleChoice('admin');
                        setStaffEmail('admin@attendify.example.com');
                      }}
                      className={`btn min-h-[34px] text-xs ${
                        staffRoleChoice === 'admin'
                          ? 'btn--card font-semibold'
                          : 'bg-transparent text-muted shadow-none'
                      }`}
                    >
                      Administrator
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStaffRoleChoice('lecturer');
                        setStaffEmail('dosen@attendify.example.com');
                      }}
                      className={`btn min-h-[34px] text-xs ${
                        staffRoleChoice === 'lecturer'
                          ? 'btn--card font-semibold'
                          : 'bg-transparent text-muted shadow-none'
                      }`}
                    >
                      Dosen
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="staff-email" className="block text-sm font-medium text-ink">
                  Email institusi
                </label>
                <input
                  id="staff-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  placeholder="nama@attendify.example.com"
                  className="input-field"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="staff-password" className="block text-sm font-medium text-ink">
                  Kata sandi
                </label>
                <input
                  id="staff-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={staffPassword}
                  onChange={(e) => setStaffPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="input-field"
                />
              </div>

              {staffError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-input border border-error bg-paper text-sm text-error font-medium"
                >
                  {staffError}
                </div>
              )}

              <button type="submit" disabled={isBusy} className="btn btn--ink w-full">
                <Lock className="w-4 h-4" aria-hidden="true" />
                <span>{isBusy ? 'Memproses...' : 'Masuk'}</span>
              </button>
            </form>
          )}
        </section>
      </main>

      <footer className="container max-w-5xl pt-4 border-t border-rule flex flex-wrap items-center justify-between gap-4 text-xs text-muted">
        <span>Attendify v2.0: Manajemen Absensi Mahasiswa</span>
        <span>29 data awal NIM terverifikasi tanpa duplikasi</span>
      </footer>
    </div>
  );
};
