// @vitest-environment jsdom
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import 'fake-indexeddb/auto';
import { webcrypto } from 'node:crypto';
import { HashRouter } from 'react-router-dom';

beforeAll(() => {
  Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
  Object.defineProperty(window, 'crypto', { value: webcrypto, configurable: true });
  window.scrollTo = () => {};
  Element.prototype.scrollIntoView = () => {};
  if (!window.matchMedia) {
    // @ts-expect-error partial stub is enough for layout code
    window.matchMedia = () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} });
  }
});

afterAll(() => cleanup());

describe('NUZAZE app shell', () => {
  it('boots, onboards and renders every primary route', async () => {
    const { default: App } = await import('../src/App');
    render(
      <HashRouter>
        <App />
      </HashRouter>,
    );

    // Welcome → name/theme → security
    const start = await screen.findByRole('button', { name: /ቀጥል/ }, { timeout: 8000 });
    fireEvent.click(start);
    const next = await screen.findByRole('button', { name: /ቀጥል/ });
    fireEvent.click(next);

    // Device-key mode keeps the smoke test independent of PIN entry rules.
    const deviceKey = await screen.findByText('ያለ ፒን በመሣሪያ ቁልፍ ብቻ');
    fireEvent.click(deviceKey);
    fireEvent.click(screen.getByRole('button', { name: /ጀምር/ }));

    await waitFor(() => expect(screen.getByRole('navigation', { name: 'ዋና ማውጫ' })).toBeTruthy(), { timeout: 8000 });

    const routes: Array<[string, RegExp]> = [
      ['#/exam', /ምርመራ|መንፈሳዊ/],
      ['#/library', /መንፈሳዊ ቤተ-መጻሕፍት/],
      ['#/plan', /የሕይወት እቅድ/],
      ['#/records', /መዝገቦቼ|ሪፖርት/],
      ['#/journal', /የግል ማስታወሻ/],
      ['#/assistant', /መንፈሳዊ ውይይት/],
      ['#/ai', /ኑዛዜ AI/],
      ['#/ai/privacy', /የAI ግላዊነት ማዕከል/],
      ['#/ai/journal', /የማስታወሻ ትንተና/],
      ['#/ai/bible', /የመጽሐፍ ቅዱስ ጥናት/],
      ['#/ai/report', /የኑዛዜ ረቂቅ ዝግጅት/],
      ['#/ai/voice', /በድምፅ ውይይት/],
      ['#/ai/routine', /መንፈሳዊ የሕይወት እቅድ/],
      ['#/settings', /ቅንብር/],
      ['#/', /ሰላም|ዛሬ|ኑዛዜ/],
    ];

    for (const [hash, pattern] of routes) {
      window.location.hash = hash;
      await waitFor(() => expect(document.body.textContent ?? '').toMatch(pattern), { timeout: 6000 });
    }

    // Start a real examination and answer one question.
    window.location.hash = '#/exam';
    const commandments = await screen.findByRole('button', { name: /ዐሥርቱ ትእዛዛት/ }, { timeout: 6000 });
    fireEvent.click(commandments);
    await waitFor(() => expect(screen.getAllByRole('button', { name: 'አይ' }).length).toBeGreaterThan(0), { timeout: 8000 });
    fireEvent.click(screen.getAllByRole('button', { name: 'አይ' })[0]);
    await waitFor(() => expect(document.body.textContent ?? '').toMatch(/ተቀምጧል|\/40/), { timeout: 8000 });

    // Android widget projection: sensitive keys must never leave the app.
    let projection: Record<string, unknown> | null = null;
    (globalThis as { NuzazeWidgetBridge?: { publish: (value: Record<string, unknown>) => void } }).NuzazeWidgetBridge = {
      publish: (value) => {
        projection = value;
      },
    };
    const { publishWidgetProjection } = await import('../src/lib/widgetBridge');
    await publishWidgetProjection(false);
    expect(projection).toBeTruthy();
    const keys = Object.keys(projection ?? {});
    expect(keys).toContain('ethiopianDate');
    expect(keys).toContain('nextActivities');
    expect(keys.join(',')).not.toMatch(/answer|concern|journal|report|note/i);

    // Encrypted backup round-trip + wrong passphrase rejection.
    const { createBackup, restoreBackup } = await import('../src/lib/vault');
    const envelope = await createBackup('nuzaze-smoke-passphrase');
    expect(envelope.app).toBe('nuzaze');
    expect(envelope.payload.ct.length).toBeGreaterThan(0);
    expect(Object.keys(envelope.counts).length).toBeGreaterThan(0);
    await expect(restoreBackup(envelope, 'wrong-passphrase')).rejects.toThrow();
    const restored = await restoreBackup(envelope, 'nuzaze-smoke-passphrase');
    expect(restored).toBeGreaterThan(0);
  }, 60_000);
});
