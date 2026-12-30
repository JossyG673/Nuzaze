/**
 * NUZAZE — Confession preparation report.
 *
 * A structured, fully editable Amharic document. Sections map 1:1 to the
 * product specification. Nothing is exported unless the user edits/selects it.
 */

import type { AnalysisResult, ConcernItem } from './analysis';
import { LEVEL_LABEL } from './analysis';
import { formatEthiopian } from '../lib/ethiopianCalendar';
import { todayEthiopian } from '../lib/ethiopianCalendar';

export interface ReportSections {
  overview: string;
  matters: string;
  context: string;
  patterns: string;
  reflections: string;
  priestQuestions: string;
  reconciliation: string;
  closing: string;
}

export interface ConfessionReport {
  id: string;
  sessionId: string;
  createdAt: string;
  updatedAt: string;
  title: string;
  sections: ReportSections;
  selectedItemIds: string[];
  includeNotes: boolean;
  includeContext: boolean;
  status: 'draft' | 'ready';
  ethiopianDate: string;
}

export function reportItemLine(item: ConcernItem, includeContext: boolean, includeNotes: boolean): string {
  const lines: string[] = [];
  lines.push(`• ${item.questionText}`);
  lines.push(`   ምላሽ፦ ${item.answerLabel} — ${LEVEL_LABEL[item.level]}`);
  lines.push(`   አካባቢ፦ ${item.groupLabel ?? item.categoryName}`);
  if (item.note && includeNotes) lines.push(`   የግል ማብራሪያ፦ ${item.note}`);
  if (includeContext && item.context.length > 0) {
    for (const context of item.context) {
      lines.push(`   ${context.question} ${context.answer}`);
    }
  }
  return lines.join('\n');
}

export function buildReport(analysis: AnalysisResult, options: { includeContext?: boolean; includeNotes?: boolean } = {}): ConfessionReport {
  const includeContext = options.includeContext ?? true;
  const includeNotes = options.includeNotes ?? false;
  const relevant = analysis.items.filter((item) => item.level === 'concern' || item.level === 'attention');
  const open = analysis.items.filter((item) => item.level === 'open');
  const now = new Date();
  const ethDate = formatEthiopian(todayEthiopian(now));

  const matters = relevant.length
    ? relevant.map((item) => reportItemLine(item, includeContext, includeNotes)).join('\n\n')
    : 'በዚህ ምርመራ ውስጥ በትኩረት የተመዘገበ ጉዳይ አልተገኘም። ይህ ማለት ምንም ነገር የለም ማለት አይደለም፤ የራስህን ማስታወሻ መጨመር ትችላለህ።';

  const contextLines = relevant
    .filter((item) => item.context.length > 0)
    .flatMap((item) => item.context.map((c) => `• ${item.areaLabel}፦ ${c.question} ${c.answer}`));

  const openLines = open.map(
    (item) => `• ${item.questionText} — መልስ አልተሰጠም (በፈለግህ ጊዜ መመለስ ትችላለህ)`,
  );

  return {
    id: `report_${Date.now().toString(36)}`,
    sessionId: analysis.sessionId,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    title: `የንስሐ ዝግጅት ሪፖርት — ${analysis.title}`,
    selectedItemIds: [...relevant, ...open].map((item) => item.id),
    includeNotes,
    includeContext,
    status: 'draft',
    ethiopianDate: ethDate,
    sections: {
      overview: [
        `የምርመራ ዓይነት፦ ${analysis.title}`,
        `የተመለሱ ጥያቄዎች፦ ${analysis.overview.answered} ከ ${analysis.overview.totalQuestions}`,
        `«አዎ» የተባሉ፦ ${analysis.overview.affirmatives} | «አንዳንድ ጊዜ» የተባሉ፦ ${analysis.overview.sometimes}`,
        `ቀን፦ ${ethDate}`,
        'ይህ ሪፖርት የንስሐ ዝግጅት መሣሪያ ነው፤ የመጨረሻ ፍርድ አይሰጥም።',
      ].join('\n'),
      matters,
      context: contextLines.length ? contextLines.join('\n') : 'ተጨማሪ ማብራሪያ አልተመዘገበም።',
      patterns: analysis.patterns.length
        ? analysis.patterns.map((p) => `• ${p.note}`).join('\n')
        : 'ተደጋጋሚ ልማድ የሚያሳይ ጉዳይ አልተለየም።',
      reflections: analysis.reflections.length
        ? analysis.reflections.map((r) => `• ${r}`).join('\n')
        : 'የግል ማስታወሻህን መጨመር ትችላለህ።',
      priestQuestions: analysis.questionsForPriest.length
        ? analysis.questionsForPriest.map((q) => `• ${q}`).join('\n') + (openLines.length ? `\n\n${openLines.join('\n')}` : '')
        : 'ለካህን መጠየቅ የሚፈልገው ጉዳይ አልተመዘገበም።',
      reconciliation: analysis.reconciliation.length
        ? analysis.reconciliation.map((r) => `• ${r}`).join('\n')
        : 'የማስታረቅ እርምጃ አልተመዘገበም።',
      closing:
        'ይህ ሰነድ የግል ዝግጅትህ ነው። በካህንህ ፊት የምታካፍለው ነገር በራስህ ፍቃድ ብቻ ነው። «ልብህን መርምር። ስህተትህን በቅንነት ተገንዘብ። ንስሐ ለመግባት ተዘጋጅ።»',
    },
  };
}

export const REPORT_SECTION_TITLES: Record<keyof ReportSections, string> = {
  overview: '፩. የምርመራ አጠቃላይ እይታ',
  matters: '፪. በትኩረት የሚታዩ ጉዳዮች',
  context: '፫. ተያያዥ ሁኔታዎች',
  patterns: '፬. ተደጋጋሚ የባህሪ ጉዳዮች',
  reflections: '፭. የግል አንጸባራቂ',
  priestQuestions: '፮. ለካህን የሚቀርቡ ጥያቄዎች',
  reconciliation: '፯. የማስታረቅ እድሎች',
  closing: '፰. ማጠቃለያ',
};

export function reportToText(report: ConfessionReport): string {
  const lines = [report.title, `ቀን፦ ${report.ethiopianDate}`, ''];
  (Object.keys(REPORT_SECTION_TITLES) as Array<keyof ReportSections>).forEach((key) => {
    lines.push(REPORT_SECTION_TITLES[key]);
    lines.push(report.sections[key]);
    lines.push('');
  });
  return lines.join('\n');
}

export function emptyReportSections(): ReportSections {
  return {
    overview: '',
    matters: '',
    context: '',
    patterns: '',
    reflections: '',
    priestQuestions: '',
    reconciliation: '',
    closing: '',
  };
}
