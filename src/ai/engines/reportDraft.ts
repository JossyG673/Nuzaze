/**
 * Module 5 — Confession preparation assistant (on-device floor).
 *
 * Turns only the responses the user ticked into an editable seven-part draft.
 * The user approves the document before it is saved or exported; nothing is
 * sent to a priest automatically and no answer is turned into a sin label.
 */

import type { AnalysisResult } from '../../engine/analysis';
import type { ReportSections } from '../../engine/report';
import { formatEthiopian, todayEthiopian } from '../../lib/ethiopianCalendar';
import { citationsForEntries } from '../knowledge';
import type { AILanguage, LocalResult } from '../types';

export type DraftSectionKey =
  | 'overview'
  | 'topics'
  | 'context'
  | 'patterns'
  | 'reflections'
  | 'priestQuestions'
  | 'commitments';

export interface DraftSection {
  key: DraftSectionKey;
  title: string;
  body: string;
}

export interface ConfessionDraft {
  sections: DraftSection[];
  reportSections: ReportSections;
  summary: string;
  selectedCount: number;
  includeNotes: boolean;
  includeContext: boolean;
  reviewNote: string;
}

export interface DraftOptions {
  selectedIds: string[];
  includeNotes?: boolean;
  includeContext?: boolean;
  language?: AILanguage;
}

export const DRAFT_TITLES: Record<DraftSectionKey, string> = {
  overview: '፩. አጠቃላይ እይታ',
  topics: '፪. የመረጥኩት ጉዳዮች',
  context: '፫. ሁኔታና ዓላማ',
  patterns: '፬. ተደጋጋሚ ገጽታዎች',
  reflections: '፭. የአንጸባራቂ ሐሳቦች',
  priestQuestions: '፮. ለካህን ጥያቄዎች',
  commitments: '፯. የማስተካከያ እርምጃዎች',
};

const EMPTY = 'በዚህ ክፍል ውስጥ የሚታይ ነገር አልተመረጠም።';

export function buildConfessionDraft(analysis: AnalysisResult, options: DraftOptions): LocalResult<ConfessionDraft> {
  const language = options.language ?? 'am';
  const includeNotes = options.includeNotes ?? false;
  const includeContext = options.includeContext ?? true;
  const selectedSet = new Set(options.selectedIds);
  const selected = analysis.items.filter((item) => selectedSet.has(item.id));
  const open = selected.filter((item) => item.level === 'open');
  const dated = formatEthiopian(todayEthiopian(new Date()));

  const byArea = new Map<string, string[]>();
  for (const item of selected) {
    if (item.level === 'open') continue;
    const list = byArea.get(item.areaLabel) ?? [];
    list.push(`• ${item.questionText} — ${item.answerLabel}`);
    if (includeNotes && item.note) list.push(`   የግል ማስታወሻ፦ ${item.note}`);
    byArea.set(item.areaLabel, list);
  }
  const topics = [...byArea.entries()].map(([area, lines]) => `${area}\n${lines.join('\n')}`).join('\n\n');

  const contextLines = includeContext
    ? selected
        .filter((item) => item.context.length > 0)
        .flatMap((item) => item.context.map((context) => `• ${item.areaLabel}፦ ${context.question} ${context.answer}`))
        .join('\n')
    : '';

  const reflections = selected
    .map((item) => `• ${item.reflection}`)
    .filter((line, index, all) => line.trim() !== '•' && all.indexOf(line) === index)
    .join('\n');

  const priestItems = selected.filter((item) => item.priest && item.level !== 'reflection');
  const priestLines = [
    ...priestItems.map((item) => `• ስለ «${item.questionText}» ካህንን ልመክር እፈልጋለሁ።`),
    ...open.map((item) => `• «${item.questionText}» — መልስ አልሰጠሁም፤ በፈለግሁ ጊዜ እናገራለሁ።`),
  ].join('\n');

  const commitments = selected
    .map((item) => `• ${item.action}`)
    .filter((line, index, all) => line.trim() !== '•' && all.indexOf(line) === index)
    .join('\n');

  const overview = [
    `የምርመራ ዓይነት፦ ${analysis.title}`,
    `የተመረጡ ምላሾች፦ ${selected.length}`,
    `ቀን፦ ${dated}`,
    'ይህ ሰነድ የንስሐ ዝግጅት ረቂቅ ነው፤ የመጨረሻ ፍርድ ወይም የኃጢአት መጠን አይደለም።',
  ].join('\n');

  const sections: DraftSection[] = [
    { key: 'overview', title: DRAFT_TITLES.overview, body: overview },
    { key: 'topics', title: DRAFT_TITLES.topics, body: topics || EMPTY },
    { key: 'context', title: DRAFT_TITLES.context, body: contextLines || EMPTY },
    {
      key: 'patterns',
      title: DRAFT_TITLES.patterns,
      body: analysis.patterns.length ? analysis.patterns.map((pattern) => `• ${pattern.note}`).join('\n') : EMPTY,
    },
    { key: 'reflections', title: DRAFT_TITLES.reflections, body: reflections || EMPTY },
    { key: 'priestQuestions', title: DRAFT_TITLES.priestQuestions, body: priestLines || EMPTY },
    { key: 'commitments', title: DRAFT_TITLES.commitments, body: commitments || EMPTY },
  ];

  const summary =
    language === 'en'
      ? `${selected.length} responses selected. ${priestItems.length} matters to discuss with a priest. This summary is editable and has not been sent anywhere.`
      : `${selected.length} ምላሾች ተመርጠዋል። ከካህን ጋር መነጋገር የሚፈልጉ ${priestItems.length} ጉዳዮች አሉ። ማጠቃለያው ሊታረም የሚችል ነው፤ ወደ የትም አልተላከም።`;

  const reportSections: ReportSections = {
    overview,
    matters: topics || EMPTY,
    context: contextLines || EMPTY,
    patterns: sections[3].body,
    reflections: sections[4].body,
    priestQuestions: priestLines || EMPTY,
    reconciliation: commitments || EMPTY,
    closing:
      language === 'en'
        ? 'This is your private preparation document. Share it only by your own choice. A priest alone gives pastoral guidance and absolution.'
        : 'ይህ የግል ዝግጅትህ ሰነድ ነው። በራስህ ፈቃድ ብቻ አካፍል። መንፈሳዊ መመሪያና ስርየት የሚሰጠው ካህን ብቻ ነው።',
  };

  return {
    data: {
      sections,
      reportSections,
      summary,
      selectedCount: selected.length,
      includeNotes,
      includeContext,
      reviewNote:
        language === 'en'
          ? 'Generated on this device from your own answers. Review and edit before saving.'
          : 'ከራስህ ምላሾች በመሣሪያህ ላይ የተዘጋጀ። ከማስቀመጥህ በፊት አንብበው አርትዕ።',
    },
    citations: citationsForEntries(['k-how-prepare', 'k-confess-what']),
  };
}
