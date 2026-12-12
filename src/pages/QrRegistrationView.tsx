import React, { useState } from 'react';
import { CheckCircle2, KeyRound, QrCode, RefreshCw, ShieldOff } from 'lucide-react';
import { Student } from '../types/attendify';
import { KtmQrScanner } from '../components/KtmQrScanner';
import {
  deactivateKtmQr,
  getQrParserConfig,
  registerKtmQr,
  resetStudentPin
} from '../services/attendifyService';
import { parseKtmPayload } from '../utils/qrParser';
import { validatePin } from '../utils/validation';
import { handleDatabaseError } from '../utils/errorHandler';

interface QrRegistrationViewProps {
  students: Student[];
  initialSelectedStudent?: Student | null;
  onRefreshStudents: () => Promise<void>;
}

export const QrRegistrationView: React.FC<QrRegistrationViewProps> = ({
  students,
  initialSelectedStudent = null,
  onRefreshStudents
}) => {
  const [selectedId, setSelectedId] = useState<string>(
    initialSelectedStudent?.id ?? students[0]?.id ?? ''
  );
  const [scannedPayload, setScannedPayload] = useState<string>('');
  const [parsedInfo, setParsedInfo] = useState<string | null>(null);
  const [pinInput, setPinInput] = useState<string>('');
  const [resetPinInput, setResetPinInput] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [isBusy, setIsBusy] = useState(false);

  const selectedStudent = students.find((s) => s.id === selectedId) ?? null;

  const handleQrCaptured = (rawPayload: string) => {
    setStatusMessage(null);
    try {
      const parsed = parseKtmPayload(rawPayload, getQrParserConfig());
      setScannedPayload(rawPayload);
      setParsedInfo(
        `Format terbaca: ${parsed.detectedFormat.toUpperCase()} (${parsed.rawLength} karakter)`
      );
    } catch (err) {
      setStatusMessage({
        type: 'err',
        text: handleDatabaseError(err, 'membaca payload QR KTM')
      });
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    setStatusMessage(null);

    if (!scannedPayload.trim()) {
      setStatusMessage({
        type: 'err',
        text: 'Pindai atau masukkan payload QR KTM asli terlebih dahulu.'
      });
      return;
    }

    if (!validatePin(pinInput)) {
      setStatusMessage({
        type: 'err',
        text: 'PIN pribadi mahasiswa harus tepat 6 digit angka.'
      });
      return;
    }

    setIsBusy(true);
    try {
      await registerKtmQr(selectedStudent.id, scannedPayload, pinInput);
      await onRefreshStudents();
      setScannedPayload('');
      setPinInput('');
      setParsedInfo(null);
      setStatusMessage({
        type: 'ok',
        text: `QR KTM dan PIN untuk ${selectedStudent.full_name} berhasil disimpan dalam bentuk hash.`
      });
    } catch (err) {
      setStatusMessage({
        type: 'err',
        text: handleDatabaseError(err, 'mendaftarkan QR KTM')
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleDeactivate = async () => {
    if (!selectedStudent) return;
    setStatusMessage(null);
    setIsBusy(true);
    try {
      await deactivateKtmQr(selectedStudent.id);
      await onRefreshStudents();
      setStatusMessage({
        type: 'ok',
        text: `QR KTM milik ${selectedStudent.full_name} telah dinonaktifkan.`
      });
    } catch (err) {
      setStatusMessage({
        type: 'err',
        text: handleDatabaseError(err, 'menonaktifkan QR KTM')
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleResetPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    setStatusMessage(null);

    if (!validatePin(resetPinInput)) {
      setStatusMessage({
        type: 'err',
        text: 'PIN baru harus tepat 6 digit angka.'
      });
      return;
    }

    setIsBusy(true);
    try {
      await resetStudentPin(selectedStudent.id, resetPinInput);
      await onRefreshStudents();
      setResetPinInput('');
      setStatusMessage({
        type: 'ok',
        text: `PIN pribadi ${selectedStudent.full_name} berhasil diperbarui.`
      });
    } catch (err) {
      setStatusMessage({
        type: 'err',
        text: handleDatabaseError(err, 'mereset PIN mahasiswa')
      });
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="stock p-6 space-y-2">
        <h1 className="text-xl sm:text-2xl font-semibold text-ink">Registrasi QR KTM Mahasiswa</h1>
        <p className="text-sm text-muted">
          Hubungkan QR Code pada Kartu Tanda Mahasiswa fisik ke NIM mahasiswa. Sistem menyimpan
          hasil hash SHA-256 dan tidak pernah menyimpan teks asli QR atau PIN.
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: student picker & status */}
        <section className="lg:col-span-5 stock p-6 space-y-5">
          <div className="space-y-1.5">
            <label htmlFor="reg-student-select" className="block text-sm font-medium text-ink">
              Pilih mahasiswa
            </label>
            <select
              id="reg-student-select"
              value={selectedId}
              onChange={(e) => {
                setSelectedId(e.target.value);
                setStatusMessage(null);
              }}
              className="input-field cursor-pointer"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nim} - {s.full_name} {s.qr_code_hash ? '(Registered)' : '(Belum)'}
                </option>
              ))}
            </select>
          </div>

          {selectedStudent && (
            <div className="well border border-rule p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-ink">{selectedStudent.full_name}</p>
                  <p className="text-xs font-mono text-muted mt-0.5">NIM {selectedStudent.nim}</p>
                </div>
                {selectedStudent.qr_code_hash ? (
                  <span className="stamp-coral text-[11px]">Registered</span>
                ) : (
                  <span className="text-xs text-muted font-mono">Belum terdaftar</span>
                )}
              </div>

              <dl className="text-xs space-y-1.5 pt-2 border-t border-rule">
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">Status hash QR</dt>
                  <dd className="font-mono text-ink">
                    {selectedStudent.qr_code_hash
                      ? `${selectedStudent.qr_code_hash.slice(0, 14)}…`
                      : 'Kosong'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">Terdaftar pada</dt>
                  <dd className="font-mono text-ink">
                    {selectedStudent.qr_registered_at
                      ? new Date(selectedStudent.qr_registered_at).toLocaleDateString('id-ID')
                      : '-'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">Status PIN</dt>
                  <dd className="text-ink">
                    {selectedStudent.pin_hash ? 'Sudah disetel' : 'Belum disetel'}
                  </dd>
                </div>
              </dl>

              {selectedStudent.qr_code_hash && (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleDeactivate()}
                  className="btn btn--quiet w-full min-h-[36px] text-xs text-error"
                >
                  <ShieldOff className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Nonaktifkan QR KTM</span>
                </button>
              )}
            </div>
          )}

          {selectedStudent?.qr_code_hash && (
            <form onSubmit={handleResetPin} className="space-y-3 pt-4 border-t border-rule">
              <h2 className="text-sm font-semibold text-ink">Reset PIN Mahasiswa</h2>
              <div className="space-y-1">
                <label htmlFor="reset-pin-input" className="block text-xs font-medium text-muted">
                  PIN pribadi baru (6 digit angka)
                </label>
                <div className="flex gap-2">
                  <input
                    id="reset-pin-input"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={resetPinInput}
                    onChange={(e) => setResetPinInput(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="6 digit"
                    className="input-field font-mono flex-1"
                  />
                  <button type="submit" disabled={isBusy} className="btn btn--card">
                    <KeyRound className="w-4 h-4" aria-hidden="true" />
                    <span>Simpan PIN</span>
                  </button>
                </div>
              </div>
            </form>
          )}
        </section>

        {/* Right: scan & bind */}
        <section className="lg:col-span-7 stock p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-rule pb-3">
            <h2 className="text-base font-semibold text-ink">
              {selectedStudent?.qr_code_hash ? 'Registrasi Ulang QR KTM' : 'Pindai QR KTM Baru'}
            </h2>
            <QrCode className="w-4 h-4 text-muted" aria-hidden="true" />
          </div>

          <KtmQrScanner
            onScanSuccess={handleQrCaptured}
            buttonLabel={selectedStudent?.qr_code_hash ? 'Scan Ulang KTM' : 'Scan KTM Mahasiswa'}
          />

          {scannedPayload && (
            <div className="well border border-rule p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-paid flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>Payload QR KTM siap didaftarkan</span>
                </p>
                <p className="text-xs text-muted mt-0.5 truncate">
                  {parsedInfo ?? 'Payload siap di-hash dengan SHA-256'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setScannedPayload('');
                  setParsedInfo(null);
                }}
                className="btn btn--quiet min-h-[30px] px-2 text-xs"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Ulang</span>
              </button>
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-4 pt-2 border-t border-rule">
            <div className="space-y-1.5">
              <label htmlFor="new-student-pin" className="block text-sm font-medium text-ink">
                Tetapkan PIN pribadi mahasiswa (6 digit angka)
              </label>
              <input
                id="new-student-pin"
                type="password"
                inputMode="numeric"
                maxLength={6}
                required
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/[^0-9]/g, ''))}
                placeholder="Masukkan 6 digit angka unik"
                className="input-field font-mono"
              />
              <p className="text-xs text-muted">
                Setiap mahasiswa wajib menggunakan PIN unik dan tidak boleh disamakan secara massal.
              </p>
            </div>

            {statusMessage && (
              <div
                role={statusMessage.type === 'err' ? 'alert' : 'status'}
                className={`p-3.5 rounded-input border text-sm font-medium ${
                  statusMessage.type === 'err'
                    ? 'border-error bg-paper text-error'
                    : 'border-paid bg-paper text-paid'
                }`}
              >
                {statusMessage.text}
              </div>
            )}

            <button
              type="submit"
              disabled={isBusy || !selectedStudent}
              className="btn btn--ink w-full"
            >
              {isBusy ? 'Menyimpan registrasi...' : 'Simpan Registrasi QR KTM'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
