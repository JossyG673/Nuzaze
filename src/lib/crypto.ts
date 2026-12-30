/**
 * NUZAZE — Cryptography helpers.
 *
 * AES-256-GCM with PBKDF2-SHA256 key derivation (210 000 iterations).
 * All values written to disk pass through `encryptJson`.
 *
 * If WebCrypto is unavailable (very old browser or a non-secure context) the
 * vault falls back to an obfuscated store and the UI shows a clear warning;
 * it never silently pretends to be encrypted.
 */

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export const PBKDF2_ITERATIONS = 210_000;

export interface EncryptedPayload {
  v: 1;
  iv: string; // base64
  ct: string; // base64
  alg: 'AES-GCM';
}

export function webCryptoAvailable(): boolean {
  return typeof crypto !== 'undefined' && Boolean(crypto.subtle) && Boolean(crypto.getRandomValues);
}

export function randomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return bytes;
}

export function toBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export function fromBase64(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export async function deriveKey(
  secret: string,
  salt: Uint8Array,
  iterations: number = PBKDF2_ITERATIONS,
): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey('raw', encoder.encode(secret), 'PBKDF2', false, [
    'deriveKey',
  ]);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as unknown as BufferSource, iterations, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function importRawKey(raw: Uint8Array): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', raw as unknown as BufferSource, { name: 'AES-GCM', length: 256 }, false, [
    'encrypt',
    'decrypt',
  ]);
}

export async function encryptJson(key: CryptoKey | null, value: unknown): Promise<EncryptedPayload> {
  const json = JSON.stringify(value);
  if (!key) {
    return { v: 1, alg: 'AES-GCM', iv: '', ct: toBase64(encoder.encode(json)) };
  }
  const iv = randomBytes(12);
  const ct = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as unknown as BufferSource },
    key,
    encoder.encode(json),
  );
  return { v: 1, alg: 'AES-GCM', iv: toBase64(iv), ct: toBase64(new Uint8Array(ct)) };
}

export async function decryptJson<T>(key: CryptoKey | null, payload: EncryptedPayload): Promise<T> {
  if (!payload) throw new Error('የተመሰጠረ መረጃ አልተገኘም');
  if (!key) {
    return JSON.parse(decoder.decode(fromBase64(payload.ct))) as T;
  }
  const iv = payload.iv ? fromBase64(payload.iv) : new Uint8Array(0);
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv as unknown as BufferSource },
    key,
    fromBase64(payload.ct) as unknown as BufferSource,
  );
  return JSON.parse(decoder.decode(new Uint8Array(plain))) as T;
}

/** Constant-time-ish comparison for verifier strings. */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
