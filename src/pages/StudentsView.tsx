import React, { useMemo, useState } from 'react';
import {
  ArrowDownAZ,
  ArrowUpAZ,
  CheckCircle2,
  Edit2,
  Eye,
  Plus,
  QrCode,
  Search,
  Trash2,
  Wand2,
  XCircle
} from 'lucide-react';
import { AuthSession, SortDirection, Student } from '../types/attendify';
import { bubbleSortStudents } from '../utils/bubbleSort';
import {
  addStudent,
  autoRegisterAllKtm,
  deleteStudent,
  registerKtmQr,
  updateStudent
} from '../services/attendifyService';
import { handleDatabaseError } from '../utils/errorHandler';

interface StudentsViewProps {
  session: AuthSession;
  students: Student[];
  onRefreshStudents: () => Promise<void>;
  onSelectRegisterKtm: (student: Student) => void;
  onSelectDetail: (student: Student) => void;
}

export const StudentsView: React.FC<StudentsViewProps> = ({
  session,
  students,
  onRefreshStudents,
  onSelectRegisterKtm,
  onSelectDetail
}) => {
  const isAdmin = session.role === 'admin';
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<'nim' | 'full_name'>('nim');
  const [sortDir, setSortDir] = useState<SortDirection>('asc');
  const [qrFilter, setQrFilter] = useState<'all' | 'registered' | 'unregistered'>('all');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [formNim, setFormNim] = useState('');
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formProdi, setFormProdi] = useState('');
  const [formClass, setFormClass] = useState('');
  const [formActive, setFormActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isBulkBusy, setIsBulkBusy] = useState(false);
  const [bulkMessage, setBulkMessage] = useState<string | null>(null);

  const DEFAULT_BULK_PIN = '123123';

  // Filter students by search term and QR status
  const filteredStudents = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return students.filter((s) => {
      const matchQuery = !q || s.full_name.toLowerCase().includes(q) || s.nim.includes(q);
      const matchQr =
        qrFilter === 'all'
          ? true
          : qrFilter === 'registered'
          ? Boolean(s.qr_code_hash)
          : !s.qr_code_hash;
      return matchQuery && matchQr;
    });
  }, [students, searchTerm, qrFilter]);

  // Apply UTS Mandatory manual Bubble Sort
  const { sorted: displayedStudents, metrics } = useMemo(() => {
    return bubbleSortStudents(filteredStudents, sortField, sortDir);
  }, [filteredStudents, sortField, sortDir]);

  const openAddModal = () => {
    setEditingStudent(null);
    setFormNim('');
    setFormName('');
    setFormEmail('');
    setFormProdi('Teknik Informatika');
    setFormClass('01TPLP001');
    setFormActive(true);
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    setFormNim(student.nim);
    setFormName(student.full_name);
    setFormEmail(student.email ?? '');
    setFormProdi(student.study_program ?? '');
    setFormClass(student.class_name ?? '');
    setFormActive(student.is_active);
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setIsSubmitting(true);

    try {
      if (editingStudent) {
        await updateStudent(editingStudent.id, {
          nim: formNim,
          full_name: formName,
          email: formEmail || null,
          study_program: formProdi || null,
          class_name: formClass || null,
          is_active: formActive
        });
      } else {
        const created = await addStudent({
          nim: formNim,
          full_name: formName,
          email: formEmail || null,
          study_program: formProdi || null,
          class_name: formClass || null
        });
        try {
          await registerKtmQr(created.id, created.nim, DEFAULT_BULK_PIN);
          setBulkMessage(
            `Mahasiswa ${created.full_name} ditambahkan dan KTM otomatis terdaftar (PIN awal ${DEFAULT_BULK_PIN}).`
          );
        } catch (autoError) {
          setBulkMessage(
            `Mahasiswa ${created.full_name} ditambahkan, tetapi registrasi KTM otomatis gagal: ${handleDatabaseError(autoError, 'mendaftarkan KTM')}`
          );
        }
      }
      await onRefreshStudents();
      setIsModalOpen(false);
    } catch (err) {
      setFormError(handleDatabaseError(err, editingStudent ? 'mengubah data' : 'menambah mahasiswa'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (student: Student) => {
    if (!isAdmin) return;
    const confirmText = window.confirm(
      `Yakin ingin menonaktifkan mahasiswa "${student.full_name}" (${student.nim})?`
    );
    if (!confirmText) return;

    try {
      await deleteStudent(student.id, false);
      await onRefreshStudents();
    } catch (err) {
      alert(handleDatabaseError(err, 'menonaktifkan mahasiswa'));
    }
  };

  const handleAutoRegister = async () => {
    const pending = students.filter((s) => !s.qr_code_hash);
    setBulkMessage(null);
    if (pending.length === 0) {
      setBulkMessage('Semua mahasiswa sudah memiliki QR KTM terdaftar.');
      return;
    }

    const confirmed = window.confirm(
      `Daftarkan QR KTM otomatis untuk ${pending.length} mahasiswa yang belum terdaftar?\n\n` +
        `Payload QR: NIM mahasiswa\nPIN default: ${DEFAULT_BULK_PIN}\n\n` +
        'Mahasiswa yang sudah terdaftar tidak diubah.'
    );
    if (!confirmed) return;

    setIsBulkBusy(true);
    try {
      const result = await autoRegisterAllKtm(DEFAULT_BULK_PIN);
      await onRefreshStudents();
      setBulkMessage(
        `Selesai. Terdaftar: ${result.registered}, dilewati: ${result.skipped}, gagal: ${result.failed}. ` +
          `PIN awal: ${DEFAULT_BULK_PIN}.`
      );
    } catch (err) {
      setBulkMessage(handleDatabaseError(err, 'mendaftarkan KTM massal'));
    } finally {
      setIsBulkBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <section className="stock p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-rule pb-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-ink">Manajemen Data Mahasiswa</h1>
            <p className="text-sm text-muted mt-0.5">
              Kelola data 29 mahasiswa awal, lakukan pencarian, pengurutan Bubble Sort, dan registrasi QR KTM.
            </p>
          </div>
          {isAdmin && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleAutoRegister}
                disabled={isBulkBusy}
                className="btn btn--card"
                title="Daftarkan QR KTM otomatis untuk semua mahasiswa yang belum terdaftar"
              >
                <Wand2 className="w-4 h-4" aria-hidden="true" />
                <span>{isBulkBusy ? 'Memproses...' : 'Daftar KTM Otomatis'}</span>
              </button>
              <button type="button" onClick={openAddModal} className="btn btn--ink">
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Tambah Mahasiswa</span>
              </button>
            </div>
          )}
        </div>

        {bulkMessage && (
          <div
            role="status"
            className="p-3 rounded-input border border-rule bg-paper-2 text-xs text-ink font-medium"
          >
            {bulkMessage}
          </div>
        )}

        {/* Search, Filter, & Sorting controls */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-muted" aria-hidden="true" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari berdasarkan nama atau 12 digit NIM..."
              className="input-field pl-9"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={qrFilter}
              onChange={(e) => setQrFilter(e.target.value as 'all' | 'registered' | 'unregistered')}
              className="input-field cursor-pointer"
            >
              <option value="all">Semua Status QR KTM</option>
              <option value="registered">QR KTM Terdaftar</option>
              <option value="unregistered">Belum Terdaftar</option>
            </select>
          </div>

          <div className="md:col-span-4 flex items-center gap-1.5 groove">
            <button
              type="button"
              onClick={() => {
                setSortField('nim');
                setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
              }}
              className={`btn min-h-[34px] px-2.5 text-xs flex-1 ${
                sortField === 'nim' ? 'btn--card font-semibold' : 'bg-transparent text-muted shadow-none'
              }`}
              title="Urutkan NIM menggunakan Bubble Sort"
            >
              {sortDir === 'asc' ? <ArrowUpAZ className="w-3.5 h-3.5" /> : <ArrowDownAZ className="w-3.5 h-3.5" />}
              <span>NIM {sortField === 'nim' ? (sortDir === 'asc' ? '0-9' : '9-0') : ''}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSortField('full_name');
                setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
              }}
              className={`btn min-h-[34px] px-2.5 text-xs flex-1 ${
                sortField === 'full_name' ? 'btn--card font-semibold' : 'bg-transparent text-muted shadow-none'
              }`}
              title="Urutkan Nama menggunakan Bubble Sort"
            >
              {sortDir === 'asc' ? <ArrowUpAZ className="w-3.5 h-3.5" /> : <ArrowDownAZ className="w-3.5 h-3.5" />}
              <span>Nama {sortField === 'full_name' ? (sortDir === 'asc' ? 'A-Z' : 'Z-A') : ''}</span>
            </button>
          </div>
        </div>

        {/* Bubble Sort Execution Diagnostics Indicator */}
        <div className="flex flex-wrap items-center justify-between text-xs text-muted pt-2 border-t border-rule font-mono">
          <span>
            Bubble Sort: {metrics.comparisons} perbandingan, {metrics.swaps} pertukaran, {metrics.passes} lintasan
          </span>
          <span>Menampilkan {displayedStudents.length} dari {students.length} mahasiswa</span>
        </div>
      </section>

      {/* Students Ledger Table */}
      <section className="stock p-0 overflow-hidden">
        {displayedStudents.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <p className="text-sm font-medium text-ink">Tidak ada data mahasiswa ditemukan</p>
            <p className="text-xs text-muted">Ubah kata kunci pencarian atau sesuaikan filter status QR KTM.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th className="w-12 text-center">No</th>
                  <th>NIM</th>
                  <th>Nama Lengkap</th>
                  <th>Program Studi / Kelas</th>
                  <th>Status QR KTM</th>
                  <th>Status Akun</th>
                  <th className="text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {displayedStudents.map((student, idx) => {
                  const isRegistered = Boolean(student.qr_code_hash);
                  return (
                    <tr key={student.id}>
                      <td className="text-center fig text-xs text-muted">{idx + 1}</td>
                      <td className="fig font-mono font-medium text-ink">{student.nim}</td>
                      <td className="font-semibold text-ink">
                        {student.full_name}
                        {student.email && (
                          <span className="block text-xs font-normal text-muted">{student.email}</span>
                        )}
                      </td>
                      <td className="text-xs text-ink-2">
                        {student.study_program ?? 'Teknik Informatika'}
                        <span className="block text-[11px] text-muted">
                          Kelas {student.class_name ?? '01TPLP001'}
                        </span>
                      </td>
                      <td>
                        {isRegistered ? (
                          <span className="stamp-coral text-[11px] inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-paid" aria-hidden="true" />
                            <span>Registered</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] text-muted font-mono">
                            <XCircle className="w-3 h-3 text-muted" aria-hidden="true" />
                            <span>Belum ada</span>
                          </span>
                        )}
                      </td>
                      <td>
                        {student.is_active ? (
                          <span className="text-xs text-paid font-medium">Aktif</span>
                        ) : (
                          <span className="text-xs text-error font-medium">Nonaktif</span>
                        )}
                      </td>
                      <td className="text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onSelectDetail(student)}
                            className="btn btn--quiet min-h-[30px] px-2 text-xs"
                            title="Lihat detail mahasiswa"
                          >
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            <span className="hidden sm:inline">Detail</span>
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => onSelectRegisterKtm(student)}
                              className="btn btn--card min-h-[30px] px-2 text-xs"
                              title="Daftarkan QR KTM Mahasiswa"
                            >
                              <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                              <span className="hidden sm:inline">Register KTM</span>
                            </button>
                          )}
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => openEditModal(student)}
                              className="btn btn--quiet min-h-[30px] px-2 text-xs"
                              title="Edit data mahasiswa"
                            >
                              <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => handleDelete(student)}
                              className="btn btn--quiet min-h-[30px] px-2 text-xs text-error hover:bg-paper-2"
                              title="Nonaktifkan mahasiswa"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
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

      {/* Add / Edit Student Modal */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[var(--z-modal)] bg-board/40 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="stock w-full max-w-lg p-6 sm:p-7 space-y-5 animate-in fade-in">
            <div className="flex items-center justify-between border-b border-rule pb-3">
              <h2 className="text-lg font-semibold text-ink">
                {editingStudent ? 'Edit Data Mahasiswa' : 'Tambah Mahasiswa Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="btn btn--quiet min-h-[30px] px-2 text-xs"
              >
                Tutup
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div className="space-y-1">
                <label htmlFor="student-nim" className="block text-sm font-medium text-ink">
                  NIM mahasiswa (12 digit angka)
                </label>
                <input
                  id="student-nim"
                  type="text"
                  maxLength={12}
                  required
                  value={formNim}
                  onChange={(e) => setFormNim(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="Contoh: 251011400109"
                  className="input-field font-mono"
                />
                <p className="text-[11px] text-muted">Regex validasi: ^[0-9]&#123;12&#125;$</p>
              </div>

              <div className="space-y-1">
                <label htmlFor="student-name" className="block text-sm font-medium text-ink">
                  Nama lengkap mahasiswa
                </label>
                <input
                  id="student-name"
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Contoh: Arya Putra Sadewa"
                  className="input-field"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="student-prodi" className="block text-sm font-medium text-ink">
                    Program studi
                  </label>
                  <input
                    id="student-prodi"
                    type="text"
                    value={formProdi}
                    onChange={(e) => setFormProdi(e.target.value)}
                    placeholder="Teknik Informatika"
                    className="input-field"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="student-class" className="block text-sm font-medium text-ink">
                    Kelas
                  </label>
                  <input
                    id="student-class"
                    type="text"
                    value={formClass}
                    onChange={(e) => setFormClass(e.target.value)}
                    placeholder="01TPLP001"
                    className="input-field"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="student-email" className="block text-sm font-medium text-ink">
                  Email (opsional)
                </label>
                <input
                  id="student-email"
                  type="email"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  placeholder="nama@student.kampus.ac.id"
                  className="input-field"
                />
              </div>

              {editingStudent && (
                <div className="flex items-center gap-2 pt-1">
                  <input
                    id="student-active-chk"
                    type="checkbox"
                    checked={formActive}
                    onChange={(e) => setFormActive(e.target.checked)}
                    className="w-4 h-4 accent-paid"
                  />
                  <label htmlFor="student-active-chk" className="text-sm font-medium text-ink cursor-pointer">
                    Status Mahasiswa Aktif
                  </label>
                </div>
              )}

              {formError && (
                <div role="alert" className="p-3 rounded-input border border-error bg-paper text-xs text-error font-medium">
                  {formError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-rule">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="btn btn--quiet"
                >
                  Batal
                </button>
                <button type="submit" disabled={isSubmitting} className="btn btn--ink">
                  {isSubmitting ? 'Menyimpan...' : editingStudent ? 'Simpan Perubahan' : 'Tambahkan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
