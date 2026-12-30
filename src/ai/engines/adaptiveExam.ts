/**
 * Module 3 — Adaptive confession assistant (on-device floor).
 *
 * Runs beside the existing rule-based examination engine. It can only:
 *   • offer 1–2 optional reflection prompts,
 *   • name the dimension the prompt explores (intent, emotion, situation,
 *     temptation, harm received, omission),
 *   • remind the user that YES is not automatically sin.
 *
 * It cannot change the question bank, overwrite answers, add levels or push
 * the user to disclose. The rule engine remains authoritative.
 */

import type { AnswerKey, FollowUp, Question } from '../../data/types';
import type { AILanguage, LocalResult } from '../types';

export type AdaptiveDimension =
  | 'intent'
  | 'emotion'
  | 'thought'
  | 'temptation'
  | 'circumstance'
  | 'harm-received'
  | 'omission'
  | 'pastoral';

export interface AdaptivePrompt {
  id: string;
  dimension: AdaptiveDimension;
  prompt: string;
  optional: true;
}

export interface AdaptiveResult {
  declined: boolean;
  prompts: AdaptivePrompt[];
  guidance: string;
  note: string;
}

export interface AdaptiveInput {
  question: Pick<Question, 'id' | 'text' | 'sensitive' | 'priest' | 'followUps'>;
  answer: AnswerKey;
  answeredFollowUps: Record<string, { choice?: string; text?: string }>;
  existingFollowUps?: FollowUp[];
  language?: AILanguage;
}

const PROMPTS: Record<AdaptiveDimension, { am: string; en: string }> = {
  intent: {
    am: 'ይህ ድርጊት ሆን ተብሎ እንደተፈጸመ ነው ወይስ በስሜት ግፊት ውስጥ? (መልስ መስጠት አማራጭ ነው።)',
    en: 'Was this deliberate, or did it happen under emotional pressure? (Answering is optional.)',
  },
  emotion: {
    am: 'ከድርጊቱ በፊት ምን ስሜት ተሰማህ? ሌላ መንገድ መምረጥ ይቻል ነበር?',
    en: 'What were you feeling before it happened? Was another response possible?',
  },
  thought: {
    am: 'ይህ ሐሳብ በራሱ መጣ ወይስ ሆን ብለህ አሰላሰልከው? የመጣ ሐሳብ ብቻውን ኃጢአት ተብሎ አይፈረድም።',
    en: 'Did the thought arrive on its own, or did you dwell on it on purpose? An unwanted thought is not automatically sin.',
  },
  temptation: {
    am: 'ይህ ፈተና ተደጋግሞ የሚመጣ ነው? ፈተናውን መቋቋም የተሳነህበት ሁኔታ ምን ነበር?',
    en: 'Does this temptation keep returning? What made it hard to resist this time?',
  },
  circumstance: {
    am: 'የሁኔታው ክፍል ምን ነበር? (አካባቢ፣ ጫና፣ ጊዜ፣ የሌሎች ተጽዕኖ)',
    en: 'What part did the situation play? (environment, pressure, timing, other people)',
  },
  'harm-received': {
    am: 'በዚህ ጉዳይ የተጎዳው አንተ ከሆንክ፣ ያ ጉዳት የአንተ ስህተት አይደለም። ስለ ደህንነትህ ማውራት ትፈልጋለህ?',
    en: 'If you were the one harmed here, that harm is not your fault. Would you like to talk about your safety?',
  },
  omission: {
    am: 'ያልተደረገ ነገር አለ? (መርዳት አለመቻል፣ ማለት አለመቻል፣ ጊዜ አለመስጠት)',
    en: 'Is there something you did not do? (not being able to help, not speaking up, not making time)',
  },
  pastoral: {
    am: 'ይህ ጉዳይ ከካህን ጋር መነጋገር የሚመረጥበት ነው። ለካህን ምን ጥያቄ ማቅረብ ትፈልጋለህ?',
    en: 'This is a matter to discuss with a priest. What question would you like to bring?',
  },
};

function normalize(text: string): string {
  return text.toLowerCase().replace(/[።፣፤፥?!.,;:()«»"'’“”\-–—]/g, ' ').replace(/\s+/g, ' ').trim();
}

function existingText(input: AdaptiveInput): string {
  const definitions = (input.existingFollowUps ?? input.question.followUps ?? []).map((followUp) => followUp.text);
  const answers = Object.values(input.answeredFollowUps).map((answer) => `${answer.choice ?? ''} ${answer.text ?? ''}`);
  return normalize([...definitions, ...answers].join(' '));
}

function hasDimension(input: AdaptiveInput, dimension: AdaptiveDimension): boolean {
  const haystack = existingText(input);
  const probes: Record<AdaptiveDimension, RegExp> = {
    intent: /(ሆን ብለህ|ዓላማ|በሆን|deliberat|intent|ፈቃድህ)/,
    emotion: /(ስሜት|ተናደድ|ፈራህ|emotion|feeling)/,
    thought: /(ሐሳብ|ሃሳብ|thought)/,
    temptation: /(ፈተና|ተፈተን|tempt)/,
    circumstance: /(ሁኔታ|አካባቢ|ጫና|situation|context|pressure)/,
    'harm-received': /(ተጎዳ|ጉዳት|harm|hurt you)/,
    omission: /(አልረዳሁም|አልተናገርኩም|omission|did not)/,
    pastoral: /(ካህን|priest|pastoral)/,
  };
  return probes[dimension].test(haystack);
}

function dimensionForQuestion(input: AdaptiveInput): AdaptiveDimension {
  if (input.question.sensitive) {
    if (/(ተጎዳ|ተጎድተ|ጉዳት|ጥቃት|አስገደደ|abuse|assault|harass)/i.test(input.question.text)) return 'harm-received';
    return 'circumstance';
  }
  if (/(ሐሳብ|ሃሳብ|thought|ምናብ|fantas)/i.test(input.question.text)) return 'thought';
  if (/(ፈተና|tempt|ተፈተን)/i.test(input.question.text)) return 'temptation';
  if (/(አልረዳሁም|አልተናገርኩም|አልሰጠሁም|omission|failed to)/i.test(input.question.text)) return 'omission';
  return 'intent';
}

export function suggestExamFollowUps(input: AdaptiveInput): LocalResult<AdaptiveResult> {
  const language = input.language ?? 'am';
  const answer = input.answer;
  const prompt = (dimension: AdaptiveDimension): AdaptivePrompt => ({
    id: `ai_${input.question.id}_${dimension}`,
    dimension,
    prompt: PROMPTS[dimension][language],
    optional: true,
  });

  if (answer === 'decline' || answer === 'no') {
    return {
      data: {
        declined: answer === 'decline',
        prompts: [],
        guidance:
          answer === 'decline'
            ? language === 'en'
              ? 'You do not have to answer or explain. Skipping is allowed and nothing here counts against you.'
              : 'መልስ መስጠት ወይም ማብራራት አያስፈልግም። መዝለል ተፈቅዷል፤ እዚህ ምንም ነገር በአንተ ላይ አይቆጠርም።'
            : language === 'en'
              ? 'A “no” answer needs no explanation. If something still feels unsettled, you can add a note or ask a priest.'
              : '«አይ» የሚል መልስ ማብራሪያ አይፈልግም። አሁንም የማይረጋጋ ነገር ካለ ማስታወሻ መጨመር ወይም ካህንን መጠየቅ ትችላለህ።',
        note: language === 'en' ? 'Optional AI prompts. The examination rules are unchanged.' : 'አማራጭ የAI ጥያቄዎች። የምርመራ ደንቡ አልተለወጠም።',
      },
      citations: [{ id: 'k-thought-vs-sin', label: 'የሐሳብና የድርጊት ልዩነት — የNUZAZE መመሪያ', kind: 'app-doc', review: 'pending' }],
    };
  }

  const dimensions: AdaptiveDimension[] = [];
  const primary = dimensionForQuestion(input);
  dimensions.push(primary);
  if (answer === 'yes' && primary !== 'intent') dimensions.push('intent');
  if (answer === 'unsure' && !dimensions.includes('circumstance')) dimensions.push('circumstance');
  if (input.question.priest && !dimensions.includes('pastoral')) dimensions.push('pastoral');

  const prompts = dimensions
    .filter((dimension) => !hasDimension(input, dimension))
    .slice(0, 2)
    .map(prompt);

  const guidance = input.question.sensitive
    ? language === 'en'
      ? 'This topic is sensitive. Answering “yes” or “sometimes” does not by itself mean wrongdoing, and harm done to you is never your fault.'
      : 'ይህ ርዕስ ስሜታዊ ነው። «አዎ» ወይም «አንዳንድ ጊዜ» ማለት በራሱ ስህተት ማለት አይደለም፤ በአንተ ላይ የደረሰ ጉዳትም የአንተ ጥፋት አይደለም።'
    : language === 'en'
      ? '“Yes” is not automatically sin. Intent, knowledge, freedom and circumstance all matter, and only a priest can give pastoral guidance.'
      : '«አዎ» በራሱ ኃጢአት አይደለም። ዓላማ፣ እውቀት፣ ነፃነትና ሁኔታ ይቆጠራሉ፤ መንፈሳዊ መመሪያ መስጠት የካህን ነው።';

  return {
    data: {
      declined: false,
      prompts,
      guidance,
      note:
        language === 'en'
          ? 'Optional AI reflection. Nothing is added to your answers automatically.'
          : 'አማራጭ የAI አንጸባራቂ ጥያቄ። በራስህ ፈቃድ ካልሆነ በምላሾችህ ላይ ምንም አይጨመርም።',
    },
    citations: [{ id: 'k-thought-vs-sin', label: 'የሐሳብና የድርጊት ልዩነት — የNUZAZE መመሪያ', kind: 'app-doc', review: 'pending' }],
  };
}
