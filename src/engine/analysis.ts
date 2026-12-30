/**
 * NUZAZE — Answer analysis.
 *
 * Four stages, all rule-based and explainable:
 *   1. Answer interpretation
 *   2. Context & intention analysis (follow-up answers)
 *   3. Possible spiritual concern classification
 *   4. Personalised confession preparation
 *
 * Hard guarantees encoded in this module:
 *   • No scores, rankings, probabilities or "holiness" measures.
 *   • A "አዎ" answer alone never becomes a sin verdict.
 *   • Involuntary thoughts, emotions, external pressure and clear mitigation are
 *     downgraded to a reflection note and never presented as a fault.
 *   • Sensitive / trauma-adjacent items are only ever invitations to reflection.
 */

import { ANSWER_OPTIONS, type AnswerKey, type ConcernArea, type FollowUpKind } from '../data/types';
import { CATEGORY_BY_ID } from '../data/categories';
import { scenarioGuidance } from './guidance';
import {
  answerLabel,
  groupMeta,
  questionFor,
  sessionQuestions,
  type ExamSession,
  type StoredAnswer,
} from './session';

export type ConcernLevel = 'reflection' | 'attention' | 'concern' | 'open';

export const LEVEL_LABEL: Record<ConcernLevel, string> = {
  reflection: 'ለአንጸባራቂነት',
  attention: 'ትኩረት የሚፈልግ',
  concern: 'ሊታይ የሚገባ',
  open: 'ግልጽ ያልሆነ',
};

export const LEVEL_HINT: Record<ConcernLevel, string> = {
  reflection: 'የተገኘው ሁኔታ ራስን ለማወቅ የሚጠቅም ነው። በራሱ የግድ ችግር አይደለም።',
  attention: 'የልማድ አቅጣጫ ሊሆን ይችላል። በትንሽ እርምጃ መሻሻል ይቻላል።',
  concern: 'በትሕትና ተመልክቶ ወደ ንስሐ ለመሄድ የሚጋብዝ ጉዳይ ነው። የመጨረሻ ፍርድ አይደለም።',
  open: 'መልስ ባለመስጠትህ ምክንያት ምንም ነገር አልተወሰነም። በፈለግህ ጊዜ መመለስ ትችላለህ።',
};

const AREA_LABEL: Record<ConcernArea, string> = {
  'relationship-with-god': 'ከእግዚአብሔር ጋር ያለ ግንኙነት',
  prayer: 'የጸሎትና የአምልኮ ልማድ',
  discipline: 'ጾምና ሥርዓት',
  family: 'የቤተሰብ ግንኙነት',
  neighbour: 'ከሰዎች ጋር ያለ ግንኙነት',
  speech: 'አንደበትና ንግግር',
  'inner-life': 'የውስጥ ሕይወት',
  responsibility: 'የግል ኃላፊነት',
  work: 'ትምህርትና ሥራ',
  wealth: 'ገንዘብና ሀብት',
  digital: 'ዲጂታል ሕይወት',
  community: 'ቤተክርስቲያንና ማኅበረሰብ',
  charity: 'ፍቅርና ምሕረት',
  growth: 'የግል መንፈሳዊ እድገት',
};

export interface ContextLine {
  question: string;
  answer: string;
  kind: FollowUpKind;
}

export interface ConcernItem {
  id: string;
  questionId: string;
  questionText: string;
  groupLabel?: string;
  categoryName: string;
  area: ConcernArea;
  areaLabel: string;
  answer: AnswerKey;
  answerLabel: string;
  level: ConcernLevel;
  levelLabel: string;
  /** What the possible concern relates to — never a verdict. */
  possibleConcern: string;
  explanation: string;
  context: ContextLine[];
  reflection: string;
  action: string;
  priest: boolean;
  note?: string;
  guidance?: string;
}

export interface CategoryStat {
  id: string;
  name: string;
  answered: number;
  total: number;
  attention: number;
}

export interface AnalysisResult {
  sessionId: string;
  mode: ExamSession['mode'];
  title: string;
  generatedAt: string;
  overview: {
    totalQuestions: number;
    answered: number;
    skipped: number;
    affirmatives: number;
    sometimes: number;
  };
  items: ConcernItem[];
  byCategory: CategoryStat[];
  patterns: Array<{ areaLabel: string; count: number; note: string }>;
  reflections: string[];
  questionsForPriest: string[];
  reconciliation: string[];
  forgottenMatters: string[];
  disclaimer: string;
}

export const ANALYSIS_DISCLAIMER =
  'ይህ ትንተና እራስን ለመመርመር የሚረዳ መሣሪያ ነው። የኃጢአት ደረጃ፣ የቅድስና ውጤት ወይም የመዳን ፍርድ አይሰጥም። የመጨረሻ ፍርድና ንስሐ ሥርዓት የካህን አገልግሎት ነው።';

function mitigation(stored: StoredAnswer): { mitigated: boolean; reasons: string[] } {
  const reasons: string[] = [];
  let mitigated = false;
  for (const [followUpId, entry] of Object.entries(stored.followUps ?? {})) {
    if (!entry?.choice) continue;
    if (!followUpId.includes('intent')) continue;
    if (/ያለማሰብ|በስሜት|በግዴታ|በግልጽ ሳላውቅ|መልስ አልሰጥም/.test(entry.choice)) {
      mitigated = true;
      reasons.push(entry.choice);
    } else if (/ሆን ብዬ|በራሴ ፍቃድ|ጥቅም ለማግኘት|ሌሎችን ለመጉዳት|ለማሳየት/.test(entry.choice)) {
      reasons.push(entry.choice);
    }
  }
  return { mitigated, reasons };
}

function frequencyNote(stored: StoredAnswer): string | undefined {
  for (const [id, entry] of Object.entries(stored.followUps ?? {})) {
    if (!id.includes('frequency') || !entry?.choice) continue;
    return entry.choice;
  }
  return undefined;
}

export function classify(stored: StoredAnswer, priestFlag: boolean): ConcernLevel {
  if (stored.skipped) return 'open';
  if (stored.answer === 'decline' || stored.answer === 'unsure') return 'open';
  if (stored.answer === 'no') return 'open';
  const { mitigated } = mitigation(stored);
  if (stored.answer === 'sometimes') return mitigated ? 'reflection' : 'attention';
  // answer === 'yes'
  if (mitigated) return 'reflection';
  const frequency = frequencyNote(stored);
  if (frequency && /ቀጣይ ልማድ|በተደጋጋሚ/.test(frequency)) return 'concern';
  return priestFlag ? 'concern' : 'attention';
}

export function analyzeSession(session: ExamSession): AnalysisResult {
  const questions = sessionQuestions(session);
  const items: ConcernItem[] = [];
  const categoryStats = new Map<string, CategoryStat>();

  for (const question of questions) {
    const stored = session.answers[question.id];
    const category = CATEGORY_BY_ID.get(question.category);
    const meta = groupMeta(question.group);
    const categoryName = category?.name ?? ('title' in (meta ?? {}) ? String((meta as { title?: string }).title ?? '') : '');
    const area = category?.area ?? 'growth';

    if (category) {
      const stat = categoryStats.get(category.id) ?? {
        id: category.id,
        name: category.name,
        answered: 0,
        total: 0,
        attention: 0,
      };
      stat.total += 1;
      if (stored && !stored.skipped) stat.answered += 1;
      categoryStats.set(category.id, stat);
    }

    if (!stored) continue;
    const level = classify(stored, Boolean(question.priest));
    if (level === 'open' && stored.answer === 'no') continue;

    const { reasons } = mitigation(stored);
    const context: ContextLine[] = [];
    for (const followUp of question.followUps ?? []) {
      const entry = stored.followUps?.[followUp.id];
      if (!entry) continue;
      const value = entry.choice || entry.text?.trim();
      if (!value) continue;
      context.push({ question: followUp.text, answer: value, kind: followUp.kind });
    }

    const guidance = scenarioGuidance(question, level);

    items.push({
      id: `item_${question.id}`,
      questionId: question.id,
      questionText: question.text,
      groupLabel: meta && 'title' in meta ? String((meta as { title?: string }).title) : question.group,
      categoryName,
      area,
      areaLabel: AREA_LABEL[area] ?? categoryName,
      answer: stored.answer,
      answerLabel: answerLabel(stored.answer),
      level,
      levelLabel: LEVEL_LABEL[level],
      possibleConcern:
        level === 'open'
          ? 'መልስ ባለመሰጠቱ ምንም ነገር አልተመደበም።'
          : `በ«${AREA_LABEL[area]}» አካባቢ ትኩረት የሚፈልግ ጉዳይ ሊኖር ይችላል።`,
      explanation: buildExplanation(level, reasons, category?.explanation ?? '', question.sensitive),
      context,
      reflection: question.reflection ?? category?.description ?? '',
      action: question.action ?? category?.action ?? 'በትንሽ እርምጃ ጀምር።',
      priest: Boolean(question.priest) || level === 'concern' || stored.answer === 'decline',
      note: stored.note,
      guidance,
    });

    if (category) {
      const stat = categoryStats.get(category.id);
      if (stat && (level === 'attention' || level === 'concern')) stat.attention += 1;
    }
  }

  const patternMap = new Map<string, number>();
  for (const item of items) {
    if (item.level !== 'attention' && item.level !== 'concern') continue;
    patternMap.set(item.areaLabel, (patternMap.get(item.areaLabel) ?? 0) + 1);
  }
  const patterns = [...patternMap.entries()]
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .map(([areaLabel, count]) => ({
      areaLabel,
      count,
      note: `በ«${areaLabel}» አካባቢ ${count} ጉዳዮች ተገኝተዋል። የተደጋጋሚ ልማድ ሊሆን ይችል ይሆናል፤ በትሕትና መመልከት ይጠቅማል።`,
    }));

  const reflections = unique(items.filter((i) => i.level !== 'open').map((i) => i.reflection)).slice(0, 8);
  const questionsForPriest = unique(
    items
      .filter((i) => i.priest)
      .map((i) => `«${i.questionText}» — ${i.groupLabel ?? i.areaLabel}`),
  ).slice(0, 12);
  const reconciliation = unique(
    items
      .filter((i) => ['family', 'neighbour', 'speech', 'wealth', 'charity', 'community'].includes(i.area))
      .filter((i) => i.level === 'attention' || i.level === 'concern')
      .map((i) => i.action),
  ).slice(0, 10);

  const answeredEntries = Object.values(session.answers).filter((a) => !a.skipped);
  return {
    sessionId: session.id,
    mode: session.mode,
    title: session.title,
    generatedAt: new Date().toISOString(),
    overview: {
      totalQuestions: session.questionIds.length,
      answered: answeredEntries.length,
      skipped: Object.values(session.answers).filter((a) => a.skipped).length,
      affirmatives: answeredEntries.filter((a) => a.answer === 'yes').length,
      sometimes: answeredEntries.filter((a) => a.answer === 'sometimes').length,
    },
    items,
    byCategory: [...categoryStats.values()].sort((a, b) => a.id.localeCompare(b.id)),
    patterns,
    reflections,
    questionsForPriest,
    reconciliation,
    forgottenMatters: session.forgottenMatters,
    disclaimer: ANALYSIS_DISCLAIMER,
  };
}

function buildExplanation(
  level: ConcernLevel,
  mitigationReasons: string[],
  categoryExplanation: string,
  sensitive?: boolean,
): string {
  const parts: string[] = [];
  if (level === 'reflection') {
    parts.push('የመረጥከው ሁኔታ (ለምሳሌ፦ ያለማሰብ፣ በስሜት ወይም በግዴታ ሁኔታ) ራሱን የቻለ ጉዳት እንደሌለው ያሳያል።');
    if (mitigationReasons.length > 0) parts.push(`የመረጥከው ምክንያት፦ «${mitigationReasons[0]}»።`);
  } else if (level === 'attention') {
    parts.push('ይህ አንድ ጊዜ ብቻ ሊሆን ይችላል፤ ወይም ቀስ በቀስ የሚመጣ ልማድ ሊሆን ይችላል። መመርመሩ ራሱ መሻሻል ነው።');
  } else if (level === 'concern') {
    parts.push('ይህ ጉዳይ በትሕትና ተመልክቶ ወደ ንስሐ ለመሄድ የሚጋብዝ ነው። የመጨረሻ ፍርድ አይደለም፤ የካህን መመሪያ ይጠቅማል።');
  } else {
    parts.push('መልስ ስላልተሰጠ ምንም አይነት ምድብ አልተሰጠም።');
  }
  if (sensitive) {
    parts.push('ይህ ጉዳይ ስሜታዊ ሊሆን ይችላል። ማስታወስ ወይም መግለጽ ግዴታ አይደለም።');
  }
  if (categoryExplanation) parts.push(categoryExplanation);
  return parts.join(' ');
}

function unique(values: string[]): string[] {
  return [...new Set(values.filter((v) => v && v.trim().length > 0))];
}

export const FORGOTTEN_MATTER_PROMPTS = [
  'የረሳኸው የምትፈጽመው ቃል አለ?',
  'ይቅርታ መጠየቅ የሚገባህ ሰው አለ?',
  'ለእርዳታ የሚያስፈልገውን ሰው ችላ ብለህ ታውቃለህ?',
  'ለካህን ለመጠየቅ የምትፈልገው የተረሳ ጉዳይ አለ?',
  'የተመለሰ ንብረት ወይም ያልተከፈለ ዕዳ አለ?',
  'ያልተጠበቀ ቃል ወይም ያልተጠገነ ግንኙነት አለ?',
  'በስልክ ወይም በመስመር ላይ የጎዳህ ነገር አለ?',
  'ዛሬ ልታመሰግን የሚገባህ ነገር አለ?',
];

export function answerOptionLabel(answer: AnswerKey): string {
  return ANSWER_OPTIONS.find((o) => o.key === answer)?.label ?? answer;
}

/** Resolve a stored answer even when the question moved between bank versions. */
export function resolveQuestion(id: string) {
  return questionFor(id);
}
