# NUZAZE AI — implementation notes, limits and release checklist

`ኑዛዜ AI – የመንፈሳዊ ግንዛቤ ረዳት`

This document describes what was actually built, what is deliberately not
faked, and what must happen before a release can call itself "AI complete".

## 1. Architecture

```
src/ai/
  types.ts          feature ids, settings, status/capability types
  useAI.ts          per-feature consent + mode + language state
  routing.ts        hybrid router: consent → offline/local → remote → validate
  safety.ts         rejects absolution, verdicts, priest impersonation, scoring,
                    invented citations, self-harm instructions
  knowledge.ts      governance view over src/data/knowledge.ts (32 entries)
  voice.ts          capability detection, speech recognition + TTS helpers
  engines/
    companion.ts       retrieval-only companion (Module 1)
    journal.ts         selected-entry theme reflection (Module 2)
    adaptiveExam.ts    optional exam reflection prompts (Module 3)
    bible.ts           metadata + user-imported text study (Module 4)
    reportDraft.ts     editable seven-part confession draft (Module 5)
    routine.ts         small weekly rhythm generator (Module 7)
src/screens/ai/     AI dashboard, privacy centre, governance, modules 2/4/5/6/7
src/components/     ExamAIPanel + shared AI status/citation components
```

The existing examination engine, question bank, planner, journal, library and
encrypted vault are unchanged. AI writes only to its own collections
(`aiChats`, `aiAnalyses`, `aiReports`, `aiReviews`) plus the existing
`assistantMessages` history; Module 7 adds ordinary planner activities.

### Routing order (never silently external)

1. AI enabled? otherwise `disabled`.
2. Per-feature consent? otherwise `consent-required`.
3. `offline` mode, no network, no endpoint, or no explicit external consent →
   deterministic on-device answer (`offline-local` / `local-fallback`).
4. Otherwise call the configured backend, then require:
   * every citation id to exist in the app's knowledge index,
   * the text to pass the safety layer.
   A failure at either step falls back to the on-device answer and says so.

The app never stores or reads a provider API key. `remoteEndpoint` /
`VITE_AI_BACKEND_URL` only names a backend that would hold credentials.

## 2. Module status

| # | Module | Delivered today | Depends on |
|---|--------|-----------------|------------|
| 1 | Spiritual companion | Retrieval-grounded answers, sources, next step, uncertainty, history + delete, safety layer | Reviewed knowledge entries for wider coverage |
| 2 | Journal analyzer | Explicit selection, theme reflection, gentle questions, crisis note, save/delete; always on device | — |
| 3 | Adaptive confession | Optional prompts beside the rule engine, no repetition, YES ≠ sin, trauma-safe wording | — |
| 4 | Bible study | Book/chapter metadata, section context, glossary, questions, related plans, user-imported text only | Licensed Amharic text (user imports) and EOTC review of context notes |
| 5 | Confession draft | Editable 7 sections, explicit approval, encrypted save, PDF, short summary | — |
| 6 | Voice | Device ASR + TTS, editable transcript before send, play/pause/replay, text fallback, no audio stored | Device/browser speech engines; Amharic TTS voice |
| 7 | Routine generator | Time-budgeted weekly plan, edit/pause/delete, optional planner save + reminder, no streaks | — |

### What is *not* enabled

* No generative model is bundled. Module 1/2/3/4/5/7 are deterministic.
* No online provider is configured in the shipped build. The HTTP client is an
  interface; with no endpoint the status indicator says "on-device".
* English AI prose is limited to curated templates; there is no reviewed English
  knowledge base yet, and the UI says so.
* No licensed Bible text, prayer text or EOTC document is bundled.
* No vector index or embedding model; retrieval is lexical over 32 entries.
* There is no reviewer sign-off yet: every entry is `review: 'pending'`, and the
  app displays that on every citation.

## 3. Backend contract (only if a provider is configured)

`POST {endpoint}/v1/ai/answer`

```json
{
  "feature": "chat",
  "language": "am",
  "text": "user question (only when the feature sends text)",
  "payload": { "task": "companion" }
}
```

Response:

```json
{
  "text": "answer that passes the safety layer",
  "citations": [{ "id": "k-thought-vs-sin", "label": "optional display label" }],
  "notice": "optional",
  "reviewNote": "optional"
}
```

Rules the backend must follow:

* return only citation ids that exist in `src/data/knowledge.ts`;
* never return absolution, condemnation, priest impersonation, sin/holiness
  scores or invented scripture;
* do not log user content, do not train on it, and do not retain it beyond the
  request;
* hold provider credentials server-side only.

If the backend violates these rules, the app rejects the answer and returns the
on-device result instead.

## 4. Knowledge governance

`/ai/knowledge` lists all 32 entries with institution, reference, edition,
licence, version and review status. A reviewer can record a decision locally
(name + date required), which is stored encrypted in `aiReviews` and can be
exported as JSON. Local decisions do **not** change the shipped app: the
maintainer must import them into `src/data/knowledge.ts` and rebuild. The
export file says this explicitly.

## 5. Privacy model

* Seven independent consent flags; all default off. The non-AI app works
  without any of them.
* AI settings live inside the encrypted vault settings record.
* External processing is a separate, explicit flag; there is no silent upgrade.
* AI outputs can be deleted individually or all at once from the Privacy Centre.
* No analytics, telemetry, ads or remote logging.
* Voice: recognition stops on unmount, no audio is recorded or persisted, and
  only the edited transcript is stored. Android declares `RECORD_AUDIO` with the
  microphone feature optional; if the WebView exposes no speech engine the
  screen falls back to text.

## 6. Testing

`npx vitest run` → **61 tests** (was 34 before AI).

AI-specific (`tests/ai.test.ts`, 27 tests):

* safety: absolution, condemnation, priest impersonation, scoring, unsafe
  instruction, empty answer, fallback text, citation allow-list;
* governance: 32 entries, attribution fields, citation mapping;
* routing: disabled, consent required, offline, no external consent, invalid
  remote citation, unsafe remote text, accepted safe remote answer;
* companion: grounded answer, valid citations, honest "unknown";
* journal: selected-only, no numeric scores, crisis support;
* adaptive exam: decline without pressure, YES ≠ sin, victim-safety wording;
* Bible: no invented passage, user text quoted and labelled;
* draft: selected-only, notes excluded unless requested, 7 sections;
* routine: no competition/guilt scoring.

`tsc --noEmit` is clean; production build succeeds.

## 7. Honest limitations

1. **No EOTC reviewer has signed any entry.** All theological text is authored
   by the project and labelled pending.
2. **Coverage is small.** 32 entries cannot answer every question; the companion
   says it cannot confirm rather than inventing.
3. **Bible study is metadata-level** unless the user imports licensed text.
   Chapter-specific EOTC commentary is not bundled.
4. **Voice depends on the device.** Android WebView may lack Amharic ASR or TTS;
   the screen detects this and offers text. Recognition may use the network on
   some devices.
5. **Remote AI is unconfigured.** No provider key, no backend deployment, no
   model evaluation were supplied.
6. **No English reviewed content.** English mode is templates plus a note.
7. **No vector search / embeddings.** Retrieval is keyword scoring over the
   curated index.
8. **Reviewer decisions are local** until manually imported into the source.

## 8. Release checklist

- [x] `npx tsc --noEmit`
- [x] `npx vitest run` (61/61)
- [x] `npm run build`
- [x] AI privacy defaults off; non-AI flows untouched
- [x] No API key in app bundle or settings
- [x] No audio recording path; recognition stops on unmount
- [x] Safety layer on every answer path (local + remote)
- [x] Citation validation against the knowledge index
- [x] Draft requires explicit approval before save/PDF
- [x] No automatic sending to priests or third parties
- [ ] EOTC reviewer sign-off for knowledge entries
- [ ] Licensed Amharic Bible text (if full study is required)
- [ ] Deployed, audited backend + provider contract (if online AI is required)
- [ ] Device matrix test for Amharic ASR/TTS
- [ ] Reviewed English content (if English AI is required)

Ship the APK while the unchecked items are missing **only** with the in-app
labels intact; do not describe the product as having verified EOTC AI content.
