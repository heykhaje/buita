import React, { useMemo, useState } from 'react';
import { GraduationCap, Plus, ShieldCheck } from 'lucide-react';
import { AuthSession, Profile } from '../types/attendify';
import { addLecturerProfile } from '../services/attendifyService';
import { handleDatabaseError } from '../utils/errorHandler';
import { validateEmail, validateName } from '../utils/validation';

interface LecturersViewProps {
  session: AuthSession;
  profiles: Profile[];
  onRefreshProfiles: () => Promise<void>;
}

export const LecturersView: React.FC<LecturersViewProps> = ({
  session,
  profiles,
  onRefreshProfiles
}) => {
  const isAdmin = session.role === 'admin';
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'lecturer' | 'admin'>('lecturer');
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const staff = useMemo(
    () => profiles.filter((p) => p.role === 'lecturer' || p.role === 'admin'),
    [profiles]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    if (!validateName(name)) {
      setMessage({ type: 'err', text: 'Nama hanya boleh berisi huruf, spasi, titik, apostrof, atau tanda hubung.' });
      return;
    }
    if (!validateEmail(email)) {
      setMessage({ type: 'err', text: 'Format email tidak valid. Contoh: dosen@kampus.ac.id.' });
      return;
    }
    setIsBusy(true);
    try {
      await addLecturerProfile({ full_name: name, email, role });
      await onRefreshProfiles();
      setName('');
      setEmail('');
      setMessage({ type: 'ok', text: 'Akun berhasil ditambahkan ke daftar dosen.' });
    } catch (err) {
      setMessage({ type: 'err', text: handleDatabaseError(err, 'menambahkan akun dosen') });
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="stock p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-rule pb-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-ink">Data Dosen & Pengampu</h1>
            <p className="text-sm text-muted mt-0.5">
              Daftar akun dosen dan administrator yang mengelola mata kuliah serta absensi.
            </p>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setIsFormOpen((v) => !v);
                setMessage(null);
              }}
              className="btn btn--ink"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{isFormOpen ? 'Tutup Formulir' : 'Tambah Dosen'}</span>
            </button>
          )}
        </div>

        {isAdmin && isFormOpen && (
          <form onSubmit={handleSubmit} className="well border border-rule p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="lecturer-name" className="block text-sm font-medium text-ink">
                  Nama lengkap
                </label>
                <input
                  id="lecturer-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama dosen"
                  className="input-field"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="lecturer-email" className="block text-sm font-medium text-ink">
                  Email institusi
                </label>
                <input
                  id="lecturer-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="dosen@kampus.ac.id"
                  className="input-field"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <div className="space-y-1">
                <label htmlFor="lecturer-role" className="block text-sm font-medium text-ink">
                  Peran
                </label>
                <select
                  id="lecturer-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as 'lecturer' | 'admin')}
                  className="input-field w-44 cursor-pointer"
                >
                  <option value="lecturer">Dosen</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>
              <button type="submit" disabled={isBusy} className="btn btn--card">
                {isBusy ? 'Menyimpan…' : 'Simpan akun'}
              </button>
            </div>

            {message && (
              <p
                role={message.type === 'err' ? 'alert' : 'status'}
                className={`text-xs font-medium ${
                  message.type === 'err' ? 'text-error' : 'text-paid'
                }`}
              >
                {message.text}
              </p>
            )}
          </form>
        )}
      </section>

      <section className="stock p-0 overflow-hidden">
        {staff.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <GraduationCap className="w-8 h-8 mx-auto text-muted" aria-hidden="true" />
            <p className="text-sm font-medium text-ink">Belum ada akun dosen terdaftar</p>
            <p className="text-xs text-muted">Tambahkan akun dosen untuk menugaskannya ke mata kuliah.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th className="w-12 text-center">No</th>
                  <th>Nama</th>
                  <th>Email</th>
                  <th>Peran</th>
                  <th className="text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {staff.map((person, idx) => (
                  <tr key={person.id}>
                    <td className="text-center fig text-xs text-muted">{idx + 1}</td>
                    <td className="font-semibold text-ink">{person.full_name}</td>
                    <td className="font-mono text-xs text-ink-2">{person.email}</td>
                    <td className="text-xs capitalize text-ink-2">
                      {person.role === 'admin' ? 'Administrator' : 'Dosen'}
                    </td>
                    <td className="text-right">
                      <span className="stamp-coral text-[11px]">
                        <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                        <span>Aktif</span>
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
