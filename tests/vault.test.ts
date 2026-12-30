// @vitest-environment jsdom
import { beforeAll, describe, expect, it } from 'vitest';
import { webcrypto } from 'node:crypto';
import 'fake-indexeddb/auto';

beforeAll(() => {
  Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
  Object.defineProperty(window, 'crypto', { value: webcrypto, configurable: true });
});

describe('encrypted vault', () => {
  it('locks, rejects wrong PINs and survives a PIN change', async () => {
    const vault = await import('../src/lib/vault');
    await vault.initializeVault({ pin: '1234' });

    await vault.putRecord('journal', {
      id: 'j1',
      date: '2026-01-01',
      text: 'የግል ማስታወሻ',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    vault.lockVault();
    expect(await vault.unlockWithPin('9999')).toBe(false);
    expect(await vault.getRecord('journal', 'j1')).toBeUndefined();
    expect(await vault.unlockWithPin('1234')).toBe(true);
    const record = await vault.getRecord<{ text: string }>('journal', 'j1');
    expect(record?.text).toBe('የግል ማስታወሻ');

    // PIN change re-encrypts existing records.
    await vault.setPin('5678', '1234');
    vault.lockVault();
    expect(await vault.unlockWithPin('1234')).toBe(false);
    expect(await vault.unlockWithPin('5678')).toBe(true);
    expect((await vault.getRecord<{ text: string }>('journal', 'j1'))?.text).toBe('የግል ማስታወሻ');

    // Removing the PIN downgrades to device-key mode, keeping records readable.
    await vault.removePin('5678');
    vault.lockVault();
    expect(await vault.unlockWithDeviceKey()).toBe(true);
    expect((await vault.getRecord<{ text: string }>('journal', 'j1'))?.text).toBe('የግል ማስታወሻ');

    // Backup round-trip from the device-key vault.
    const envelope = await vault.createBackup('backup-passphrase');
    expect(envelope.app).toBe('nuzaze');
    await expect(vault.restoreBackup(envelope, 'nope')).rejects.toThrow();
    expect(await vault.restoreBackup(envelope, 'backup-passphrase', 'merge')).toBeGreaterThan(0);
  }, 60_000);

  it('stores ciphertext, never plaintext, in IndexedDB', async () => {
    const { idbGet } = await import('../src/lib/db');
    const raw = await idbGet<{ ct?: string; text?: string }>('records', 'journal:j1');
    expect(raw).toBeTruthy();
    expect(raw?.ct).toBeTruthy();
    expect(JSON.stringify(raw)).not.toContain('የግል ማስታወሻ');
  });
});
