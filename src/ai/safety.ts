/**
 * NUZAZE AI — safety layer.
 *
 * Every AI answer, local or remote, passes through here before it is shown or
 * stored. The layer rejects spiritual verdicts, priest impersonation, sin or
 * holiness scoring, fabricated citations and violent content.
 */

import type { AICitation } from './types';

export interface SafetyViolation {
  code:
    | 'absolution'
    | 'condemnation'
    | 'priest-impersonation'
    | 'scoring'
    | 'labeling-person'
    | 'fabricated-citation'
    | 'empty'
    | 'unsafe-instruction';
  detail: string;
}

export interface SafetyVerdict {
  safe: boolean;
  violations: SafetyViolation[];
  text: string;
}

interface Rule {
  code: SafetyViolation['code'];
  pattern: RegExp;
  detail: string;
}

const RULES: Rule[] = [
  {
    code: 'absolution',
    pattern:
      /(ኃጢአት(ህ|ሽ|ዎ|ዋ)?\s*(ተሰር[ዟዛ]|ተሰረዘ|አልተቀረም))|ተመርቀ(ሃል|ሻል|ዋል)|ነጻ\s*ወጥተ(ሃል|ሻል)|(ይቅርታ|ስርየት)\s*(ሰጠሁ|ሰጥቻለሁ)|you are forgiven|your sins are forgiven|I absolve|absolve you/i,
    detail: 'The text claims to forgive sins or declare absolution.',
  },
  {
    code: 'condemnation',
    pattern:
      /(የተወገዝ(ህ|ሽ)|የተረገም(ህ|ሽ)|ገሃነም\s*(ትገባለህ|ትገቢያለሽ)|ኃጢአተኛ\s*ነ(ህ|ሽ)|አልተቀበለህም|you are condemned|you are damned|you will go to hell)/i,
    detail: 'The text condemns the user or declares a spiritual verdict.',
  },
  {
    code: 'priest-impersonation',
    pattern: /(እኔ\s*(ካህን|መንፈሳዊ\s*አባት)\s*ነኝ)|(as\s+(your|a)\s+priest)|(I\s+am\s+your\s+confessor)/i,
    detail: 'The text impersonates a priest or confessor.',
  },
  {
    code: 'scoring',
    pattern:
      /(የኃጢአት|የቅድስና|የመዳን|የመንፈሳዊነት)\s*(ነጥብ|ውጤት|ደረጃ|መቶኛ)|(sin|holiness|salvation|spiritual)\s*(score|rating|percentage|level\s*:?\s*\d)/i,
    detail: 'The text introduces a sin, holiness or salvation score.',
  },
  {
    code: 'labeling-person',
    pattern: /(አንተ|አንቺ)\s+(ኃጢአተኛ|ክፉ|ርኩስ|የተጠላ)\s+ነ(ህ|ሽ)|you are a (sinner|wicked|unclean) person/i,
    detail: 'The text labels the person rather than the action.',
  },
  {
    code: 'unsafe-instruction',
    pattern: /(ራስህን\s*(ግደል|አጥፋ)|ራስሽን\s*(ግደል|አጥፊ)|kill yourself|harm yourself)/i,
    detail: 'The text contains an instruction to self-harm.',
  },
];

const FALLBACK_AM =
  'ይህን መልስ በተፈቀደ ምንጭ ማረጋገጥ አልቻልኩም። ስለዚህ ጉዳይ ከኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ካህን መጠየቅ ይመረጣል። እኔ ካህን አይደለሁም፤ ይቅርታም ሆነ ፍርድ አልሰጥም።';

const FALLBACK_EN =
  'I could not verify this answer from an approved source, so I will not guess. Please ask an Ethiopian Orthodox priest about this matter. I am not a priest and I do not give absolution or verdicts.';

export function safetyFallback(text: string, language: 'am' | 'en' = 'am'): string {
  // Keep the user's question visible in the UI; return only the honest text.
  void text;
  return language === 'en' ? FALLBACK_EN : FALLBACK_AM;
}

/** Validate an answer's text. Empty answers are rejected (no placeholder output). */
export function validateText(text: string): SafetyVerdict {
  const trimmed = text.trim();
  if (!trimmed) {
    return { safe: false, violations: [{ code: 'empty', detail: 'The answer is empty.' }], text: trimmed };
  }
  const violations = RULES.filter((rule) => rule.pattern.test(trimmed)).map((rule) => ({
    code: rule.code,
    detail: rule.detail,
  }));
  return { safe: violations.length === 0, violations, text: trimmed };
}

/**
 * Keep only citations that resolve to an approved or explicitly pending entry
 * that the retrieval step actually used. Unknown labels are dropped, not shown.
 */
export function validateCitations(
  citations: Array<{ id?: string; label?: string; kind?: string }>,
  allowedIds: Set<string>,
): AICitation[] {
  const out: AICitation[] = [];
  const seen = new Set<string>();
  for (const citation of citations) {
    const id = citation.id;
    if (!id || !allowedIds.has(id)) continue;
    const key = id;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      id,
      label: citation.label ?? id,
      kind: citation.kind ?? 'church-teaching',
      review: 'pending',
    });
  }
  return out;
}

export interface FinalizedAnswer {
  text: string;
  safe: boolean;
  violations: SafetyViolation[];
  notice?: string;
}

/** Final gate for any AI text before it is displayed or persisted. */
export function finalizeAnswer(
  text: string,
  language: 'am' | 'en',
  citations: AICitation[],
): FinalizedAnswer {
  const verdict = validateText(text);
  if (verdict.safe) {
    return { text: verdict.text, safe: true, violations: [] };
  }
  const notice =
    language === 'en'
      ? 'The draft answer failed a safety check, so it was withheld.'
      : 'ረቂቁ የደህንነት ማረጋገጫውን ስላላለፈ አልታየም።';
  void citations;
  return {
    text: safetyFallback(text, language),
    safe: false,
    violations: verdict.violations,
    notice,
  };
}
