# NUZAZE — QA checklist (Part 18)

Legend: ✅ verified in this repo · ⚠️ verified manually, environment-dependent · ⛔ not shipped (documented limitation)

Automated evidence: `npm test` → **34 passing** (calendar 15, engine/analysis 15, PDF 1, vault 2, full-app smoke 1); `npx tsc --noEmit` clean; `npm run build` succeeds.

## A. Boot & security
- ✅ First launch shows welcome → name/theme → security steps (smoke test).
- ✅ Onboarding can create a PIN vault or a device-key vault; device-key mode is labelled weaker.
- ✅ Returning launch shows the lock screen; 4-digit PIN auto-submits; wrong PIN stays locked.
- ✅ Auto-lock after the configured idle period (interval checks; settings persisted).
- ⚠️ Biometric unlock is available in device-key mode only (a PIN-derived key cannot be re-derived from an authenticator); the button is hidden when unavailable or when a PIN is set. Tested at the gate level, not on physical hardware.
- ✅ All records encrypted with AES-GCM-256; PIN mode derives the key with PBKDF2-SHA256 (210k). Vault test proves ciphertext at rest, wrong-PIN rejection, re-encryption on PIN change and backup round-trip.
- ✅ No plaintext sensitive logs (`grep` shows only non-sensitive errors/analytics-free code).
- ✅ Wipe flow requires typing “አጥፋ”, clears records + vault metadata and restarts onboarding.

## B. Examination engine
- ✅ 402 primary questions across 14 categories, all ids unique.
- ✅ 6 modes present: general, adaptive, commandments, beatitudes, omission, timeline.
- ✅ Adaptive mode starts with 3 seeds/category and appends questions after affirmative answers.
- ✅ One question at a time; 5 answer options; follow-ups render conditionally; free-text follow-ups persist.
- ✅ Skip → `skipped`, revisitable; back navigation; jump navigator.
- ✅ Autosave after every answer (`putRecord`), resume card on `#/exam`.
- ✅ Forgotten Matters phase accepts prompts, saves, then completes.
- ✅ Completion leads to the result route; session status becomes `completed`.
- ✅ Ten Commandments sessions show commandment text/reference and 40 questions (smoke test starts one and answers a question).

## C. Responsible analysis
- ✅ “አይ” answers never appear in the analysis (test: zero items for all-no session).
- ✅ Declined answers become `open` items only.
- ✅ Mitigating intent turns “yes” into `reflection`.
- ✅ “sometimes” → `attention`; deliberate/priest-flagged “yes” → `concern`.
- ✅ No score/rank field; a test serialises the result and forbids score-like strings.
- ✅ Disclaimer rendered in the result screen and in reports.
- ✅ Every item has explanation, reflection, action, priest flag, optional context lines.
- ✅ Results can be filtered by level; priest-flagged items show a visible badge.

## D. Reports & preparation records
- ✅ Report creation from a completed session; editor with include-context/include-notes toggles.
- ✅ PDF + TXT export buttons; encrypted record persists.
- ✅ Report history list; delete with confirmation.
- ✅ Priest notes create/ask-status/delete.
- ✅ Before-confession checklist merges defaults with done-state.
- ✅ After-confession entries CRUD.
- ✅ Reconciliation planner shows safety notice and cycles status.
- ⚠️ PDF visual inspection on device (embedded font verified by automated test; manual print check recommended).

## E. Library
- ✅ 66-book metadata with chapter counts; search filters books.
- ✅ Import `.json`/`.txt`; imported chapters render in the reader; search shows matching lines.
- ✅ No imported text → explicit “licensed text not included” notice (no fabricated verses).
- ✅ Bookmarks and private notes CRUD.
- ✅ Reading plans create real goals (progress tracked).
- ✅ Prayers/teachings/glossary show approval labels; detail sheets work.
- ✅ Assistant citations include source labels.

## F. Calendar
- ✅ 15 conversion tests including leap-year Pagume, New Year anchors, Christmas, Epiphany, Fasika 2019.
- ✅ Ethiopian month grid renders correct weekday offset and 30/5/6-day months.
- ✅ Liturgical events appear per day; upcoming events list excludes in-progress fasts.
- ✅ Personal events CRUD; conversion to an ISO date for storage.
- ✅ Calendar source and clergy-comparison note visible.
- ⚠️ Pastoral verification of the annual liturgical schedule (content review, not code).

## G. Planner & reminders
- ✅ Activities CRUD + completion toggle + today’s progress.
- ✅ Weekly view, focus and notes persistence.
- ✅ Goals CRUD, increment/decrement, pause.
- ✅ Reminders daily/weekly, enable/disable, delete.
- ✅ `.ics` export generated with RRULE + VALARM.
- ⚠️ Notifications only fire while the app is open; `.ics` is the reliable path (stated in UI).

## H. Journal
- ✅ Create/edit/delete entries with date, mood, gratitude and prompts.
- ✅ Search and plain-text export.
- ✅ Empty states and encryption notice.
- ⛔ Attachments (explicitly out of scope).

## I. Assistant
- ✅ Answers from curated KB with citations.
- ✅ Self-harm language → safety response pointing to a human (test).
- ✅ Unknown question → admits it and suggests a priest (test).
- ✅ Never claims absolution or priest identity (test).
- ✅ Conversation persisted encrypted, can be cleared.
- ✅ Record access is opt-in and category-only; default off.
- ⛔ Cloud AI not configured (no provider/endpoint, no consent flow shipped).

## I-2. NUZAZE AI (optional)
- ✅ Seven modules reachable from `/ai`; every module has an independent consent flag, all default off.
- ✅ Non-AI flows (exam, journal, library, planner, records) work with AI consent off.
- ✅ Safety layer rejects absolution, condemnation, priest impersonation, sin/holiness scores and self-harm instructions (tests).
- ✅ Citation allow-list drops unknown ids; remote answers with unknown ids fall back locally (tests).
- ✅ No API key in the app; endpoint is optional and empty by default.
- ✅ Journal analyzer reads only explicitly selected entries; no auto-scan.
- ✅ Adaptive exam prompts are optional, never mutate answers or the question bank, and treat YES ≠ sin (tests).
- ✅ Bible study shows book/chapter/edition/attribution and never invents a passage (tests).
- ✅ Confession draft requires explicit approval before save/PDF; no automatic sending.
- ✅ Voice uses device ASR/TTS, shows an editable transcript before send, stores no audio, and offers a text fallback.
- ✅ Routine generator has no scores/streaks/rankings and can be edited, paused or deleted.
- ✅ AI data can be deleted from the Privacy Centre; governance decisions can be exported.
- ⚠️ All 32 knowledge entries are pending EOTC review; the UI shows this on every citation.
- ⚠️ Voice quality and Amharic TTS availability depend on the device/WebView; needs a device matrix test.
- ⚠️ Online AI is unconfigured; no provider/backend was supplied, so only the on-device floor is exercised.
- ⛔ Licensed Amharic Bible text and reviewed English content are not bundled.

## J. Android APK
- ✅ CI builds a debug APK on every push (SDK 36, Java 21); `aapt2` verifies package id, minSdk, and that the web assets are packaged.
- ✅ APK published as a GitHub release asset with recorded SHA-256 (`docs/apk-build.md`).
- ⚠️ Install/launch on a physical phone needs the reviewer (the sandbox has no Android runtime).
- ⚠️ Biometrics inside Android WebView varies by device; PIN is the guaranteed path.
- ⚠️ WebView notifications may not fire; `.ics` export is the reliable reminder route.

## K. Platform & performance
- ✅ Production build succeeds; PWA manifest + icons valid; service worker caches shell.
- ⚠️ Install prompt/browser differences (Chrome/Safari) need device testing.
- ⚠️ Offline after first load needs a device test; smoke test does not simulate SW.
- ✅ Initial bundle 576 kB raw / 161 kB gzip; the PDF engine (pdf-lib + fontkit, 1.13 MB) is code-split and fetched only on export. Fonts are separate cacheable assets.
- ⛔ Native Android widgets: projection bridge implemented, native renderer not shipped (spec only).
- ⛔ Flutter APK (SDK unavailable).

## L. Accessibility & content
- ⚠️ Manual screen-reader pass recommended; icon buttons have `aria-label`, toggles expose `role="switch"`, modals close on Escape.
- ⚠️ Contrast check per theme recommended (burgundy is the dark theme).
- ⛔ Clergy review of all authored theological content is pending; labels are visible in-app.
