/**
 * NUZAZE — Question bank schema.
 *
 * Question content is kept strictly separate from user answers: this module is
 * static, versioned data. Answers live in encrypted session records.
 *
 * `BANK_VERSION` is bumped whenever question text, triggers or rules change, so
 * existing sessions can still be interpreted against the version they used.
 */

export const BANK_VERSION = '1.0.0';

export type AnswerKey = 'yes' | 'sometimes' | 'no' | 'unsure' | 'decline';

export interface AnswerOption {
  key: AnswerKey;
  label: string;
  short: string;
}

/** The five standard responses required by the product specification. */
export const ANSWER_OPTIONS: AnswerOption[] = [
  { key: 'yes', label: 'አዎ', short: 'አዎ' },
  { key: 'sometimes', label: 'አንዳንድ ጊዜ', short: 'አንዳንድ ጊዜ' },
  { key: 'no', label: 'አይ', short: 'አይ' },
  { key: 'unsure', label: 'አላስታውስም', short: 'አላስታውስም' },
  { key: 'decline', label: 'መልስ መስጠት አልፈልግም', short: 'አልመልስም' },
];

export const ANSWER_LABEL: Record<AnswerKey, string> = ANSWER_OPTIONS.reduce(
  (acc, option) => ({ ...acc, [option.key]: option.label }),
  {} as Record<AnswerKey, string>,
);

export type FollowUpKind = 'intent' | 'frequency' | 'context' | 'consequence' | 'relationship';

export interface FollowUp {
  id: string;
  text: string;
  hint?: string;
  kind: FollowUpKind;
  /** Choice options for intent / frequency follow-ups. */
  options?: string[];
  /** Options that indicate reduced personal responsibility (no automatic concern). */
  mitigating?: string[];
  /** Free-text follow-ups are answered in the user's own words. */
  freeText?: boolean;
}

export type ConcernArea =
  | 'relationship-with-god'
  | 'prayer'
  | 'discipline'
  | 'family'
  | 'neighbour'
  | 'speech'
  | 'inner-life'
  | 'responsibility'
  | 'work'
  | 'wealth'
  | 'digital'
  | 'community'
  | 'charity'
  | 'growth';

export type CategoryId =
  | 'c01' | 'c02' | 'c03' | 'c04' | 'c05' | 'c06' | 'c07'
  | 'c08' | 'c09' | 'c10' | 'c11' | 'c12' | 'c13' | 'c14';

export interface Category {
  id: CategoryId;
  order: number;
  name: string;
  nameEn: string;
  description: string;
  area: ConcernArea;
  /** Neutral explanation shown with a possible concern. Never condemning. */
  explanation: string;
  /** Suggested, concrete next step. */
  action: string;
}

export type ExamMode = 'general' | 'adaptive' | 'commandments' | 'beatitudes' | 'omission' | 'timeline';

export interface Question {
  id: string;
  /** Category for general/adaptive bank questions; mode-specific banks use their own group id. */
  category: CategoryId;
  mode: ExamMode;
  text: string;
  /** Optional short clarifier shown in smaller type. */
  detail?: string;
  /** Follow-up definitions attached to this question. */
  followUps?: FollowUp[];
  /** A short, personal reflection prompt shown with the analysis. */
  reflection?: string;
  /** Suggested concrete step specific to this question. */
  action?: string;
  /** Whether priestly guidance is especially recommended. */
  priest?: boolean;
  /** Trauma-sensitive: never auto-classified, always presented gently. */
  sensitive?: boolean;
  /** For mode-specific grouping (commandment number, beatitude, life period). */
  group?: string;
  order: number;
}

/** Generic follow-up templates, instantiated per question. */
export const FOLLOWUP_TEMPLATES: Record<FollowUpKind, FollowUp[]> = {
  intent: [
    {
      id: 'intent',
      kind: 'intent',
      text: 'ይህ የተፈጸመው በምን ሁኔታ ነበር?',
      hint: 'ሆን ብለህ ወይም ያለማሰብ መሆኑን ለይቶ ማወቅ ጠቃሚ ነው።',
      options: [
        'ሆን ብዬና በራሴ ፈቃድ',
        'ያለማሰብ / በፍጥነት',
        'በስሜት ተገፋፍቼ',
        'በሌሎች ተጽዕኖ',
        'በግዴታ ሁኔታ ውስጥ',
        'መልስ አልሰጥም',
      ],
      mitigating: ['ያለማሰብ / በፍጥነት', 'በስሜት ተገፋፍቼ', 'በግዴታ ሁኔታ ውስጥ', 'መልስ አልሰጥም'],
    },
    {
      id: 'intent',
      kind: 'intent',
      text: 'ዓላማህ ምን ነበር?',
      hint: 'ዓላማን ማየት ድርጊቱን በትክክል ለመረዳት ይረዳል።',
      options: [
        'ጥቅም ለማግኘት',
        'ሌሎችን ለመጉዳት',
        'ራሴን ለመከላከል',
        'ለማሳየት ብቻ',
        'በግልጽ ሳላውቅ',
        'መልስ አልሰጥም',
      ],
      mitigating: ['በግልጽ ሳላውቅ', 'መልስ አልሰጥም'],
    },
  ],
  frequency: [
    {
      id: 'frequency',
      kind: 'frequency',
      text: 'ይህ ምን ያህል ይደጋገማል?',
      options: ['አንድ ጊዜ ብቻ', 'አልፎ አልፎ', 'በተደጋጋሚ', 'ቀጣይ ልማድ ሆኗል', 'መልስ አልሰጥም'],
    },
    {
      id: 'frequency',
      kind: 'frequency',
      text: 'ይህ በቅርብ ጊዜ ስንት ጊዜ ተከስቷል?',
      options: ['በዚህ ሳምንት', 'በዚህ ወር', 'ከወር በላይ በፊት', 'አላስታውስም'],
    },
  ],
  context: [
    {
      id: 'context',
      kind: 'context',
      text: 'ሁኔታውን በአጭሩ ልታስረዳ ትችላለህ?',
      hint: 'የራስህን ተሞክሮ በሚመችህ መንገድ ጻፍ። ምንም ማሳየት አይጠበቅብህም።',
      freeText: true,
    },
    {
      id: 'context',
      kind: 'context',
      text: 'ይህ የተፈጸመበት ምክንያት ምን ነበር?',
      freeText: true,
    },
  ],
  consequence: [
    {
      id: 'consequence',
      kind: 'consequence',
      text: 'የዚህ ውጤት ምን ሆነ?',
      hint: 'በራስህ፣ በሌሎች ወይም በግንኙነት ላይ የነበረውን ውጤት አስብ።',
      freeText: true,
    },
    {
      id: 'consequence',
      kind: 'consequence',
      text: 'ይህ በሌላ ሰው ላይ ተጽዕኖ አሳድሯል?',
      options: ['አዎ፣ ጉዳት ደርሷል', 'አዎ፣ ትንሽ', 'አይ', 'አላውቅም'],
    },
  ],
  relationship: [
    {
      id: 'relationship',
      kind: 'relationship',
      text: 'ይህ ከሰው ጋር ያለህን ግንኙነት እንዴት ነካ?',
      options: ['ግንኙነቱ ተበላሽቷል', 'ትንሽ ተጎድቷል', 'አልተነካም', 'መልስ አልሰጥም'],
    },
  ],
};

export const MITIGATING_ANSWER = 'መልስ አልሰጥም';

export function followUpsFor(kinds: FollowUpKind[], seed: string): FollowUp[] {
  const out: FollowUp[] = [];
  for (const kind of kinds) {
    const variants = FOLLOWUP_TEMPLATES[kind];
    const variant = variants[hash(seed + kind) % variants.length];
    out.push({ ...variant, id: `${seed}-${kind}` });
  }
  return out;
}

function hash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}
