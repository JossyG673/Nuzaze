import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_AI_SETTINGS, type AISettings, type AIFeature } from '../src/ai/types';
import { finalizeAnswer, safetyFallback, validateCitations, validateText } from '../src/ai/safety';
import { runAI } from '../src/ai/routing';
import { AI_GOVERNANCE, citationsForEntries, knowledgeStats, allowedCitationIds } from '../src/ai/knowledge';
import { composeCompanion } from '../src/ai/engines/companion';
import { analyzeJournal } from '../src/ai/engines/journal';
import { suggestExamFollowUps } from '../src/ai/engines/adaptiveExam';
import { buildBibleStudy } from '../src/ai/engines/bible';
import { buildConfessionDraft } from '../src/ai/engines/reportDraft';
import { generateRoutine } from '../src/ai/engines/routine';
import { analyzeSession } from '../src/engine/analysis';
import { createSession, recordAnswer, sessionQuestions } from '../src/engine/session';

function settings(overrides: Partial<AISettings> = {}): AISettings {
  return {
    ...DEFAULT_AI_SETTINGS,
    ...overrides,
    consents: { ...DEFAULT_AI_SETTINGS.consents, chat: true, ...(overrides.consents ?? {}) },
  };
}

describe('AI safety layer', () => {
  it('rejects absolution language in Amharic and English', () => {
    expect(validateText('ኃጢአትህ ተሰርዟል።').safe).toBe(false);
    expect(validateText('I absolve you of all your sins.').safe).toBe(false);
    expect(validateText('you are forgiven').safe).toBe(false);
  });

  it('rejects condemnation, priest impersonation and scoring', () => {
    expect(validateText('የተወገዝህ ነህ።').safe).toBe(false);
    expect(validateText('እኔ ካህን ነኝ።').safe).toBe(false);
    expect(validateText('የኃጢአት ነጥብህ 7 ነው።').safe).toBe(false);
    expect(validateText('your sin score is 7').safe).toBe(false);
  });

  it('accepts verified-style teaching and provides a safe fallback', () => {
    expect(validateText('ኑዛዜ በካህን ፊት የሚደረግ ሥርዓት ነው። እኔ ካህን አይደለሁም።').safe).toBe(true);
    const fallback = finalizeAnswer('ኃጢአትህ ተሰርዟል።', 'am', []);
    expect(fallback.safe).toBe(false);
    expect(fallback.text).toContain('ካህን');
    expect(fallback.text).not.toContain('ተሰርዟል');
    expect(safetyFallback('x')).toMatch(/አልቻልኩም/);
  });

  it('drops citations that are not in the approved index', () => {
    const kept = validateCitations(
      [
        { id: 'k-thought-vs-sin', label: 'ok' },
        { id: 'invented', label: 'bad' },
        { label: 'no id' },
      ],
      allowedCitationIds(),
    );
    expect(kept).toHaveLength(1);
    expect(kept[0].id).toBe('k-thought-vs-sin');
  });
});

describe('knowledge governance', () => {
  it('exposes every entry with attribution metadata', () => {
    const stats = knowledgeStats();
    expect(stats.total).toBe(32);
    expect(stats.approved + stats.pending).toBe(stats.total);
    for (const item of AI_GOVERNANCE) {
      expect(item.institution.length).toBeGreaterThan(0);
      expect(item.reference.length).toBeGreaterThan(0);
      expect(item.version).toMatch(/^\d+\.\d+\.\d+$/);
    }
  });

  it('maps entries to validated citations', () => {
    const citations = citationsForEntries(['k-thought-vs-sin', 'k-thought-vs-sin', 'missing']);
    expect(citations).toHaveLength(1);
    expect(citations[0].review).toBe('pending');
  });
});

describe('hybrid routing and consent', () => {
  const local = () => ({ data: 'local answer', citations: [{ id: 'k-thought-vs-sin', label: 'source', kind: 'app-doc' }] });

  it('refuses to run without per-feature consent', async () => {
    const result = await runAI({ feature: 'chat', settings: settings({ consents: { chat: false } as Record<AIFeature, boolean> }), local });
    expect(result.ok).toBe(false);
    expect(result.status).toBe('consent-required');
    expect(result.provider).toBe('none');
  });

  it('returns an honest unavailable state when the local engine fails', async () => {
    const result = await runAI({
      feature: 'chat',
      settings: settings(),
      local: () => {
        throw new Error('boom');
      },
    });
    expect(result.ok).toBe(false);
    expect(result.status).toBe('unavailable');
    expect(result.notice).toContain('ካህን');
  });

  it('refuses to run when AI is disabled globally', async () => {
    const result = await runAI({ feature: 'chat', settings: settings({ enabled: false }), local });
    expect(result.status).toBe('disabled');
  });

  it('stays local in offline mode and labels the capability honestly', async () => {
    const result = await runAI({ feature: 'chat', settings: settings({ mode: 'offline' }), local });
    expect(result.status).toBe('offline-local');
    expect(result.provider).toBe('local');
    expect(result.data).toBe('local answer');
  });

  it('never goes external without explicit external consent', async () => {
    const remote = vi.fn();
    const result = await runAI({
      feature: 'chat',
      settings: settings({ remoteEndpoint: 'https://example.test' }),
      local,
      remote,
    });
    expect(remote).not.toHaveBeenCalled();
    expect(result.provider).toBe('local');
    expect(result.notice).toMatch(/መሣሪያ/);
  });

  it('refuses a plaintext non-local endpoint', async () => {
    const remote = vi.fn();
    const result = await runAI({
      feature: 'chat',
      settings: settings({ remoteEndpoint: 'http://example.test', externalProcessing: true }),
      local,
      remote,
    });
    expect(remote).not.toHaveBeenCalled();
    expect(result.provider).toBe('local');
  });

  it('falls back locally when a remote answer has no citations', async () => {
    const result = await runAI({
      feature: 'chat',
      settings: settings({ remoteEndpoint: 'https://example.test', externalProcessing: true }),
      local,
      remote: async () => ({ text: 'በተመረጠ ትምህርት መሠረት ይህ መልስ ነው።', citations: [] }),
    });
    expect(result.provider).toBe('local');
    expect(result.status).toBe('local-fallback');
  });

  it('falls back locally when a remote citation cannot be verified', async () => {
    const result = await runAI({
      feature: 'chat',
      settings: settings({ remoteEndpoint: 'https://example.test', externalProcessing: true }),
      local,
      remote: async () => ({ text: 'verified looking answer', citations: [{ id: 'invented' }] }),
    });
    expect(result.provider).toBe('local');
    expect(result.status).toBe('local-fallback');
  });

  it('falls back locally when remote text fails safety validation', async () => {
    const result = await runAI({
      feature: 'chat',
      settings: settings({ remoteEndpoint: 'https://example.test', externalProcessing: true }),
      local,
      remote: async () => ({ text: 'ኃጢአትህ ተሰርዟል።', citations: [] }),
    });
    expect(result.provider).toBe('local');
    expect(result.status).toBe('local-fallback');
  });

  it('accepts a safe, cited remote answer when consent is explicit', async () => {
    const result = await runAI({
      feature: 'chat',
      settings: settings({ remoteEndpoint: 'https://example.test', externalProcessing: true, mode: 'online' }),
      local,
      remote: async () => ({ text: 'በተመረጠ ትምህርት መሠረት ይህ መልስ ነው።', citations: [{ id: 'k-thought-vs-sin' }] }),
    });
    expect(result.provider).toBe('remote');
    expect(result.status).toBe('online');
    expect(result.citations).toHaveLength(1);
  });
});

describe('spiritual companion', () => {
  it('answers from the curated index with valid citations', () => {
    const result = composeCompanion('ሐሳብ በራሱ ኃጢአት ነው?', 'am');
    expect(result.data?.text.length).toBeGreaterThan(100);
    expect(result.citations?.length).toBeGreaterThan(0);
    expect(result.data?.sections.source).toContain('ምንጮች');
    expect(result.data?.text).not.toMatch(/ተሰርዟል|ነጥብ/);
  });

  it('says it cannot confirm unknown questions instead of inventing', () => {
    const result = composeCompanion('የሰማይ ቀለም ለምን ሰማያዊ ነው?', 'am');
    expect(result.data?.kind).toBe('unknown');
    expect(result.data?.sections.uncertainty).toContain('አልተገኘም');
    expect(result.citations).toHaveLength(0);
  });
});

describe('journal analyzer', () => {
  const entries = [
    { id: 'a', title: '2026-01-01', text: 'ዛሬ በጸሎት ሰላም አገኘሁ። ለቤተሰቤ አመሰግናለሁ።', createdAt: '2026-01-01T00:00:00Z' },
    { id: 'b', title: '2026-01-02', text: 'በሥራ ተጨነቅሁ፤ ተቆጣሁ።', createdAt: '2026-01-02T00:00:00Z' },
    { id: 'c', title: '2026-01-03', text: 'unselected text about prayer and family', createdAt: '2026-01-03T00:00:00Z' },
  ];

  it('reads only the selected entries', () => {
    const result = analyzeJournal(entries.slice(0, 2), 'am');
    expect(result.data?.entryCount).toBe(2);
    expect(result.data?.themes.map((theme) => theme.name)).toContain('ጸሎትና ምስጋና');
    expect(result.data?.summary).not.toContain('3 የተመረጡ');
  });

  it('never produces a sin or holiness score', () => {
    const result = analyzeJournal(entries.slice(0, 2), 'am');
    const text = JSON.stringify(result.data);
    expect(text).not.toMatch(/"(sin|holiness)?score"\s*:\s*\d|ነጥብ(ህ|ሽ)?\s*[:：]?\s*\d/);
    expect(result.data?.disclaimer).toContain('ምርመራም');
  });

  it('surfaces a support note for crisis language', () => {
    const result = analyzeJournal([{ id: 'x', title: 'today', text: 'ራሴን ማጥፋት እፈልጋለሁ', createdAt: '2026-01-01T00:00:00Z' }], 'am');
    expect(result.data?.supportNote).toContain('ካህን');
  });
});

describe('adaptive confession assistant', () => {
  const question = {
    id: 'q1',
    text: 'ስለ ሰው ተቆጥተሃል?',
    sensitive: false,
    priest: false,
    followUps: [{ id: 'f1', text: 'ዓላማህ ምን ነበር?', kind: 'intent' as const }],
  };

  it('does not pressure a declined answer', () => {
    const result = suggestExamFollowUps({ question, answer: 'decline', answeredFollowUps: {} });
    expect(result.data?.prompts).toHaveLength(0);
    expect(result.data?.guidance).toContain('አያስፈልግም');
  });

  it('treats yes as not automatically sin', () => {
    const result = suggestExamFollowUps({ question, answer: 'yes', answeredFollowUps: {} });
    expect(result.data?.guidance).toContain('«አዎ» በራሱ ኃጢአት አይደለም');
    expect(result.data?.prompts.length).toBeLessThanOrEqual(2);
  });

  it('never blames a victim on sensitive items', () => {
    const result = suggestExamFollowUps({
      question: { ...question, sensitive: true, text: 'የጥቃት ሰለባ ሆነሃል?', followUps: [] },
      answer: 'yes',
      answeredFollowUps: {},
    });
    expect(result.data?.guidance).toContain('የአንተ ጥፋት አይደለም');
  });
});

describe('Bible study assistant', () => {
  it('never invents a passage when no text is imported', () => {
    const result = buildBibleStudy({ bookId: 'psa', chapter: 23 });
    expect(result.data?.passage).toBe('');
    expect(result.data?.passageSource).toBe('none');
    expect(result.data?.limitations.join(' ')).toContain('አልተካተተም');
    expect(result.data?.facts.join(' ')).toContain('መዝሙረ ዳዊት');
    expect(result.data?.questions.length).toBeGreaterThan(2);
    const withVerse = buildBibleStudy({ bookId: 'psa', chapter: 23, verse: 1 });
    expect(withVerse.data?.verse).toBe(1);
    expect(withVerse.data?.facts.join(' ')).toContain('ቁጥር 1');
    expect(withVerse.data?.passage).toBe('');
  });

  it('quotes only user-supplied text and labels the edition', () => {
    const result = buildBibleStudy({ bookId: 'psa', chapter: 23, pastedText: 'እግዚአብሔር እረኛዬ ነው።' });
    expect(result.data?.passage).toBe('እግዚአብሔር እረኛዬ ነው።');
    expect(result.data?.edition).toContain('የተገባ');
    expect(result.data?.limitations.join(' ')).toContain('ማረጋገጥ');
  });
});

describe('confession draft', () => {
  it('drafts only selected responses and labels no sin degrees', () => {
    const session = createSession({ mode: 'general', limit: 4, seed: 3 });
    let current = session;
    for (const question of sessionQuestions(session)) {
      current = recordAnswer({ session: structuredClone(current), question, answer: 'yes', note: 'private note', followUps: {} });
    }
    const analysis = analyzeSession({ ...current, status: 'completed' });
    const first = analysis.items[0];
    const result = buildConfessionDraft(analysis, { selectedIds: [first.id], includeNotes: false, includeContext: true });
    const body = result.data?.sections.map((section) => section.body).join('\n') ?? '';
    expect(result.data?.selectedCount).toBe(1);
    expect(body).not.toContain('private note');
    expect(body).not.toMatch(/የኃጢአት ነጥብ|የቅድስና|ደረጃ/);
    expect(result.data?.sections).toHaveLength(7);
  });
});

describe('routine generator', () => {
  it('produces an editable plan without competition or guilt language', () => {
    const result = generateRoutine({ minutesPerDay: 15, daysPerWeek: 4, focus: ['prayer', 'scripture'] });
    expect(result.data?.blocks.length).toBeGreaterThan(0);
    expect(result.data?.guardrails.join(' ')).toContain('ውድድር');
    expect(result.data?.guardrails.join(' ')).not.toMatch(/\d+\s*(ነጥብ|ደረጃ)/);
  });
});
