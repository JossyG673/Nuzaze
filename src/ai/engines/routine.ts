/**
 * Module 7 — Spiritual routine generator (on-device floor).
 *
 * Builds a small, realistic weekly rhythm from the user's own time budget and
 * focus areas. It has no rankings, competitions or streaks, never shames a
 * missed day, and every block can be edited, paused or deleted. Saving a plan
 * only adds ordinary planner activities, so no new storage shape is forced.
 */

import type { AILanguage, LocalResult } from '../types';

export type RoutineFocus = 'prayer' | 'scripture' | 'fasting' | 'charity' | 'family' | 'rest';

export interface RoutineRequest {
  minutesPerDay: number;
  daysPerWeek: number;
  focus: RoutineFocus[];
  language?: AILanguage;
}

export interface RoutineBlock {
  id: string;
  title: string;
  detail: string;
  minutes: number;
  slot: 'ጠዋት' | 'ማታ' | 'በቀን ውስጥ';
  kind: RoutineFocus | 'review';
  day: number;
}

export interface RoutinePlan {
  blocks: RoutineBlock[];
  weeklySummary: string;
  guardrails: string[];
  totalMinutes: number;
}

const FOCUS_LABEL: Record<RoutineFocus, { am: string; en: string; detail: string }> = {
  prayer: {
    am: 'ጸሎት',
    en: 'Prayer',
    detail: 'አጭር የጸሎት ጊዜ። በፀጥታ ተቀመጥ፤ ከልብህ ተናገር።',
  },
  scripture: {
    am: 'የመጽሐፍ ቅዱስ ንባብ',
    en: 'Scripture reading',
    detail: 'ካለህ የገባ ጽሑፍ አንድ ክፍል አንብብ፤ ያለበትን አንቀጽ በማስታወሻህ ጻፍ።',
  },
  fasting: {
    am: 'የጾም ልማድ',
    en: 'Fasting habit',
    detail: 'በቤተክርስቲያንህ መመሪያና በጤናህ ሁኔታ መሠረት ቀላል የጾም ቀን አስብ።',
  },
  charity: {
    am: 'ምጽዋት',
    en: 'Giving',
    detail: 'አንድ ትንሽ የእርዳታ ተግባር። መጠኑ ከመጠን በላይ መሆን የለበትም።',
  },
  family: {
    am: 'ቤተሰብ',
    en: 'Family',
    detail: 'ለቤተሰብ የሚሰጥ ጊዜ፤ ማዳመጥና መጠየቅ።',
  },
  rest: {
    am: 'እረፍት',
    en: 'Rest',
    detail: 'እረፍትም የመንፈሳዊ ሕይወት አካል ነው። ራስን ማስተናገድን አታስተውል።',
  },
};

const GUARDRAILS_AM = [
  'እቅዱ ማስገደጃ አይደለም፤ በማንኛውም ጊዜ ማሻሻል፣ ማቆም ወይም መሰረዝ ትችላለህ።',
  'የተሳካ/ያልተሳካ ነጥብ፣ ደረጃ ወይም ውድድር የለም።',
  'ቀን ካለፈ ራስን መውቀቅ አያስፈልግም፤ በሚቀጥለው ቀን በቀላሉ ቀጥል።',
  'ጾምና ጸሎትን በሚመለከት የካህንህንና የጤና ባለሙያህን ምክር ተከተል።',
];

const GUARDRAILS_EN = [
  'This plan is an invitation, not an obligation. You can edit, pause or delete it at any time.',
  'There are no pass/fail scores, levels or competitions.',
  'A missed day needs no guilt; simply continue the next day.',
  'For fasting and prayer, follow your priest’s guidance and your health professional’s advice.',
];

export function generateRoutine(request: RoutineRequest): LocalResult<RoutinePlan> {
  const language = request.language ?? 'am';
  const minutes = Math.min(120, Math.max(5, Math.round(request.minutesPerDay || 10)));
  const days = Math.min(7, Math.max(2, Math.round(request.daysPerWeek || 5)));
  const focus = request.focus.length > 0 ? request.focus : (['prayer', 'scripture'] as RoutineFocus[]);

  const blocks: RoutineBlock[] = [];
  for (let day = 1; day <= days; day += 1) {
    let left = minutes;
    const primary = focus[(day - 1) % focus.length];
    const secondary = focus[day % focus.length];
    const tertiaryFits = left >= 15;

    const primaryMinutes = Math.min(15, Math.max(3, Math.round(minutes * 0.4)));
    blocks.push({
      id: `routine_${day}_${primary}`,
      title: `${FOCUS_LABEL[primary].am} · ቀን ${day}`,
      detail: FOCUS_LABEL[primary].detail,
      minutes: Math.min(primaryMinutes, left),
      slot: 'ጠዋት',
      kind: primary,
      day,
    });
    left -= Math.min(primaryMinutes, left);

    if (left >= 3) {
      const primaryScripture = primary === 'scripture' ? 'prayer' : 'scripture';
      const secondMinutes = Math.min(10, left);
      blocks.push({
        id: `routine_${day}_${primaryScripture}`,
        title: `${FOCUS_LABEL[primaryScripture].am} · ቀን ${day}`,
        detail: FOCUS_LABEL[primaryScripture].detail,
        minutes: secondMinutes,
        slot: 'ማታ',
        kind: primaryScripture,
        day,
      });
      left -= secondMinutes;
    }

    if (tertiaryFits && left >= 3) {
      blocks.push({
        id: `routine_${day}_gap`,
        title: language === 'en' ? 'Quiet pause' : 'ፀጥታ ማዕረግ',
        detail:
          language === 'en'
            ? 'Two minutes of silence before continuing the day.'
            : 'ሁለት ደቂቃ ፀጥታ በመውሰድ ቀኑን ቀጥል።',
        minutes: Math.min(2, left),
        slot: 'በቀን ውስጥ',
        kind: 'review',
        day,
      });
      left -= Math.min(2, left);
    }

    if (secondary === 'rest' && left >= 5 && blocks.length < days * 3) {
      blocks.push({
        id: `routine_${day}_rest`,
        title: `${FOCUS_LABEL.rest.am} · ቀን ${day}`,
        detail: FOCUS_LABEL.rest.detail,
        minutes: Math.min(5, left),
        slot: 'በቀን ውስጥ',
        kind: 'rest',
        day,
      });
    }
  }

  const totalMinutes = blocks.reduce((sum, block) => sum + block.minutes, 0);
  const focusNames = focus.map((item) => (language === 'en' ? FOCUS_LABEL[item].en : FOCUS_LABEL[item].am)).join(' · ');

  return {
    data: {
      blocks,
      weeklySummary:
        language === 'en'
          ? `${days} days a week, about ${minutes} minutes a day. Focus: ${focusNames}. Total planned time: ${totalMinutes} minutes.`
          : `በሳምንት ${days} ቀን፣ በቀን ወዲያው ${minutes} ደቂቃ። ትኩረት፦ ${focusNames}። ጠቅላላ የተዘጋጀ ጊዜ ${totalMinutes} ደቂቃ።`,
      guardrails: language === 'en' ? GUARDRAILS_EN : GUARDRAILS_AM,
      totalMinutes,
    },
    citations: [{ id: 'k-discipline', label: 'የመንፈሳዊ ልማድ መመሪያ — የNUZAZE መዝገብ', kind: 'prayer', review: 'pending' }],
    reviewNote:
      language === 'en'
        ? 'Draft rhythm generated on your device. Edit before adding it to the planner.'
        : 'ረቂቅ ልማድ በመሣሪያህ ላይ ተዘጋጅቷል። ወደ እቅድ ከመጨመርህ በፊት አርትዕ።',
  };
}
