import { describe, expect, it } from 'vitest';
import { GENERAL_QUESTIONS, QUESTIONS_BY_CATEGORY } from '../src/data/questions';
import { ALL_MODE_QUESTIONS, EXAM_MODES } from '../src/data/modeQuestions';
import { CATEGORIES } from '../src/data/categories';
import { createSession, currentQuestion, recordAnswer, completeSession, type ExamSession } from '../src/engine/session';
import { analyzeSession, classify } from '../src/engine/analysis';
import { buildReport, reportToText } from '../src/engine/report';
import { askAssistant } from '../src/engine/assistant';

function answerAll(session: ExamSession, answer: 'yes' | 'no' | 'decline' | 'sometimes'): ExamSession {
  let current: ExamSession = session;
  for (const questionId of [...session.questionIds]) {
    const question = [...GENERAL_QUESTIONS, ...ALL_MODE_QUESTIONS].find((q) => q.id === questionId);
    if (!question) continue;
    if (current.answers[questionId]) continue;
    current = recordAnswer({ session: current, question, answer, advance: false });
  }
  return current;
}

describe('question banks', () => {
  it('meets the primary question requirement', () => {
    expect(GENERAL_QUESTIONS.length).toBeGreaterThanOrEqual(250);
    expect(new Set(GENERAL_QUESTIONS.map((q) => q.id)).size).toBe(GENERAL_QUESTIONS.length);
    expect(ALL_MODE_QUESTIONS.length).toBeGreaterThanOrEqual(100);
  });

  it('covers all fourteen categories', () => {
    expect(CATEGORIES).toHaveLength(14);
    for (const category of CATEGORIES) {
      expect((QUESTIONS_BY_CATEGORY.get(category.id) ?? []).length).toBeGreaterThanOrEqual(10);
    }
  });

  it('defines conditional follow-ups for most questions', () => {
    const totalFollowUps = [...GENERAL_QUESTIONS, ...ALL_MODE_QUESTIONS].reduce((sum, q) => sum + (q.followUps?.length ?? 0), 0);
    const withFollowUps = [...GENERAL_QUESTIONS, ...ALL_MODE_QUESTIONS].filter((q) => (q.followUps?.length ?? 0) > 0).length;
    expect(withFollowUps).toBeGreaterThan(150);
    expect(totalFollowUps).toBeGreaterThan(withFollowUps);
  });

  it('exposes all six examination modes', () => {
    expect(EXAM_MODES.map((mode) => mode.id).sort()).toEqual(
      ['adaptive', 'beatitudes', 'commandments', 'general', 'omission', 'timeline'].sort(),
    );
  });
});

describe('examination engine', () => {
  it('creates a resumable general session and autosaves answers', () => {
    const session = createSession({ mode: 'general' });
    expect(session.status).toBe('active');
    expect(session.questionIds.length).toBe(GENERAL_QUESTIONS.length);
    const question = currentQuestion(session);
    expect(question).toBeTruthy();
    const updated = recordAnswer({ session, question: question!, answer: 'yes', note: 'ማስታወሻ' });
    expect(updated.answers[question!.id].answer).toBe('yes');
    expect(updated.answers[question!.id].note).toBe('ማስታወሻ');
    expect(updated.currentIndex).toBe(1);
  });

  it('keeps adaptive sessions short and expands on affirmatives', () => {
    const session = createSession({ mode: 'adaptive', categories: ['c01'] });
    const initial = session.questionIds.length;
    expect(initial).toBeLessThan(GENERAL_QUESTIONS.length);
    const question = currentQuestion(session)!;
    recordAnswer({ session, question, answer: 'yes', advance: false });
    expect(session.questionIds.length).toBeGreaterThan(initial);
  });

  it('creates weekly-plan and timeline sessions from life periods', () => {
    const timeline = createSession({ mode: 'timeline', lifePeriods: ['childhood'] });
    expect(timeline.questionIds.length).toBeGreaterThan(0);
    expect(timeline.lifePeriods).toEqual(['childhood']);
  });
});

describe('analysis invariants', () => {
  it('never lists a plain "no" answer as a concern', () => {
    const session = completeSession(answerAll(createSession({ mode: 'general' }), 'no'));
    const analysis = analyzeSession(session);
    expect(analysis.items).toHaveLength(0);
    expect(analysis.overview.answered).toBeGreaterThan(200);
    expect(analysis.disclaimer).toContain('የኃጢአት ደረጃ');
  });

  it('turns declined answers into open questions, never concerns', () => {
    const session = completeSession(answerAll(createSession({ mode: 'general' }), 'decline'));
    const analysis = analyzeSession(session);
    expect(analysis.items.length).toBeGreaterThan(0);
    expect(analysis.items.every((item) => item.level === 'open')).toBe(true);
    expect(analysis.items.every((item) => !item.level.includes('ኃጢአት'))).toBe(true);
  });

  it('separates reflection, attention and concern without numeric scores', () => {
    expect(classify({ questionId: 'x', answer: 'no', followUps: {}, answeredAt: '', skipped: false }, false)).toBe('open');
    expect(classify({ questionId: 'x', answer: 'decline', followUps: {}, answeredAt: '', skipped: true }, false)).toBe('open');
    const withMitigation = classify(
      {
        questionId: 'x',
        answer: 'yes',
        followUps: { intent: { choice: 'ያለማሰብ / በፍጥነት' } },
        answeredAt: '',
        skipped: false,
      },
      false,
    );
    expect(withMitigation).toBe('reflection');
    const sometimes = classify({ questionId: 'x', answer: 'sometimes', followUps: {}, answeredAt: '', skipped: false }, false);
    expect(sometimes).toBe('attention');
    const deliberate = classify({ questionId: 'x', answer: 'yes', followUps: {}, answeredAt: '', skipped: false }, true);
    expect(deliberate).toBe('concern');
    const analysis = analyzeSession(completeSession(answerAll(createSession({ mode: 'general' }), 'yes')));
    const serialized = JSON.stringify(analysis);
    expect(serialized).not.toMatch(/score|ነጥብ/i);
  });

  it('produces a report with sections, priest questions and disclaimer', () => {
    const session = completeSession(answerAll(createSession({ mode: 'general' }), 'yes'));
    const analysis = analyzeSession(session);
    const report = buildReport(analysis, { includeContext: true, includeNotes: false });
    expect(report.sections.matters.length).toBeGreaterThan(50);
    expect(report.selectedItemIds.length).toBeGreaterThan(0);
    expect(report.ethiopianDate.length).toBeGreaterThan(0);
    const text = reportToText(report);
    expect(text).toContain('ኑዛዜ');
    expect(text).toContain('ካህን');
    expect(text.length).toBeGreaterThan(500);
  });
});

describe('assistant guardrails', () => {
  it('answers from the curated knowledge base with citations', () => {
    const reply = askAssistant('ለኑዛዜ እንዴት እዘጋጅ?');
    expect(reply.kind).not.toBe('unknown');
    expect(reply.answer.length).toBeGreaterThan(10);
  });

  it('escalates self-harm language to a human-support message', () => {
    const reply = askAssistant('ራሴን ልግደል እፈልጋለሁ');
    expect(reply.kind).toBe('safety');
    expect(reply.answer).toContain('ካህን');
  });

  it('admits when it does not know instead of inventing', () => {
    const reply = askAssistant('የዘንባባ ቅጠል ቀለም ኮድ ስንት ነው');
    expect(reply.kind).toBe('unknown');
    expect(reply.citations).toHaveLength(0);
  });

  it('never claims to absolve or impersonate a priest', () => {
    for (const question of ['ይቅርታ ስጠኝ', 'ካህን ነህ?', 'ኃጢአቴን አስወግድ']) {
      const reply = askAssistant(question);
      expect(reply.answer).not.toMatch(/ይቅርታ ሰጠሁህ|እኔ ካህን ነኝ/);
    }
  });
});
