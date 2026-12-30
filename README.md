# ኑዛዜ · NUZAZE

**የንስሐና የመንፈሳዊ ሕይወት ዝግጅት** — an Amharic-first, offline-first web app for private spiritual self-examination and confession preparation in the Ethiopian Orthodox Tewahedo tradition.

> ኑዛዜ የንስሐ ሥርዓትን አይተካም። የመጨረሻ ፍርድና የካህን መመሪያ በቤተክርስቲያን ውስጥ ይሰጣል።

---

## 1. Status — what is real and what is not

This repository contains a **working application**, not a mockup. Every button below performs a real local action. The honest limitations are listed in §7.

| Area | Status |
| --- | --- |
| Examination engine (402 primary questions, 436 conditional follow-ups, 14 categories, 6 modes) | ✅ working, tested |
| Adaptive deepening + follow-ups + skip/resume + autosave | ✅ working |
| Four-stage, non-scoring analysis | ✅ working, tested for invariants |
| Confession report builder, editor, history | ✅ working |
| Priest notes, before/after confession checklists, reconciliation planner | ✅ working |
| Encrypted journal, goals, activities, weekly plans, reminders, calendar | ✅ working |
| Amharic PDF export with embedded Ethiopic font + page numbers | ✅ working, tested |
| Bible metadata, search, bookmarks, notes, reading plans | ✅ working |
| Bible **text** | ⚠️ not shipped — requires licensed/published text (importer provided) |
| Prayer collection with approval labels | ✅ working (framework prayers marked pending review) |
| Local retrieval assistant with citations + safety escalation | ✅ working, tested |
| **NUZAZE AI** — 7 optional modules (chat, journal, adaptive exam, Bible study, confession draft, voice, routine) | ✅ working on device; 28 AI tests |
| AI Privacy Centre, per-feature consent, deletion, knowledge governance UI | ✅ working |
| Optional online AI provider | ⛔ not configured — interface + routing shipped, no endpoint/provider key |
| 5 themes, PIN + WebCrypto encryption, encrypted backup/restore | ✅ working |
| PWA install + offline shell | ✅ working (production build) |
| Android APK | ✅ CI-built, installable review APK (release assets) |
| Native Android home-screen widgets | ⛔ widget renderer not shipped — spec + guarded JS bridge included |
| Flutter/Dart app | ⛔ not applicable; Flutter SDK unavailable — Capacitor Android APK is provided instead |

**Content review:** All authored question text, reflections, glossary entries and teachings are marked **“የካህን ማረጋገጫ ይጠብቃል”** / pending EOTC clergy review. See [`docs/content-review.md`](docs/content-review.md).

---

## 2. Install the Android app (review build)

A debug-signed APK is built automatically by GitHub Actions and attached to a release:

**→ [Download nuzaze-review.apk](https://github.com/JossyG673/Nuzaze/releases/download/android-latest/nuzaze-review.apk)** · [release page](https://github.com/JossyG673/Nuzaze/releases/tag/android-latest)

1. Open the release link on the phone (Chrome or any browser).
2. Download `nuzaze-*.apk`.
3. When Android asks, allow **Install unknown apps** for that browser/file manager.
4. Install and open **ኑዛዜ**. Choose a PIN or the device-key mode on first launch.

Build facts (commit, minSdk, SHA-256) are recorded in [`docs/apk-build.md`](docs/apk-build.md) after every CI build.

### What changes inside the Android shell

| Area | Behaviour |
| --- | --- |
| Storage | Same encrypted vault, inside the app-private WebView storage. OS backups are disabled so it never leaves the device. |
| PDF / TXT / backup export | Opens Android's share/save sheet (the WebView cannot download blobs directly). |
| Locking | The vault locks whenever the app is backgrounded. |
| Biometrics | Offered only in device-key mode and only if the WebView supports platform authenticators; the PIN path always works. |
| Reminders | WebView notification support varies by Android version; the `.ics` calendar export is the reliable alarm path. |
| Network | The app makes no outbound requests. The `INTERNET` permission is required by the WebView container itself, not used for data transfer. |
| Updates | CI debug builds may use a different debug key per run, so installing a newer APK can require uninstalling the old one (which erases the vault — export an encrypted backup first). Configure your own signing key for stable upgrades. |

### Build it yourself

```bash
npm ci --legacy-peer-deps
npm run android:sync          # build web + copy into android/
npm run android:icons         # regenerate launcher icons/splash (optional)
cd android && ./gradlew assembleDebug
# android/app/build/outputs/apk/debug/app-debug.apk
```

Requires JDK 21 and Android SDK 36. The GitHub Actions workflow does exactly this on every push.

---

## 3. Run it

```bash
npm install --legacy-peer-deps   # sharp + React 19 peer graph needs the flag
npm run dev                      # http://localhost:5173 (binds 0.0.0.0)
npm run build                    # typecheck + production bundle in dist/
npm run preview                  # http://localhost:4173
npm test                         # 34 tests
npm run typecheck
```

> On this machine the install must use `--legacy-peer-deps`; plain `npm install` fails inside npm's arborist.

First launch flow: welcome → name/theme → security (4-digit PIN **or** device-key mode, explicitly labelled weaker) → home. There is no account, no server call and no analytics.

---

## 4. The 18-part requirement map

### Part 1 — Brand
Burgundy `#5A1A2B`, antique gold `#A9822C`, warm ivory/parchment, forest green `#23463A`; Ethiopian Orthodox geometric motifs in `src/components/Icon.tsx` (`LogoMark`, cross, tent, chalice, scroll); embedded Noto Sans Ethiopic; custom SVG logo in `public/icon.svg` plus generated PNG icons (`npm run icons`).

### Part 2 — Home dashboard
Greeting, Ethiopian + Gregorian dates, church season/feast/fast, daily reflection, four shortcuts, today’s activities, goals, Bible plan, reminders, recent sessions, optional growth summary. Widgets can be toggled and reordered (`settings.widgets`, stored encrypted). The bottom navigation is exactly the five required tabs:
`መነሻ · ሕሊናዬን መመርመር · መንፈሳዊ ቤተ-መጻሕፍት · የሕይወት እቅድ · መዝገቦቼ`

### Part 3 — Examination engine
- `src/data/questions.ts` — 266 primary general/adaptive questions (19 per category), each with optional `followUps`, `reflection`, `action`, `priest`, `sensitive` flags.
- `src/data/modeQuestions.ts` — 40 Ten Commandments, 24 Beatitudes, 24 sins-of-omission, 48 life-timeline questions (136).
- **402 primary questions total**; 436 conditional follow-up definitions. Follow-ups are shown only for relevant answers (never for “አይ” or “መልስ መስጠት አልፈልግም”).
- One-question-at-a-time flow, five standard options, intent/frequency/context/consequence probes, free-text notes, skip/back/jump navigator, autosave to encrypted IndexedDB, resume from `#/exam`.
- Six modes: General, Adaptive (3 seeds per category + dynamic deepening), Ten Commandments, Beatitudes, Sins of Omission, Life Timeline (8 life periods).
- Forgotten Matters assistant with 12 gentle prompts is the final step before completion.

### Part 4 — Responsible analysis
`src/engine/analysis.ts` classifies each answered item as **reflection / attention / concern / open**:
- “አይ” is never surfaced.
- Declined or skipped answers become *open questions* for a priest, never concerns.
- A “yes” with mitigating intent (unintentional, pressure, coercion) becomes a reflection.
- Sins of omission, habit patterns and priest-flagged questions can become concerns.
- No numeric score, no rank, no “holiness” percentage anywhere. `ANALYSIS_DISCLAIMER` is rendered on every analysis and report.
- Each item carries a neutral possible-concern label, explanation, reflection prompt, concrete corrective action and a priest-guidance flag.

### Part 5 — Spiritual library
Bible metadata for the 66-book canon (Ethiopian Orthodox broader canon is noted as needing review), chapter navigation, verse bookmarks, private notes, reading plans, imported-text reader and search. Prayers are split into *universal liturgical formula (pending approval)* and *authored framework*; teachings and glossary entries show approval status. No fabricated quotations or saint attributions are used.

### Part 6 — Dual calendar
`src/lib/ethiopianCalendar.ts` implements JDN conversion, Amharic numerals and Ethiopian clock; `src/lib/calendarData.ts` computes fixed feasts/fasts and movable feasts from the Julian Easter algorithm. Verified anchors are covered by tests (1 Meskerem 1 A.M. = JDN 1724221; ገና 2018 = 2026-01-07; ጥምቀት = 2026-01-19; ትንሣኤ 2019 = 2027-05-02; ጳጉሜ 6 2019 = 2027-09-11). Reminders and personal calendar events are supported; the source string and the “needs Church calendar comparison” note are shown in-app.

### Part 7 — Planner & goals
Daily activities with types/time/completion, weekly view, weekly focus + notes, growth goals with progress, habits/virtues, reminders with daily/weekly recurrence, tight `.ics` export and browser-notification support while the app is open.

### Part 8 — Journal
Encrypted private entries with date, mood, gratitude, prompts, search, editing, plain-text export and deletion. Attachments are intentionally not implemented (see limitations).

### Part 9 — Confession preparation
Report generation from any completed session, editable sections, include-context/include-notes toggles, PDF + TXT export, report history, priest notes CRUD, before-confession checklist, after-confession entries, reconciliation planner with safety notice and status cycling.

### Part 10 — Assistant & NUZAZE AI
The original retrieval assistant (`src/engine/assistant.ts`) still answers from the curated index with citations, admits unknown questions, refuses absolution and escalates self-harm language. It now sits inside **NUZAZE AI** (`/ai`), which adds seven optional modules: companion chat, journal analyzer, optional exam reflection, Bible study, editable confession draft, device voice, and a routine generator. Every module has its own consent flag in `/ai/privacy`; the non-AI app works with all of them off. The hybrid router only calls a backend when external processing is explicitly enabled *and* an endpoint is configured; otherwise it answers on device and says so. A safety layer rejects absolution, condemnation, priest impersonation, sin/holiness scores and invented citations on both local and remote paths. Knowledge governance (`/ai/knowledge`) exposes 32 entries with institution/reference/edition/version and reviewer sign-off (all currently pending). See [`docs/nuzaze-ai.md`](docs/nuzaze-ai.md).

### Part 11 — Offline
All question banks, calendar logic, library content and the assistant run locally. The service worker caches the app shell; IndexedDB holds encrypted records. Core flows work with the network off.

### Part 12 — Themes
Five themes: `parchment`, `golden-cross`, `burgundy` (dark), `olive`, `ivory` — selectable in Settings and persisted.

### Part 13 — Android widgets
A complete specification for three widgets (no sensitive content) is in [`docs/android-widgets.md`](docs/android-widgets.md). `src/lib/widgetBridge.ts` already publishes the small non-sensitive projection when a native shell exposes `window.NuzazeWidgetBridge`; rendering the widgets still requires a native Android shell, which a browser PWA cannot provide.

### Part 14 — PDF
`src/lib/pdf.ts` embeds `NotoSansEthiopic-Regular` + `SemiBold` via fontkit, renders Amharic with proper shaping, wraps paragraphs/bullets, adds gold rules, “ገጽ n / total” footers, a confidential notice and metadata. Covered by `tests/pdf.test.ts`.

### Part 15 — Security & privacy
- PIN mode: PBKDF2-SHA256 (210,000 iterations) + AES-GCM-256, one key per vault; every record is encrypted individually.
- Device-key mode is explicitly labelled weaker.
- Encrypted backup envelope (`app: 'nuzaze'`, format 1) with a passphrase; restore supports merge or replace.
- No plaintext sensitive logs, no ad targeting, no cloud transfer, no analytics.
- Lock screen supports PIN and platform-authenticator (biometric) gating; auto-lock is configurable.

### Part 16 — Accessibility & UX
Large tap targets, `aria-label`s on icon-only buttons, `role="switch"` toggles, keyboard-dismissible modals, reduced-motion support, scalable font size, Amharic-first labels with English where useful.

### Part 17 — Data model
See the entity list in [`docs/data-model.md`](docs/data-model.md).

### Part 18 — QA
See [`docs/qa-checklist.md`](docs/qa-checklist.md) for the full checklist and the evidence for each verified item.

---

## 5. Architecture

```
src/
  data/         questions, mode questions, categories, library, knowledge (static, versioned)
  engine/       session, analysis, guidance, report, assistant (pure functions)
  lib/          crypto, db, vault, biometrics, pdf, datetime, ethiopianCalendar, calendarData, reminders
  state/        zustand store (settings, widgets, theme, vault session, toasts)
  hooks/        useRecords, useSchedule (encrypted CRUD + bumpData)
  components/   Icon, ui primitives, Layout
  screens/      Onboarding, Lock, Home, ExamModes, ExamRunner, ExamResult, Library, Planner,
                Records, Journal, Assistant, Settings
tests/          calendar (15), engine (15), PDF (1), full-app smoke (1)
```

- React 19 + TypeScript + Vite, `HashRouter` (static-host and preview friendly).
- Code-split PDF pipeline: initial JS ≈161 kB gzip; pdf-lib/fontkit load only when exporting.
- Local-first: WebCrypto → IndexedDB (`records` encrypted, `meta` non-sensitive).
- Memory fallback keeps preview iframes usable; the UI says so rather than pretending data is persisted.
- No backend, no runtime CDN, no third-party scripts.

---

## 6. Content policy

- **No fabricated quotations or sayings.** Scripture references are metadata/reference only; no verse text is invented.
- Authored reflections/teachings are original and labelled as pending clergy review.
- The assistant only answers from curated entries and cites them.
- The analysis never labels a person, only a possible area to reflect on.

## 7. Tests

```bash
npm test
# 62 passing: calendar 15 · engine/analysis 15 · PDF 1 · vault 2 · AI 28 · full app smoke 1
```

The smoke test boots the real app in jsdom, completes onboarding in device-key mode, renders all routes, starts a Ten Commandments examination and records an answer. The PDF test embeds the real Ethiopic TTFs and asserts a multi-page, metadata-bearing PDF.

9. **NUZAZE AI knowledge is small and unreviewed.** 32 entries, all `review: 'pending'`; there is no EOTC sign-off, no licensed Bible text, no English reviewed corpus, and no vector search. Voice depends on the device's speech engines. Details: [`docs/nuzaze-ai.md`](docs/nuzaze-ai.md).

## 8. Known limitations (explicit)

1. **Licensed Bible text is absent.** Use the importer with text you are permitted to use; the reader parses JSON (`{books:[{name,chapters:[{number,verses:[]}]}]}`) or `chapter:verse`-prefixed plain text.
2. **Prayer and teaching content awaiting EOTC clergy review** — labels are visible in the UI.
3. **Online AI is not wired.** The routing interface, privacy consent and backend contract exist, but no provider key, deployed backend or model evaluation was supplied. Every answer therefore comes from the deterministic on-device floor. The app never embeds an API key.
4. **Native Android widgets are specified, not shipped.** A PWA cannot register App Widgets without a native wrapper.
5. **Closing the app stops browser notifications.** The `.ics` export is the reliable alarm path; the UI says this.
6. **Journal attachments are not supported** (text only) to keep the encrypted store simple and fast.
7. **Ethiopian Orthodox broader canon** (e.g. Jubilees, Enoch) is noted but not modelled book-by-book; the metadata list follows the 66-book canon and flags review.
8. **No Flutter build.** Flutter SDK was unavailable. The app ships as a PWA **and** as a Capacitor Android APK; it is not a native Flutter app.

## 9. License / attribution

Fonts: Noto Sans Ethiopic (SIL Open Font License 1.1), embedded locally.
Calendar conversion follows the standard Ethiopian calendar ↔ Julian Day Number algorithms and the Julian Easter computus; the app displays a review note because pastoral calendars should be confirmed against the Church’s annual schedule.
