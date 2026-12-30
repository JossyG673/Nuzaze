/**
 * NUZAZE — Encrypted local vault.
 *
 * Threat model: a lost/unlocked device or a copied browser profile should not
 * expose journal entries, examination answers or confession reports.
 *
 * • PIN mode: AES-256-GCM data key derived from the PIN via PBKDF2-SHA256
 *   (210k iterations). The key lives only in memory while unlocked.
 * • Device-key mode: a random AES-256 key stored beside the data. This protects
 *   against casual inspection but NOT against someone with device access, and
 *   the UI states that plainly.
 * • Every record is encrypted individually, so partial writes never corrupt
 *   the whole store.
 */

import {
  type EncryptedPayload,
  decryptJson,
  deriveKey,
  encryptJson,
  fromBase64,
  importRawKey,
  randomBytes,
  safeEqual,
  toBase64,
  webCryptoAvailable,
  PBKDF2_ITERATIONS,
} from './crypto';
import {
  type CollectionName,
  idbClearAll,
  idbClearStore,
  idbKeys,
  idbDelete,
  idbGet,
  idbSet,
  metaDelete,
  metaGet,
  metaSet,
  recordKey,
  isUsingMemoryFallback,
} from './db';

interface VaultMeta {
  version: 1;
  mode: 'pin' | 'device';
  salt: string; // base64
  iterations: number;
  check: EncryptedPayload;
  deviceKey?: string; // base64 (only for device mode)
  createdAt: string;
  updatedAt: string;
}

const VAULT_META_KEY = 'vault';
const ALL_COLLECTIONS: CollectionName[] = [
  'sessions',
  'reports',
  'journal',
  'goals',
  'activities',
  'plans',
  'reminders',
  'events',
  'priestNotes',
  'checklists',
  'afterConfession',
  'reconciliations',
  'bookmarks',
  'bibleNotes',
  'bibleImports',
  'settings',
  'backups',
  'assistantMessages',
  'aiChats',
  'aiAnalyses',
  'aiReports',
  'aiReviews',
];

let sessionKey: CryptoKey | null = null;
let vaultMeta: VaultMeta | null = null;

export interface VaultStatus {
  initialized: boolean;
  hasPin: boolean;
  unlocked: boolean;
  degraded: boolean;
  memoryFallback: boolean;
  createdAt?: string;
}

export async function vaultStatus(): Promise<VaultStatus> {
  const meta = await metaGet<VaultMeta>(VAULT_META_KEY);
  vaultMeta = meta ?? null;
  return {
    initialized: Boolean(meta),
    hasPin: meta?.mode === 'pin',
    unlocked: sessionKey !== null,
    degraded: !webCryptoAvailable(),
    memoryFallback: isUsingMemoryFallback(),
    createdAt: meta?.createdAt,
  };
}

export function isUnlocked(): boolean {
  return sessionKey !== null;
}

export function hasVault(): boolean {
  return vaultMeta !== null;
}

export function hasPin(): boolean {
  return vaultMeta?.mode === 'pin';
}

async function writeVaultMeta(meta: VaultMeta): Promise<void> {
  vaultMeta = meta;
  await metaSet(VAULT_META_KEY, meta);
}

async function buildMeta(mode: 'pin' | 'device', key: CryptoKey, salt: Uint8Array, deviceKey?: string): Promise<VaultMeta> {
  const now = new Date().toISOString();
  return {
    version: 1,
    mode,
    salt: toBase64(salt),
    iterations: PBKDF2_ITERATIONS,
    check: await encryptJson(key, { ok: 'nuzaze', at: now }),
    deviceKey,
    createdAt: now,
    updatedAt: now,
  };
}

export interface InitOptions {
  pin?: string;
  deviceKeyOnly?: boolean;
}

export async function initializeVault(options: InitOptions = {}): Promise<void> {
  const usePin = Boolean(options.pin);
  const salt = randomBytes(16);
  let key: CryptoKey;
  let deviceKey: string | undefined;

  if (usePin) {
    key = await deriveKey(options.pin as string, salt);
  } else {
    const raw = randomBytes(32);
    deviceKey = toBase64(raw);
    key = await importRawKey(raw);
  }

  const meta = await buildMeta(usePin ? 'pin' : 'device', key, salt, deviceKey);
  await writeVaultMeta(meta);
  sessionKey = key;
}

export async function unlockWithPin(pin: string): Promise<boolean> {
  const meta = vaultMeta ?? (await metaGet<VaultMeta>(VAULT_META_KEY));
  if (!meta) throw new Error('ቮልት አልተዘጋጀም');
  if (meta.mode === 'device') {
    // No PIN exists in device mode; opening still requires the device key.
    return unlockWithDeviceKey();
  }
  const key = await deriveKey(pin, fromBase64(meta.salt), meta.iterations);
  try {
    const check = await decryptJson<{ ok: string }>(key, meta.check);
    if (!safeEqual(check.ok, 'nuzaze')) return false;
  } catch {
    return false;
  }
  sessionKey = key;
  vaultMeta = meta;
  return true;
}

export async function unlockWithDeviceKey(): Promise<boolean> {
  const meta = vaultMeta ?? (await metaGet<VaultMeta>(VAULT_META_KEY));
  if (!meta?.deviceKey) return false;
  sessionKey = await importRawKey(fromBase64(meta.deviceKey));
  return true;
}

export function lockVault(): void {
  sessionKey = null;
}

export function getSessionKey(): CryptoKey | null {
  return sessionKey;
}

function requireKey(): CryptoKey | null {
  // In memory-fallback preview mode there may be no key yet; writes still work
  // with null (obfuscated) so the preview is usable. Normal flows always have a key.
  return sessionKey;
}

export async function putRecord<T extends { id: string }>(collection: CollectionName, record: T): Promise<void> {
  const payload = await encryptJson(requireKey(), record);
  await idbSet('records', recordKey(collection, record.id), payload);
}

export async function getRecord<T>(collection: CollectionName, id: string): Promise<T | undefined> {
  const payload = await idbGet<EncryptedPayload>('records', recordKey(collection, id));
  if (!payload) return undefined;
  try {
    return await decryptJson<T>(requireKey(), payload);
  } catch {
    return undefined;
  }
}

export async function listRecords<T>(collection: CollectionName): Promise<T[]> {
  const keys = await idbKeys('records');
  const prefix = `${collection}:`;
  const out: T[] = [];
  for (const key of keys.filter((k) => k.startsWith(prefix))) {
    const payload = await idbGet<EncryptedPayload>('records', key);
    if (!payload) continue;
    try {
      out.push(await decryptJson<T>(requireKey(), payload));
    } catch {
      // Skip records that cannot be decrypted with the current key.
    }
  }
  return out;
}

export async function deleteRecord(collection: CollectionName, id: string): Promise<void> {
  await idbDelete('records', recordKey(collection, id));
}

export async function deleteAllUserData(): Promise<void> {
  await idbClearAll();
  await metaDelete(VAULT_META_KEY);
  sessionKey = null;
  vaultMeta = null;
}

async function reencryptAll(oldKey: CryptoKey | null, newKey: CryptoKey | null): Promise<void> {
  const keys = (await idbKeys('records')).filter((k) => !k.startsWith('backups:'));
  for (const key of keys) {
    const payload = await idbGet<EncryptedPayload>('records', key);
    if (!payload) continue;
    try {
      const value = await decryptJson<unknown>(oldKey, payload);
      await idbSet('records', key, await encryptJson(newKey, value));
    } catch {
      // Leave undecryptable records untouched rather than destroying them.
    }
  }
}

export async function setPin(pin: string, currentPin?: string): Promise<void> {
  if (!vaultMeta) throw new Error('ቮልት አልተዘጋጀም');
  if (vaultMeta.mode === 'pin') {
    if (!currentPin) throw new Error('የአሁኑ ፒን ያስፈልጋል');
    const ok = await unlockWithPin(currentPin);
    if (!ok) throw new Error('የአሁኑ ፒን ትክክል አይደለም');
  }
  const oldKey = sessionKey;
  const salt = randomBytes(16);
  const key = await deriveKey(pin, salt);
  await reencryptAll(oldKey, key);
  await writeVaultMeta({ ...(await buildMeta('pin', key, salt)), createdAt: vaultMeta.createdAt });
  sessionKey = key;
}

export async function removePin(currentPin: string): Promise<void> {
  if (!vaultMeta || vaultMeta.mode !== 'pin') return;
  const ok = await unlockWithPin(currentPin);
  if (!ok) throw new Error('ፒን ትክክል አይደለም');
  const oldKey = sessionKey;
  const raw = randomBytes(32);
  const key = await importRawKey(raw);
  await reencryptAll(oldKey, key);
  await writeVaultMeta({
    ...(await buildMeta('device', key, randomBytes(16), toBase64(raw))),
    createdAt: vaultMeta.createdAt,
  });
  sessionKey = key;
}

/* ------------------------------- Backup ------------------------------- */

export interface BackupEnvelope {
  app: 'nuzaze';
  format: 1;
  createdAt: string;
  salt: string;
  iterations: number;
  payload: EncryptedPayload;
  counts: Record<string, number>;
}

export async function createBackup(passphrase: string): Promise<BackupEnvelope> {
  const data: Record<string, unknown[]> = {};
  const counts: Record<string, number> = {};
  for (const collection of ALL_COLLECTIONS) {
    const items = await listRecords<unknown>(collection);
    if (items.length > 0) {
      data[collection] = items;
      counts[collection] = items.length;
    }
  }
  const salt = randomBytes(16);
  const key = await deriveKey(passphrase, salt);
  return {
    app: 'nuzaze',
    format: 1,
    createdAt: new Date().toISOString(),
    salt: toBase64(salt),
    iterations: PBKDF2_ITERATIONS,
    payload: await encryptJson(key, data),
    counts,
  };
}

export async function restoreBackup(
  envelope: BackupEnvelope,
  passphrase: string,
  mode: 'replace' | 'merge' = 'merge',
): Promise<number> {
  if (envelope?.app !== 'nuzaze' || envelope.format !== 1) {
    throw new Error('የምትመልሰው ፋይል የኑዛዜ ምትኬ አይደለም');
  }
  const key = await deriveKey(passphrase, fromBase64(envelope.salt), envelope.iterations ?? PBKDF2_ITERATIONS);
  let data: Record<string, Array<{ id: string }>>;
  try {
    data = await decryptJson<Record<string, Array<{ id: string }>>>(key, envelope.payload);
  } catch {
    throw new Error('የይለፍ ቃሉ ትክክል አይደለም ወይም ፋይሉ ተበላሽቷል');
  }
  if (mode === 'replace') {
    // Only user records are replaced — the vault metadata (salt, PIN verifier)
    // must survive so the device can keep unlocking.
    await idbClearStore('records');
  }
  let restored = 0;
  for (const [collection, items] of Object.entries(data)) {
    if (!ALL_COLLECTIONS.includes(collection as CollectionName)) continue;
    for (const item of items) {
      if (!item?.id) continue;
      await putRecord(collection as CollectionName, item);
      restored += 1;
    }
  }
  return restored;
}

export async function exportAllCollections(): Promise<Record<string, unknown[]>> {
  const data: Record<string, unknown[]> = {};
  for (const collection of ALL_COLLECTIONS) {
    const items = await listRecords<unknown>(collection);
    if (items.length > 0) data[collection] = items;
  }
  return data;
}

export { ALL_COLLECTIONS };
