# NUZAZE — Android home-screen widget specification

> **Status: projection implemented, native renderer not shipped.** `src/lib/widgetBridge.ts` publishes the non-sensitive projection below whenever a native shell exposes `window.NuzazeWidgetBridge`. A browser PWA still cannot register Android App Widgets, so rendering them requires a thin native Android shell (Kotlin + Jetpack Glance). This document defines the widgets, their privacy rules and the data contract.

## 1. Non-negotiable privacy rules

1. **No sensitive content on the home screen.** Widgets must never show examination answers, concern lists, journal text, report text, priest notes, before/after-confession entries or reconciliation details.
2. **No counts that imply guilt.** A widget may say “የዛሬ ማስታወሻ 2” but must never show “7 ኃጢአቶች”.
3. **No lock-screen widgets.** Widgets are home-screen only.
4. **Opt-in per widget.** Adding a widget is consent; removing it deletes its cached view data.
5. **Locked vault = minimal widget.** If the vault is locked, show date/season and a “ተቆልፏል — ክፈት” tap target; hide activity titles and session counts.
6. **No network.** Widgets read only the on-device database; no telemetry.

## 2. Widget catalogue

### W1 — “ዛሬ” (Today) · 4×2
```
┌──────────────────────────────────────┐
│ ✝ ኑዛዜ            መስከረም 20, 2019     │
│ ዓርብ · የጾም ወቅት                    │
│ የዛሬ ተግባራት  1/3 ✓                  │
│ ▸ የጠዋት ጸሎት         06:30          │
│ ▸ የመዝሙር ንባብ        19:00          │
│ [ ክፈት ]                              │
└──────────────────────────────────────┘
```
- Data: Ethiopian date, season label, activity count and the first two *non-private* activity titles (titles are user-authored; if the vault is locked, show only counts as “—”).
- Tap zones: header → app home; each row → planner today; button → app.
- Refresh: on activity change, midnight, timezone change, boot.

### W2 — “ፈጣን መዳረሻ” (Quick actions) · 4×1
```
[ ምርመራ ] [ ጸሎት ] [ ማስታወሻ ] [ መዝገቦቼ ]
```
- Deep links: `nuzaze://exam`, `nuzaze://plan?tab=today`, `nuzaze://journal`, `nuzaze://records`.
- No data read at all; safest widget; enabled by default when the native shell is present.

### W3 — “ማስታወሻ” (Next reminder) · 2×1
```
⏰ ቀጣይ፦ የማታ ጸሎት — 18:30
```
- Data: next enabled reminder time/title only (titles are authored by the user and are not examination data).
- If reminders are disabled: “ማስታወሻ አልተዘጋጀም”.
- Tap: open Planner → reminders.

## 3. Data contract (for the native shell)

The web app stores encrypted records in IndexedDB. A native shell has two viable options:

**Option A — WebView host (recommended).**
1. Native `WebView` loads the bundled PWA (assets in `dist/`).
2. A JS bridge exposes only a read-only projection computed in the page:
   ```ts
   window.NuzazeWidgetBridge?.publish({
     ethiopianDate: string,     // e.g. "መስከረም 20, 2019 ዓ.ም"
     weekday: string,
     season: string,
     activitiesDone: number,
     activitiesTotal: number,
     nextActivities: Array<{ title: string; time: string }>, // max 2
     nextReminder?: { title: string; time: string },
     locked: boolean,
   });
   ```
3. The bridge writes to SharedPreferences (or DataStore) and triggers `GlanceAppWidget.updateAll(context)`.
4. The page republishes when `dataVersion` changes, on day rollover and on unlock/lock.

**Option B — native mirror.** A Kotlin WorkManager job reads a small, plaintext, non-sensitive projection file that the app exports on change. Because the projection contains no answers or journal text, it may be stored unencrypted; the encrypted database is never opened by the native layer.

## 4. Sizing and theming

| Widget | Sizes | Min cell | Preview |
| --- | --- | --- | --- |
| Today | 4×2, 4×3 | 250×110 dp | `preview/today.png` |
| Quick actions | 4×1 | 250×56 dp | `preview/quick.png` |
| Next reminder | 2×1 | 110×56 dp | `preview/reminder.png` |

- Follow the system dark/light setting; map to the app’s `parchment` (light) and `burgundy` (dark) palettes.
- Typography: Noto Sans Ethiopic bundled in the native `res/font` folder; 12–15 sp body, 11 sp meta.
- Gold `#A9822C` accent rule at the top; burgundy `#5A1A2B` title.
- Respect `android:widgetCategory="home_screen"` only; no keyguard.

## 5. Refresh rules

| Event | Action |
| --- | --- |
| User edits activities/reminders | push projection + update widgets |
| Midnight / timezone change | recompute Ethiopian date and schedule |
| Vault lock/unlock | republish with `locked` flag |
| App update | bump `appwidget-provider` `updatePeriodMillis` fallback to 30 min |
| Device reboot | `BOOT_COMPLETED` receiver republishes cached projection |

## 6. What is deliberately excluded

- No examination progress, concern counts, level badges or “last confession” dates.
- No journal previews.
- No report titles.
- No assistant conversations.
- No PIN or biometric prompts inside widgets.

## 7. Implementation checklist (native phase)

- [ ] Create `android/` shell with `GlanceAppWidgetReceiver` for W1–W3.
- [ ] Bundle `dist/` as WebView assets and enable the JS bridge only for the app origin.
- [x] Implement projection publisher in `src/lib/widgetBridge.ts` (guarded by `window.NuzazeWidgetBridge`).
- [ ] Add DataStore schema, boot receiver and midnight worker.
- [ ] Screenshot tests for light/dark and locked/unlocked states.
- [ ] Play Store data-safety declaration: no data collected, no data shared.
