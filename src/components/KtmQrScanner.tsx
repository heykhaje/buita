import React, { useEffect, useId, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CameraOff, ScanLine } from 'lucide-react';
import { handleDatabaseError } from '../utils/errorHandler';

interface KtmQrScannerProps {
  onScanSuccess: (rawPayload: string) => void;
  buttonLabel?: string;
  autoStart?: boolean;
}

/**
 * Komponen pemindai QR Code KTM menggunakan html5-qrcode.
 * Memprioritaskan kamera belakang pada perangkat mobile dan menangani
 * penolakan izin kamera dengan blok Try-Catch eksplisit.
 */
export const KtmQrScanner: React.FC<KtmQrScannerProps> = ({
  onScanSuccess,
  buttonLabel = 'Scan KTM',
  autoStart = false
}) => {
  const reactId = useId().replace(/:/g, '');
  const scannerRegionId = `ktm-qr-reader-${reactId}`;
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualPayload, setManualPayload] = useState('');

  const stopScanner = async () => {
    try {
      if (scannerRef.current && scannerRef.current.isScanning) {
        await scannerRef.current.stop();
        await scannerRef.current.clear();
      }
    } catch (err) {
      console.error('Stop scanner error:', handleDatabaseError(err, 'menghentikan kamera'));
    } finally {
      setIsScanning(false);
    }
  };

  const startScanner = async () => {
    setCameraError(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Perangkat tidak mendukung akses kamera browser.');
      }

      const instance = new Html5Qrcode(scannerRegionId);
      scannerRef.current = instance;
      setIsScanning(true);

      await instance.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 230, height: 230 } },
        async (decodedText) => {
          await stopScanner();
          onScanSuccess(decodedText);
        },
        () => {
          // Frame belum memuat QR valid; diabaikan tanpa spam error UI
        }
      );
    } catch (err) {
      setIsScanning(false);
      const msg = handleDatabaseError(err, 'mengakses kamera');
      setCameraError(
        msg.includes('Kamera')
          ? msg
          : 'Kamera tidak dapat diakses. Periksa izin kamera browser Anda.'
      );
    }
  };

  useEffect(() => {
    if (autoStart) {
      void startScanner();
    }
    return () => {
      void stopScanner();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualPayload.trim()) return;
    onScanSuccess(manualPayload.trim());
  };

  return (
    <div className="space-y-4">
      <div className="well border border-rule p-4">
        <div
          id={scannerRegionId}
          className="w-full min-h-[240px] rounded-card bg-paper border border-dashed border-rule-2 flex flex-col items-center justify-center overflow-hidden text-center"
        >
          {!isScanning && (
            <div className="p-6 space-y-2 max-w-xs">
              <ScanLine className="w-8 h-8 mx-auto text-muted" aria-hidden="true" />
              <p className="text-sm font-medium text-ink">Area Kamera Scanner KTM</p>
              <p className="text-xs text-muted">
                Arahkan kamera ke QR Code pada Kartu Tanda Mahasiswa asli Anda.
              </p>
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          {!isScanning ? (
            <button
              type="button"
              onClick={() => void startScanner()}
              className="btn btn--ink flex-1"
            >
              <Camera className="w-4 h-4" aria-hidden="true" />
              <span>{buttonLabel}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void stopScanner()}
              className="btn btn--card flex-1"
            >
              <CameraOff className="w-4 h-4" aria-hidden="true" />
              <span>Hentikan Kamera</span>
            </button>
          )}
        </div>

        {cameraError && (
          <p role="alert" className="mt-3 text-sm text-error font-medium">
            {cameraError}
          </p>
        )}
      </div>

      <form onSubmit={handleManualSubmit} className="space-y-2">
        <label htmlFor={`qr-raw-${reactId}`} className="block text-sm font-medium text-ink-2">
          Atau tempel hasil pembacaan payload QR KTM asli
        </label>
        <div className="flex gap-2">
          <input
            id={`qr-raw-${reactId}`}
            type="text"
            value={manualPayload}
            onChange={(e) => setManualPayload(e.target.value)}
            placeholder="Tempel teks atau URL dari QR KTM fisik"
            className="input-field flex-1 font-mono text-xs"
          />
          <button
            type="submit"
            disabled={!manualPayload.trim()}
            className="btn btn--card"
          >
            Verifikasi
          </button>
        </div>
      </form>
    </div>
  );
};
