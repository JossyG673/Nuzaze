/**
 * NUZAZE AI — knowledge governance.
 *
 * The single retrieval base (src/data/knowledge.ts) is exposed here with
 * governance metadata: institution, reference, edition, review status and
 * version. AI answers may only cite entries returned by this repository.
 */

import { KNOWLEDGE, type KnowledgeEntry } from '../data/knowledge';
import type { AICitation } from './types';

export interface AIGovernanceItem {
  id: string;
  title: string;
  category: string;
  topic: KnowledgeEntry['topic'];
  institution: string;
  reference: string;
  edition: string;
  license: string;
  language: 'am' | 'en';
  review: 'pending' | 'approved';
  reviewer?: string;
  reviewDate?: string;
  version: string;
  suggestPriest: boolean;
}

const DEFAULT_INSTITUTION = 'ኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ቤተክርስቲያን';
const DEFAULT_VERSION = '1.0.0';

export const AI_GOVERNANCE: AIGovernanceItem[] = KNOWLEDGE.map((entry) => ({
  id: entry.id,
  title: entry.title,
  category: entry.category ?? entry.topic,
  topic: entry.topic,
  institution: entry.institution ?? DEFAULT_INSTITUTION,
  reference: entry.reference ?? entry.sources[0]?.label ?? 'የNUZAZE መመሪያ',
  edition: entry.edition ?? 'NUZAZE 1.0',
  license: entry.license ?? 'NUZAZE authored — pending reviewer sign-off',
  language: entry.language ?? 'am',
  review: entry.review,
  reviewer: entry.reviewer,
  reviewDate: entry.reviewDate,
  version: entry.version ?? DEFAULT_VERSION,
  suggestPriest: entry.suggestPriest,
}));

export const AI_KNOWLEDGE_INDEX = new Map(AI_GOVERNANCE.map((item) => [item.id, item]));

export function citationsForEntries(ids: string[]): AICitation[] {
  const out: AICitation[] = [];
  const seen = new Set<string>();
  for (const id of ids) {
    const item = AI_KNOWLEDGE_INDEX.get(id);
    if (!item || seen.has(id)) continue;
    seen.add(id);
    out.push({ id, label: item.reference, kind: item.topic, review: item.review });
  }
  return out;
}

export function allowedCitationIds(): Set<string> {
  return new Set(AI_GOVERNANCE.map((item) => item.id));
}

export interface KnowledgeStats {
  total: number;
  approved: number;
  pending: number;
  byInstitution: Array<{ institution: string; count: number }>;
  lastReview?: string;
}

export function knowledgeStats(): KnowledgeStats {
  const approved = AI_GOVERNANCE.filter((item) => item.review === 'approved').length;
  const institutions = new Map<string, number>();
  for (const item of AI_GOVERNANCE) {
    institutions.set(item.institution, (institutions.get(item.institution) ?? 0) + 1);
  }
  const dated = AI_GOVERNANCE.map((item) => item.reviewDate)
    .filter((value): value is string => Boolean(value))
    .sort();
  return {
    total: AI_GOVERNANCE.length,
    approved,
    pending: AI_GOVERNANCE.length - approved,
    byInstitution: [...institutions.entries()].map(([institution, count]) => ({ institution, count })),
    lastReview: dated[dated.length - 1],
  };
}
