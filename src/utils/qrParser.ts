import { ParsedKtmPayload, QrParserConfig } from '../types/attendify';
import { AppError } from './errorHandler';

export const DEFAULT_QR_PARSER_CONFIG: QrParserConfig = {
  mode: 'auto',
  urlParamKey: 'nim',
  delimiter: '|',
  delimiterIndex: 0,
  jsonField: 'nim',
  nimExtractRegex: '([0-9]{12})'
};

/**
 * Mem-parsing payload mentah dari hasil pemindaian QR Code KTM.
 * Mendukung teks polos, URL dengan query/path, JSON terstruktur, atau format berpemisah.
 * Tidak mengasumsikan semua QR berisi NIM langsung.
 *
 * @param rawPayload - String mentah hasil pembacaan QR Code.
 * @param config - Konfigurasi parser QR yang dapat disesuaikan administrator.
 * @returns Hasil parsing terstruktur beserta kandidat NIM jika ditemukan.
 */
export function parseKtmPayload(
  rawPayload: string,
  config: QrParserConfig = DEFAULT_QR_PARSER_CONFIG
): ParsedKtmPayload {
  const trimmed = rawPayload.trim();
  if (!trimmed) {
    throw new AppError('Payload QR Code kosong dan tidak dapat diproses.', 'EMPTY_QR');
  }

  let detectedFormat: ParsedKtmPayload['detectedFormat'] = 'text';
  let extractedToken = trimmed;

  try {
    const effectiveMode = config.mode;

    if (
      effectiveMode === 'json' ||
      (effectiveMode === 'auto' && trimmed.startsWith('{') && trimmed.endsWith('}'))
    ) {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      detectedFormat = 'json';
      const fieldVal = parsed[config.jsonField];
      extractedToken =
        typeof fieldVal === 'string' || typeof fieldVal === 'number'
          ? String(fieldVal).trim()
          : trimmed;
    } else if (
      effectiveMode === 'url_param' ||
      (effectiveMode === 'auto' && /^https?:\/\//i.test(trimmed))
    ) {
      const url = new URL(trimmed);
      detectedFormat = 'url';
      const paramToken = url.searchParams.get(config.urlParamKey);
      if (paramToken) {
        extractedToken = paramToken.trim();
      } else {
        const pathParts = url.pathname.split('/').filter(Boolean);
        extractedToken = pathParts.length > 0 ? pathParts[pathParts.length - 1] : trimmed;
      }
    } else if (
      effectiveMode === 'delimited' ||
      (effectiveMode === 'auto' && trimmed.includes(config.delimiter))
    ) {
      detectedFormat = 'delimited';
      const parts = trimmed.split(config.delimiter);
      extractedToken = (parts[config.delimiterIndex] ?? parts[0] ?? trimmed).trim();
    }
  } catch {
    detectedFormat = 'text';
    extractedToken = trimmed;
  }

  let extractedNimCandidate: string | null = null;
  if (config.nimExtractRegex) {
    try {
      const regex = new RegExp(config.nimExtractRegex);
      const match = extractedToken.match(regex) ?? trimmed.match(regex);
      if (match) {
        extractedNimCandidate = match[1] ?? match[0];
      }
    } catch {
      extractedNimCandidate = null;
    }
  }

  return {
    rawLength: trimmed.length,
    detectedFormat,
    extractedToken,
    extractedNimCandidate
  };
}

/**
 * Menghasilkan hash SHA-256 heksadesimal dari payload QR KTM.
 * Payload QR asli tidak pernah disimpan dalam bentuk plaintext.
 *
 * @param rawPayload - String mentah dari QR KTM.
 * @returns Hash SHA-256 64 karakter hex.
 */
export async function hashQrPayload(rawPayload: string): Promise<string> {
  const normalized = rawPayload.trim();
  if (!normalized) {
    throw new AppError('Payload QR tidak boleh kosong saat proses hashing.', 'INVALID_QR');
  }
  const buffer = new TextEncoder().encode(normalized);
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Menghasilkan hash SHA-256 terikat NIM untuk PIN 6 digit mahasiswa.
 *
 * @param nim - NIM mahasiswa (12 digit).
 * @param pin - PIN pribadi 6 digit.
 * @returns Hash SHA-256 hex.
 */
export async function hashStudentPin(nim: string, pin: string): Promise<string> {
  const buffer = new TextEncoder().encode(`${nim.trim()}:${pin.trim()}`);
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}
