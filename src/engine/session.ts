/**
 * NUZAZE — Examination session engine.
 *
 * Pure functions only: sessions are plain JSON objects that the storage layer
 * encrypts. This keeps the adaptive rules testable and fully offline capable.
 */

import { ANSWER_OPTIONS, BANK_VERSION, type AnswerKey, type CategoryId, type ExamMode, type FollowUp, type Question } from '../data/types';
import { QUESTION_BY_ID, QUESTIONS_BY_CATEGORY } from '../data/questions';
import { EXAM_MODES, LIFE_PERIODS, MODE_QUESTIONS, MODE_QUESTION_BY_ID, COMMANDMENTS, BEATITUDES } from '../data/modeQuestions';
import { CATEGORY_BY_ID } from '../data/categories';

export interface FollowUpAnswer {
  choice?: string;
  text?: string;
  answeredAt?: string;
}

export interface StoredAnswer {
  questionId: string;
  answer: AnswerKey;
  note?: string;
  followUps: Record<string, FollowUpAnswer>;
  answeredAt: string;
  /** Set when the user pressed "skip" — revisitable, never counted as a response. */
  skipped?: boolean;
}

export interface ExamSession {
  id: string;
  mode: ExamMode;
  title: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  bankVersion: string;
  categories: CategoryId[];
  questionIds: string[];
  currentIndex: number;
  answers: Record<string, StoredAnswer>;
  forgottenMatters: string[];
  personalNotes: string;
  status: 'active' | 'completed';
  lifePeriods?: string[];
}

export interface CreateSessionOptions {
  mode: ExamMode;
  categories?: CategoryId[];
  lifePeriods?: string[];
  /** Limit for quick sessions, e.g. 20 questions. */
  limit?: number;
  seed?: number;
}

export function createId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

function shuffleSeeded<T>(items: T[], seed: number): T[] {
  const copy = [...items];
  let state = seed || 1;
  for (let i = copy.length - 1; i > 0; i -= 1) {
    state = (state * 1103515245 + 12345) % 2147483648;
    const j = state % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function allCategories(): CategoryId[] {
  return [...CATEGORY_BY_ID.keys()];
}

export function createSession(options: CreateSessionOptions): ExamSession {
  const now = new Date().toISOString();
  const mode = options.mode;
  const seed = options.seed ?? Math.floor(Math.random() * 1e9);
  const categories = options.categories && options.categories.length > 0 ? options.categories : allCategories();

  let questionIds: string[] = [];

  if (mode === 'general' || mode === 'adaptive') {
    if (mode === 'adaptive') {
      // Start with three seed questions per chosen category; deeper questions are
      // appended dynamically as answers reveal relevant areas.
      questionIds = categories.flatMap((categoryId) => {
        const inCategory = QUESTIONS_BY_CATEGORY.get(categoryId) ?? [];
        return shuffleSeeded(inCategory, seed + categoryId.charCodeAt(1))
          .slice(0, 3)
          .map((q) => q.id);
      });
    } else {
      questionIds = categories.flatMap((categoryId) =>
        (QUESTIONS_BY_CATEGORY.get(categoryId) ?? []).map((q) => q.id),
      );
    }
  } else if (mode === 'timeline') {
    const periods = options.lifePeriods && options.lifePeriods.length > 0
      ? options.lifePeriods
      : LIFE_PERIODS.map((p) => p.id);
    questionIds = periods.flatMap((periodId) =>
      (MODE_QUESTIONS.timeline ?? []).filter((q) => q.group === periodId).map((q) => q.id),
    );
  } else {
    questionIds = (MODE_QUESTIONS[mode] ?? []).map((q) => q.id);
  }

  if (options.limit && options.limit > 0) questionIds = questionIds.slice(0, options.limit);

  return {
    id: createId('exam'),
    mode,
    title: modeTitle(mode, categories),
    createdAt: now,
    updatedAt: now,
    bankVersion: BANK_VERSION,
    categories,
    questionIds,
    currentIndex: 0,
    answers: {},
    forgottenMatters: [],
    personalNotes: '',
    status: 'active',
    lifePeriods: options.lifePeriods,
  };
}

export function modeTitle(mode: ExamMode, categories: CategoryId[]): string {
  const meta = EXAM_MODES.find((m) => m.id === mode);
  const base = meta?.name ?? 'ምርመራ';
  if ((mode === 'general' || mode === 'adaptive') && categories.length > 0 && categories.length < 14) {
    const names = categories.map((c) => CATEGORY_BY_ID.get(c)?.name).filter(Boolean);
    return `${base} — ${names.slice(0, 3).join('፣ ')}${names.length > 3 ? '…' : ''}`;
  }
  return base;
}

export function questionFor(id: string): Question | undefined {
  return QUESTION_BY_ID.get(id) ?? MODE_QUESTION_BY_ID.get(id);
}

export function sessionQuestions(session: ExamSession): Question[] {
  return session.questionIds
    .map((id) => questionFor(id))
    .filter((q): q is Question => Boolean(q));
}

export function currentQuestion(session: ExamSession): Question | undefined {
  return questionFor(session.questionIds[session.currentIndex] ?? '');
}

export function answeredCount(session: ExamSession): number {
  return Object.values(session.answers).filter((a) => !a.skipped).length;
}

export function progressPercent(session: ExamSession): number {
  if (session.questionIds.length === 0) return 0;
  const touched = Object.keys(session.answers).length;
  return Math.min(100, Math.round((touched / session.questionIds.length) * 100));
}

/** Follow-ups apply to answers that may hide context or intention. */
export function followUpsForAnswer(question: Question, answer: AnswerKey): FollowUp[] {
  if (answer === 'no' || answer === 'decline') return [];
  if (question.sensitive && answer === 'unsure') return [];
  return question.followUps ?? [];
}

export function isFollowUpComplete(question: Question, stored?: StoredAnswer): boolean {
  if (!stored) return false;
  const required = followUpsForAnswer(question, stored.answer);
  return required.every((followUp) => {
    const entry = stored.followUps[followUp.id];
    if (!entry) return false;
    return Boolean(entry.choice && entry.choice.length > 0) || Boolean(entry.text && entry.text.trim().length > 0);
  });
}

export function followUpTriggersDeepening(answer: AnswerKey): boolean {
  return answer === 'yes' || answer === 'sometimes';
}

/**
 * Adaptive mode: after an affirmative answer, add the next unexplored question
 * from the same category so the examination follows what the person surfaced.
 */
export function appendAdaptiveQuestions(
  session: ExamSession,
  question: Question,
  answer: AnswerKey,
  maxPerCategory = 19,
): string[] {
  if (session.mode !== 'adaptive') return [];
  if (!followUpTriggersDeepening(answer)) return [];
  const inCategory = QUESTIONS_BY_CATEGORY.get(question.category) ?? [];
  const alreadyQueued = new Set(session.questionIds);
  const askedInCategory = session.questionIds.filter((id) => id.startsWith(`${question.category}q`)).length;
  if (askedInCategory >= maxPerCategory) return [];
  if (session.categories.length > 0 && !session.categories.includes(question.category)) return [];

  const next = inCategory.find((candidate) => !alreadyQueued.has(candidate.id));
  if (!next) return [];
  session.questionIds.push(next.id);
  return [next.id];
}

export interface RecordAnswerInput {
  session: ExamSession;
  question: Question;
  answer: AnswerKey;
  note?: string;
  followUps?: Record<string, FollowUpAnswer>;
  advance?: boolean;
}

export function recordAnswer({
  session,
  question,
  answer,
  note,
  followUps,
  advance = true,
}: RecordAnswerInput): ExamSession {
  const now = new Date().toISOString();
  const existing = session.answers[question.id];
  const merged: StoredAnswer = {
    questionId: question.id,
    answer,
    note: note ?? existing?.note,
    followUps: { ...(existing?.followUps ?? {}), ...(followUps ?? {}) },
    answeredAt: now,
    skipped: false,
  };
  session.answers[question.id] = merged;
  appendAdaptiveQuestions(session, question, answer);
  session.updatedAt = now;
  if (advance) {
    const nextIndex = session.questionIds.findIndex(
      (id, index) => index > session.currentIndex && !session.answers[id],
    );
    session.currentIndex = nextIndex >= 0 ? nextIndex : Math.min(session.currentIndex + 1, session.questionIds.length);
  }
  return session;
}

export function skipQuestion(session: ExamSession): ExamSession {
  const id = session.questionIds[session.currentIndex];
  if (id) {
    const existing = session.answers[id];
    session.answers[id] = {
      questionId: id,
      answer: existing?.answer ?? 'decline',
      followUps: existing?.followUps ?? {},
      answeredAt: new Date().toISOString(),
      skipped: true,
      note: existing?.note,
    };
  }
  session.currentIndex = Math.min(session.currentIndex + 1, session.questionIds.length);
  session.updatedAt = new Date().toISOString();
  return session;
}

export function goTo(session: ExamSession, index: number): ExamSession {
  session.currentIndex = Math.max(0, Math.min(index, session.questionIds.length - 1));
  return session;
}

export function completeSession(session: ExamSession): ExamSession {
  session.status = 'completed';
  session.completedAt = new Date().toISOString();
  session.updatedAt = session.completedAt;
  return session;
}

export function unansweredQuestions(session: ExamSession): Question[] {
  return sessionQuestions(session).filter((q) => {
    const stored = session.answers[q.id];
    return !stored || stored.skipped || !isFollowUpComplete(q, stored);
  });
}

export function answerLabel(answer: AnswerKey): string {
  return ANSWER_OPTIONS.find((option) => option.key === answer)?.label ?? answer;
}

export function groupMeta(group?: string) {
  if (!group) return undefined;
  return COMMANDMENTS.find((c) => c.id === group) ?? BEATITUDES.find((b) => b.id === group) ?? LIFE_PERIODS.find((p) => p.id === group);
}

/** Groups used by the UI to show mode-specific headers. */
export function groupsForMode(mode: ExamMode) {
  if (mode === 'commandments') return COMMANDMENTS.map((c) => ({ id: c.id, label: `${c.number}. ${c.title}`, reference: c.reference, explanation: c.explanation }));
  if (mode === 'beatitudes') return BEATITUDES.map((b) => ({ id: b.id, label: b.title, reference: b.reference, explanation: b.explanation }));
  if (mode === 'timeline') return LIFE_PERIODS.map((p) => ({ id: p.id, label: p.label, reference: '', explanation: p.guidance }));
  return [];
}
