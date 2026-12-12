import React, { useEffect, useState } from 'react';
import { Database, Save, ShieldAlert, UserPlus } from 'lucide-react';
import { Profile, QrLoginAttempt, QrParserConfig } from '../types/attendify';
import {
  addLecturerProfile,
  fetchQrLoginAttempts,
  getQrParserConfig,
  saveQrParserConfig
} from '../services/attendifyService';
import { isSupabaseConfigured } from '../services/supabaseClient';
import { handleDatabaseError } from '../utils/errorHandler';
import { validateEmail, validateName } from '../utils/validation';

interface SettingsViewProps {
  profiles: Profile[];
  onRefreshProfiles: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ profiles, onRefreshProfiles }) => {
  const [config, setConfig] = useState<QrParserConfig>(() => getQrParserConfig());
  const [attempts, setAttempts] = useState<QrLoginAttempt[]>([]);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Add lecturer state
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<'lecturer' | 'admin'>('lecturer');
  const [staffMessage, setStaffMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const list = await fetchQrLoginAttempts();
        setAttempts(list);
      } catch (err) {
        console.error(handleDatabaseError(err, 'memuat audit login QR'));
      }
    })();
  }, []);

  const handleSaveParser = (e: React.FormEvent) => {
    e.preventDefault();
    saveQrParserConfig(config);
    setSavedNotice('Konfigurasi parser QR KTM berhasil disimpan.');
    setTimeout(() => setSavedNotice(null), 4000);
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setStaffMessage(null);
    if (!validateName(newName)) {
      setStaffMessage({ type: 'err', text: 'Format nama tidak valid.' });
      return;
    }
    if (!validateEmail(newEmail)) {
      setStaffMessage({ type: 'err', text: 'Format email tidak valid.' });
      return;
    }
    try {
      await addLecturerProfile({ full_name: newName, email: newEmail, role: newRole });
      await onRefreshProfiles();
      setNewName('');
      setNewEmail('');
      setStaffMessage({ type: 'ok', text: 'Akun dosen/administrator berhasil ditambahkan.' });
    } catch (err) {
      setStaffMessage({ type: 'err', text: handleDatabaseError(err, 'menambahkan akun') });
    }
  };

  return (
    <div className="space-y-6">
      <section className="stock p-6 space-y-2">
        <h1 className="text-xl sm:text-2xl font-semibold text-ink">Pengaturan & Konfigurasi Sistem</h1>
        <p className="text-sm text-muted">
          Sesuaikan parser QR KTM agar kompatibel dengan berbagai format kartu asli, kelola akun
          dosen, dan pantau audit keamanan autentikasi.
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* QR Parser Config */}
        <section className="lg:col-span-6 stock p-6 space-y-4">
          <div className="border-b border-rule pb-3">
            <h2 className="text-base font-semibold text-ink">Konfigurasi Parser QR KTM</h2>
            <p className="text-xs text-muted mt-0.5">
              Mengizinkan pembacaan QR berupa teks, URL parameter, JSON, atau format berpemisah.
            </p>
          </div>

          <form onSubmit={handleSaveParser} className="space-y-4">
            <div className="space-y-1">
              <label htmlFor="parser-mode" className="block text-sm font-medium text-ink">
                Mode deteksi payload
              </label>
              <select
                id="parser-mode"
                value={config.mode}
                onChange={(e) =>
                  setConfig({ ...config, mode: e.target.value as QrParserConfig['mode'] })
                }
                className="input-field cursor-pointer"
              >
                <option value="auto">Otomatis (URL, JSON, Delimited, Teks)</option>
                <option value="raw_text">Teks Mentah (Raw Text)</option>
                <option value="url_param">URL Query Parameter</option>
                <option value="delimited">Teks Berpemisah (Delimiter)</option>
                <option value="json">Objek JSON</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="parser-url-key" className="block text-xs font-medium text-ink">
                  Parameter URL
                </label>
                <input
                  id="parser-url-key"
                  type="text"
                  value={config.urlParamKey}
                  onChange={(e) => setConfig({ ...config, urlParamKey: e.target.value })}
                  className="input-field font-mono"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="parser-delim" className="block text-xs font-medium text-ink">
                  Pemisah (Delimiter)
                </label>
                <input
                  id="parser-delim"
                  type="text"
                  value={config.delimiter}
                  onChange={(e) => setConfig({ ...config, delimiter: e.target.value })}
                  className="input-field font-mono"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="parser-regex" className="block text-xs font-medium text-ink">
                Regex ekstraksi kandidat NIM
              </label>
              <input
                id="parser-regex"
                type="text"
                value={config.nimExtractRegex}
                onChange={(e) => setConfig({ ...config, nimExtractRegex: e.target.value })}
                className="input-field font-mono"
              />
            </div>

            {savedNotice && (
              <p role="status" className="text-xs font-medium text-paid">
                {savedNotice}
              </p>
            )}

            <button type="submit" className="btn btn--ink w-full whitespace-nowrap">
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>Simpan Parser</span>
            </button>
          </form>
        </section>

        {/* Supabase Status & Lecturer Management */}
        <section className="lg:col-span-6 space-y-6">
          <div className="stock p-6 space-y-3">
            <div className="flex items-center justify-between border-b border-rule pb-3">
              <h2 className="text-base font-semibold text-ink flex items-center gap-2">
                <Database className="w-4 h-4 text-muted" aria-hidden="true" />
                <span>Status Koneksi Supabase</span>
              </h2>
              <span className="stamp-coral text-[11px]">
                {isSupabaseConfigured ? 'Terhubung' : 'Lokal (Preview)'}
              </span>
            </div>
            <p className="text-xs text-ink-2 leading-relaxed">
              {isSupabaseConfigured
                ? 'Aplikasi membaca dan menulis langsung ke Supabase PostgreSQL beserta Edge Function verifikasi QR.'
                : 'Variabel lingkungan VITE_SUPABASE_URL belum diisi. Aplikasi berjalan aman dengan penyimpanan lokal yang memuat 29 data awal mahasiswa. Jalankan supabase/migrations dan supabase/seed.sql untuk sinkronisasi online.'}
            </p>
          </div>

          <div className="stock p-6 space-y-4">
            <h2 className="text-base font-semibold text-ink border-b border-rule pb-3 flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-muted" aria-hidden="true" />
              <span>Kelola Akun Dosen & Administrator</span>
            </h2>

            <form onSubmit={handleAddStaff} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Nama lengkap dosen"
                  className="input-field"
                />
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="Email institusi"
                  className="input-field"
                />
              </div>
              <div className="flex gap-2">
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as 'lecturer' | 'admin')}
                  className="input-field w-40 cursor-pointer"
                >
                  <option value="lecturer">Dosen</option>
                  <option value="admin">Administrator</option>
                </select>
                <button type="submit" className="btn btn--card flex-1">
                  Tambahkan Akun
                </button>
              </div>
              {staffMessage && (
                <p
                  role={staffMessage.type === 'err' ? 'alert' : 'status'}
                  className={`text-xs font-medium ${
                    staffMessage.type === 'err' ? 'text-error' : 'text-paid'
                  }`}
                >
                  {staffMessage.text}
                </p>
              )}
            </form>

            <div className="pt-2 border-t border-rule space-y-1.5 max-h-40 overflow-y-auto">
              {profiles.map((p) => (
                <div key={p.id} className="flex items-center justify-between text-xs py-1">
                  <span className="font-medium text-ink">{p.full_name}</span>
                  <span className="font-mono text-muted">{p.role}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Audit Log */}
      <section className="stock p-0 overflow-hidden">
        <div className="p-5 border-b border-rule flex items-center justify-between">
          <h2 className="text-base font-semibold text-ink flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-muted" aria-hidden="true" />
            <span>Log Percobaan Autentikasi QR KTM</span>
          </h2>
          <span className="text-xs text-muted font-mono">Tanpa payload asli atau PIN</span>
        </div>
        {attempts.length === 0 ? (
          <div className="p-8 text-center text-xs text-muted">
            Belum ada catatan percobaan masuk menggunakan QR KTM.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Waktu Percobaan</th>
                  <th>Status</th>
                  <th>Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {attempts.map((a) => (
                  <tr key={a.id}>
                    <td className="fig text-xs">
                      {new Date(a.attempted_at).toLocaleString('id-ID')}
                    </td>
                    <td>
                      {a.success ? (
                        <span className="stamp-coral text-[11px]">Berhasil</span>
                      ) : (
                        <span className="text-xs font-medium text-error">Gagal</span>
                      )}
                    </td>
                    <td className="text-xs font-mono text-muted">
                      {a.failure_reason ?? 'verified_ok'}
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
