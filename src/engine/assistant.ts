/**
 * NUZAZE — On-device Amharic spiritual assistant.
 *
 * Retrieval-augmented, not generative: the assistant scores curated knowledge
 * entries against the user's question and composes an answer from the best
 * matches, citing each entry. It never fabricates content, never claims
 * priestly authority and never reads private records.
 *
 * An optional remote model endpoint can be enabled in Settings; it is off by
 * default and requires explicit consent + a warning about sending question text
 * off the device.
 */

import { KNOWLEDGE, SAFETY_RESPONSE, type KnowledgeEntry } from '../data/knowledge';
import { PRAYERS, TEACHINGS, GLOSSARY, READING_PLANS } from '../data/library';
import { EXAM_MODES } from '../data/modeQuestions';

export interface AssistantCitation {
  label: string;
  kind: string;
}

export interface AssistantReply {
  id: string;
  question: string;
  answer: string;
  citations: AssistantCitation[];
  suggestions: string[];
  kind: 'knowledge' | 'safety' | 'unknown' | 'feature';
  reviewNote?: string;
  /** Curated knowledge entries used to compose the answer (citation validation). */
  entryIds: string[];
}

const SAFETY_PATTERN = /ራሴን\s*ልግደል|ራሴን\s*ማጥፋት|ልሞት|መሞት\s*እፈልጋለሁ|suicide|kill myself|self.?harm/i;

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[።፣፤፥?!.,;:()«»"'’“”\-–—]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokens(text: string): string[] {
  return normalize(text)
    .split(' ')
    .filter((t) => t.length > 1);
}

function scoreEntry(entry: KnowledgeEntry, queryTokens: string[], rawQuery: string): number {
  const normalizedQuery = normalize(rawQuery);
  const titleTokens = tokens(entry.title);
  let score = 0;
  for (const keyword of entry.keywords) {
    const k = normalize(keyword);
    if (!k) continue;
    if (normalizedQuery.includes(k)) score += 6;
    else if (queryTokens.some((t) => t.includes(k) || k.includes(t))) score += 2;
  }
  for (const t of titleTokens) {
    if (queryTokens.includes(t)) score += 3;
  }
  for (const t of queryTokens) {
    if (normalize(entry.answer).includes(t)) score += 0.5;
  }
  return score;
}

/** Feature-aware answers for "how do I…" questions about the app itself. */
function featureAnswer(query: string): AssistantReply | null {
  const normalized = normalize(query);
  const mode = EXAM_MODES.find((m) => normalized.includes(normalize(m.name)));
  if (mode) {
    return {
      id: `feature_${mode.id}`,
      question: query,
      kind: 'feature',
      answer: `${mode.name}፦ ${mode.description} የሚገመተው ጊዜ ${mode.estimated}። ሁሉም ጥያቄዎች በመሣሪያህ ላይ ይቀመጣሉ፤ ኢንተርኔት አያስፈልግም። በ«ሕሊናዬን መመርመር» ገጽ ላይ መጀመር ትችላለህ።`,
      citations: [{ label: 'የኑዛዜ የምርመራ ዓይነቶች', kind: 'app-doc' }],
      suggestions: ['ለኑዛዜ እንዴት እዘጋጅ?', 'ሐሳብ በራሱ ኃጢአት ነው?'],
      entryIds: [],
    };
  }
  if (/ጸሎት/.test(normalized) && /(ማዕቀፍ|ቤተ|ዝርዝር|አሳይ)/.test(normalized)) {
    return {
      id: 'feature_prayers',
      question: query,
      kind: 'feature',
      answer: `በ«መንፈሳዊ ቤተ-መጻሕፍት» ውስጥ ${PRAYERS.length} የጸሎት ማዕቀፎች፣ ${TEACHINGS.length} ትምህርቶች፣ ${GLOSSARY.length} የቃላት ትርጉሞችና ${READING_PLANS.length} የንባብ እቅዶች አሉ። እያንዳንዱ ግብዓት የማረጋገጫ ሁኔታውን ያሳያል።`,
      citations: [{ label: 'የኑዛዜ መንፈሳዊ ቤተ-መጻሕፍት', kind: 'app-doc' }],
      suggestions: ['ጸሎት እንዴት እጀምር?', 'ያለ ኢንተርኔት ይሠራል?'],
      entryIds: [],
    };
  }
  return null;
}

export function askAssistant(question: string): AssistantReply {
  const trimmed = question.trim();
  if (SAFETY_PATTERN.test(trimmed)) {
    return {
      id: `safety_${Date.now()}`,
      question: trimmed,
      kind: 'safety',
      answer: SAFETY_RESPONSE,
      citations: [{ label: 'የኑዛዜ የደህንነት መመሪያ', kind: 'app-doc' }],
      suggestions: ['ለኑዛዜ እንዴት እዘጋጅ?', 'በጣም ተጨንቂያለሁ'],
      entryIds: [],
    };
  }

  const feature = featureAnswer(trimmed);
  const queryTokens = tokens(trimmed);
  const ranked = KNOWLEDGE.map((entry) => ({ entry, score: scoreEntry(entry, queryTokens, trimmed) }))
    .filter((r) => r.score >= 5)
    .sort((a, b) => b.score - a.score);

  if (feature && (ranked.length === 0 || ranked[0].score < 8)) {
    return feature;
  }

  if (ranked.length === 0) {
    return {
      id: `unknown_${Date.now()}`,
      question: trimmed,
      kind: 'unknown',
      answer:
        'ይህን ጥያቄ በተመረጠው የትምህርት መዝገብ ውስጥ አላገኘሁትም። ስለዚህ ጉዳይ ከኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ካህን መጠየቅ የተሻለ ነው። በ«መንፈሳዊ ቤተ-መጻሕፍት» ውስጥ መፈለግም ትችላለህ።',
      citations: [],
      suggestions: ['ለኑዛዜ እንዴት እዘጋጅ?', 'የጾም ቀናት እንዴት ይታወቃሉ?', 'መተግበሪያውን እንዴት እጠቀም?'],
      entryIds: [],
    };
  }

  const primary = ranked[0].entry;
  const secondary = ranked.slice(1, 3).map((r) => r.entry);
  const answer = [primary.answer, ...secondary.map((e) => `${e.title}፦ ${e.answer}`)].join('\n\n');

  return {
    id: `answer_${Date.now()}`,
    question: trimmed,
    kind: 'knowledge',
    answer,
    citations: [...primary.sources, ...secondary.flatMap((e) => e.sources)].slice(0, 6).map((s) => ({
      label: s.label,
      kind: s.kind,
    })),
    suggestions: primary.suggestPriest
      ? ['ለካህን ምን ጥያቄ ላቅርብ?', 'ማስታረቅ እንዴት ይጀመራል?']
      : ['ጸሎት እንዴት እጀምር?', 'ያለ ኢንተርኔት ይሠራል?'],
    reviewNote: primary.review === 'pending' ? 'ይህ መልስ የካህን ማረጋገጫ በመጠባበቅ ላይ ነው።' : undefined,
    entryIds: [primary.id, ...secondary.map((entry) => entry.id)],
  };
}

export const SUGGESTED_QUESTIONS = [
  'ለኑዛዜ እንዴት እዘጋጅ?',
  'ሐሳብ በራሱ ኃጢአት ነው?',
  'የጾም ቀናት እንዴት ይታወቃሉ?',
  'ለካህን ምን ጥያቄ ላቅርብ?',
  'ያለ ኢንተርኔት ይሠራል?',
  'መጽሐፍ ቅዱስ ሙሉ ጽሑፍ አለ?',
];
