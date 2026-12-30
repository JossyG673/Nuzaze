/**
 * Module 1 — Spiritual Companion (on-device floor).
 *
 * Composes a structured answer from the curated retrieval base:
 *   direct answer → explanation → verified source → next step → uncertainty.
 * It is retrieval-only: no generative text, no verdicts, no absolution.
 */

import { askAssistant, type AssistantReply } from '../../engine/assistant';
import { citationsForEntries } from '../knowledge';
import type { AICitation, AILanguage, LocalResult } from '../types';

export interface CompanionSections {
  direct: string;
  explanation: string;
  source: string;
  nextStep: string;
  uncertainty: string;
}

export interface CompanionAnswer {
  sections: CompanionSections;
  text: string;
  kind: AssistantReply['kind'];
  suggestions: string[];
  reviewNote?: string;
  citations: AICitation[];
}

const NEXT_STEP_AM =
  'ቀጣይ እርምጃ፦ ስለዚህ ጉዳይ በ«መንፈሳዊ ቤተ-መጻሕፍት» ማንበብ፣ በማስታወሻህ መጻፍ ወይም ለካህን ጥያቄ ማዘጋጀት ትችላለህ።';

const NEXT_STEP_EN =
  'Next step: read more in the Spiritual Library, write this in your journal, or prepare a question for your priest.';

const UNCERTAIN_AM =
  'እርግጠኛ ያልሆነው፦ ይህ መልስ ከተመረጠው የNUZAZE መዝገብ የተገኘ ነው፤ የካህን ማረጋገጫ ገና አልተጠናቀቀም። የግል ሁኔታህን የሚመለከት ውሳኔ በካህን ይወሰናል።';

const UNCERTAIN_EN =
  'What is uncertain: this answer comes from NUZAZE’s curated index and has not yet completed clergy review. Decisions about your personal situation belong with a priest.';

const UNKNOWN_SOURCE_AM = 'ከተፈቀደ ምንጭ ማረጋገጥ አልተቻለም።';
const UNKNOWN_SOURCE_EN = 'This could not be confirmed from an approved source.';

export function composeCompanion(question: string, language: AILanguage = 'am'): LocalResult<CompanionAnswer> {
  const reply = askAssistant(question);
  const citations = citationsForEntries(reply.entryIds);
  const source =
    citations.length > 0
      ? (language === 'en' ? 'Verified sources on this device: ' : 'የተመረጡ ምንጮች፦ ') +
        citations.map((citation) => citation.label).join(' · ')
      : language === 'en'
        ? UNKNOWN_SOURCE_EN
        : UNKNOWN_SOURCE_AM;

  const direct = reply.answer;
  const explanation =
    language === 'en'
      ? 'The answer above is assembled from the app’s approved indexing rules. It distinguishes teaching from reflection and never issues a spiritual verdict. English AI prose is not enabled in this build, so the verified text stays in Amharic.'
      : 'ይህ መልስ ከመተግበሪያው በተመረጠው የትምህርት መዝገብ የተገኘ ነው። ትምህርትንና የግል አንጸባራቂ ሐሳብን ይለያል፤ የመጨረሻ ፍርድ አይሰጥም።';

  const sections: CompanionSections = {
    direct,
    explanation,
    source,
    nextStep: language === 'en' ? NEXT_STEP_EN : NEXT_STEP_AM,
    uncertainty:
      reply.kind === 'unknown' || citations.length === 0
        ? language === 'en'
          ? 'What is uncertain: no approved entry matched this question. Please ask a priest rather than relying on this app.'
          : 'እርግጠኛ ያልሆነው፦ ከጥያቄው ጋር የሚዛመድ የተፈቀደ መዝገብ አልተገኘም። እባክህ በዚህ መተግበሪያ ሳይሆን ካህንን ጠይቅ።'
        : language === 'en'
          ? UNCERTAIN_EN
          : UNCERTAIN_AM,
  };

  const text = [
    sections.direct,
    '',
    (language === 'en' ? 'Explanation: ' : 'ማብራሪያ፦ ') + sections.explanation,
    (language === 'en' ? 'Source: ' : 'ምንጭ፦ ') + sections.source,
    sections.nextStep,
    sections.uncertainty,
  ].join('\n');

  return {
    data: {
      sections,
      text,
      kind: reply.kind,
      suggestions: reply.suggestions,
      reviewNote: reply.reviewNote,
      citations,
    },
    citations,
    notice: reply.reviewNote,
  };
}
