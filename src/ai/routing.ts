/**
 * NUZAZE AI — hybrid routing service.
 *
 * Order of operations (never silently goes external):
 *   1. AI enabled?            → otherwise `disabled`
 *   2. feature consent?       → otherwise `consent-required`
 *   3. offline mode / offline / no endpoint / no external consent
 *                             → on-device result (`offline-local` / `local-fallback`)
 *   4. remote call            → safety + citation validation, else fall back locally
 *
 * No API key is ever read or stored in the app: the backend URL must point at
 * the user's (or maintainer's) server, which holds the provider credentials.
 */

import { finalizeAnswer, validateCitations } from './safety';
import { allowedCitationIds } from './knowledge';
import {
  type AIOutcome,
  type AISettings,
  type AIFeature,
  type AILanguage,
  type AIStatus,
  type LocalResult,
  type RemoteAnswer,
  type RemoteRequest,
} from './types';

export type RemoteProvider = (request: RemoteRequest) => Promise<RemoteAnswer>;

const DEFAULT_TIMEOUT_MS = 12_000;

export function configuredEndpoint(settings: AISettings): string {
  const fromSettings = settings.remoteEndpoint?.trim();
  if (fromSettings) return fromSettings.replace(/\/+$/, '');
  try {
    const fromEnv = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_AI_BACKEND_URL;
    return (fromEnv ?? '').trim().replace(/\/+$/, '');
  } catch {
    return '';
  }
}

/** HTTPS is required except for a local development backend. */
export function isSecureEndpoint(endpoint: string): boolean {
  try {
    const url = new URL(endpoint);
    if (url.protocol === 'https:') return true;
    return url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  } catch {
    return false;
  }
}

export function isBrowserOnline(): boolean {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine !== false;
}

/** Default HTTPS transport. Sends only what the caller puts into the request. */
export async function httpRemoteProvider(request: RemoteRequest): Promise<RemoteAnswer> {
  if (typeof fetch !== 'function') throw new Error('fetch unavailable');
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS) : null;
  try {
    const response = await fetch(`${request.endpoint}/v1/ai/answer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'omit',
      signal: controller?.signal,
      body: JSON.stringify({
        feature: request.feature,
        language: request.language,
        text: request.text ?? '',
        payload: request.payload ?? null,
      }),
    });
    if (!response.ok) throw new Error(`backend ${response.status}`);
    const body = (await response.json()) as {
      text?: unknown;
      citations?: unknown;
      notice?: unknown;
      reviewNote?: unknown;
    };
    if (typeof body.text !== 'string' || !body.text.trim()) throw new Error('empty backend answer');
    const citations = Array.isArray(body.citations)
      ? body.citations
          .filter((item): item is { id: string; label?: string } => Boolean(item) && typeof (item as { id?: unknown }).id === 'string')
          .map((item) => ({ id: item.id, label: typeof item.label === 'string' ? item.label : undefined }))
      : [];
    return {
      text: body.text,
      citations,
      notice: typeof body.notice === 'string' ? body.notice : undefined,
      reviewNote: typeof body.reviewNote === 'string' ? body.reviewNote : undefined,
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export interface RunAIOptions<T> {
  feature: AIFeature;
  settings: AISettings;
  language?: AILanguage;
  /** Deterministic on-device answer. Required: AI never runs without a local floor. */
  local: () => LocalResult<T> | Promise<LocalResult<T>>;
  /** Optional remote synthesis. Only used when consent + configuration allow it. */
  remote?: RemoteProvider;
  /** Minimal payload for the remote backend. Never include full records by default. */
  text?: string;
  payload?: unknown;
  /** Test seam: overrides connectivity. */
  online?: boolean;
}

async function safeLocal<T>(options: RunAIOptions<T>): Promise<LocalResult<T> | null> {
  try {
    return await options.local();
  } catch {
    return null;
  }
}

function unavailable<T>(options: RunAIOptions<T>, language: AILanguage): AIOutcome<T> {
  return {
    ok: false,
    feature: options.feature,
    status: 'unavailable',
    provider: 'none',
    citations: [],
    reason: 'error',
    notice:
      language === 'en'
        ? 'The assistant could not produce a verified answer on this device. Please try again or ask a priest.'
        : 'አጋዥው በዚህ መሣሪያ ላይ የተረጋገጠ መልስ ማዘጋጀት አልቻለም። እባክህ እንደገና ሞክር ወይም ካህንን ጠይቅ።',
  };
}

function localOutcome<T>(
  options: RunAIOptions<T>,
  result: LocalResult<T>,
  status: AIStatus,
  notice?: string,
): AIOutcome<T> {
  const allowed = allowedCitationIds();
  const citations = validateCitations(result.citations ?? [], allowed);
  return {
    ok: true,
    feature: options.feature,
    status,
    provider: 'local',
    data: result.data,
    citations,
    notice: notice ?? result.notice,
    reviewNote: result.reviewNote,
  };
}

export async function runAI<T>(options: RunAIOptions<T>): Promise<AIOutcome<T>> {
  const { feature, settings } = options;
  const language = options.language ?? settings.language;

  if (!settings.enabled) {
    return {
      ok: false,
      feature,
      status: 'disabled',
      provider: 'none',
      citations: [],
      reason: 'disabled',
      notice: language === 'en' ? 'NUZAZE AI is turned off.' : 'NUZAZE AI በቅንብር ውስጥ ጠፍቷል።',
    };
  }

  if (!settings.consents[feature]) {
    return {
      ok: false,
      feature,
      status: 'consent-required',
      provider: 'none',
      citations: [],
      reason: 'consent',
      notice:
        language === 'en'
          ? 'This feature needs your consent in the AI Privacy Centre.'
          : 'ይህ አገልግሎት በAI ግላዊነት ማዕከል ውስጥ ፈቃድ ይፈልጋል።',
    };
  }

  const endpoint = configuredEndpoint(settings);
  const online = options.online ?? isBrowserOnline();
  const canGoRemote =
    settings.mode !== 'offline' &&
    settings.externalProcessing &&
    online &&
    Boolean(endpoint) &&
    isSecureEndpoint(endpoint) &&
    Boolean(options.remote);

  if (canGoRemote && options.remote) {
    try {
      const answer = await options.remote({
        feature,
        language,
        text: options.text,
        payload: options.payload,
        endpoint,
      });
      const allowed = allowedCitationIds();
      const citations = validateCitations(
        answer.citations.map((citation) => ({ id: citation.id, label: citation.label })),
        allowed,
      );
      if (answer.citations.length === 0) throw new Error('remote answer had no citations');
      if (citations.length !== answer.citations.length) {
        throw new Error('citation validation failed');
      }
      const finalized = finalizeAnswer(answer.text, language, citations);
      if (!finalized.safe) throw new Error('remote answer failed safety validation');
      return {
        ok: true,
        feature,
        status: 'online',
        provider: 'remote',
        /**
         * Remote content is plain text; the deterministic local result is kept
         * as a fallback rendering path and for structured features.
         */
        data: undefined,
        text: finalized.text,
        citations,
        notice: finalized.notice ?? answer.notice,
        reviewNote: answer.reviewNote,
      };
    } catch {
      const local = await safeLocal(options);
      if (!local) return unavailable(options, language);
      return localOutcome(
        options,
        local,
        'local-fallback',
        language === 'en'
          ? 'The online assistant could not be validated, so this answer was produced on your device.'
          : 'የመስመር ላይ አገልግሎቱ ስላልተረጋገጠ መልሱ በመሣሪያህ ላይ ተዘጋጅቷል።',
      );
    }
  }

  const local = await safeLocal(options);
  if (!local) return unavailable(options, language);
  if (settings.mode === 'offline') {
    return localOutcome(options, local, 'offline-local');
  }
  const notice = !settings.externalProcessing
    ? language === 'en'
      ? 'External AI is off, so this answer stays on your device.'
      : 'የውጭ AI ስላልነቃ መልሱ በመሣሪያህ ላይ ብቻ ተዘጋጅቷል።'
    : !online
      ? language === 'en'
        ? 'You are offline, so this answer was produced on your device.'
        : 'ኢንተርኔት ስለሌለ መልሱ በመሣሪያህ ላይ ተዘጋጅቷል።'
      : !endpoint
        ? language === 'en'
          ? 'No AI backend is configured; the on-device assistant answered.'
          : 'የAI አገልግሎት አድራሻ ስላልተዘጋጀ የመሣሪያ ውስጥ አጋዥ መለሰ።'
        : language === 'en'
          ? 'The online assistant is unavailable right now.'
          : 'የመስመር ላይ አገልግሎቱ አሁን አይገኝም።';
  return localOutcome(options, local, settings.mode === 'online' ? 'local-fallback' : 'offline-local', notice);
}

/** Plain-language capability line for the status indicator. */
export function capabilityLine(outcome: AIOutcome<unknown>): string {
  switch (outcome.status) {
    case 'online':
      return 'የመስመር ላይ · የተረጋገጠ ምንጭ';
    case 'local-fallback':
      return 'በመሣሪያ ላይ · የመስመር ላይ አልተገኘም';
    case 'offline-local':
      return 'በመሣሪያ ላይ · ኢንተርኔት አያስፈልግም';
    case 'consent-required':
      return 'ፈቃድ ያስፈልጋል · ግላዊነት ማዕከል';
    case 'disabled':
      return 'NUZAZE AI ጠፍቷል';
    default:
      return 'አገልግሎቱ አልተገኘም';
  }
}
