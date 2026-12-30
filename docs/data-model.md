# NUZAZE — Data model (Part 17)

Everything below is stored **locally and encrypted** (AES-GCM-256, one key per vault) in IndexedDB, except the small vault metadata record (`salt`, iteration count, verifier) which is intentionally non-sensitive.

## Collections (`src/lib/db.ts`)

| Collection | Entity | Key fields |
| --- | --- | --- |
| `settings` | Preferences / profile | `id: 'preferences'`, `displayName`, `theme`, `amharicNumerals`, `showGregorian`, `fontScale`, `autoLockMinutes`, `remindersEnabled`, `dailyReminderTime`, `widgets[]`, `assistantRecordConsent`, `cloudAssistantConsent`, `lastBackupAt` |
| `sessions` | `ExamSession` | `id`, `mode`, `title`, `bankVersion`, `categories[]`, `questionIds[]`, `currentIndex`, `answers{}`, `forgottenMatters[]`, `personalNotes`, `status`, `lifePeriods[]`, timestamps |
| `reports` | `ConfessionReport` | `id`, `sessionId`, `title`, `sections{}` (overview, matters, context, patterns, reflections, priestQuestions, reconciliation, closing), `selectedItemIds[]`, `includeNotes`, `includeContext`, `status`, `ethiopianDate` |
| `priestNotes` | `PriestNote` | `id`, `question`, `context?`, `status` (`open`/`asked`), timestamps |
| `checklists` | `ChecklistState` | `id` (`before-confession`), `items: {id,label,done}[]` |
| `afterConfession` | `AfterConfessionEntry` | `id`, `date`, `reflection`, `guidance`, `commitments`, `followUp` |
| `reconciliations` | `ReconciliationStep` | `id`, `person`, `situation`, `step`, `status` (`todo`/`doing`/`done`), `safetyChecked` |
| `journal` | `JournalEntry` | `id`, `date`, `text`, `gratitude?`, `mood?`, `prompt?`, timestamps |
| `goals` | `Goal` | `id`, `title`, `virtue`, `target`, `progress`, `unit`, `active`, `note` |
| `activities` | `Activity` | `id`, `title`, `kind` (`prayer`/`reading`/`reflection`/`exam`/`church`/`kindness`/`other`), `date`, `time?`, `done`, `notes?` |
| `plans` | `WeeklyPlan` | `id`, `weekStart`, `focus`, `notes` |
| `reminders` | `Reminder` | `id`, `title`, `time` (HH:mm), `frequency` (`daily`/`weekly`), `days?`, `enabled` |
| `events` | `CalendarEvent` | `id`, `title`, `date` (Gregorian ISO), `kind` (`personal`/`church`) |
| `bookmarks` | `Bookmark` | `id`, `book`, `chapter`, `verse?`, `note?` |
| `bibleNotes` | `BibleNote` | `id`, `book`, `chapter`, `verse?`, `text` |
| `bibleImports` | `BibleImport` | `id`, `name`, `source`, `bookCount`, `charCount`, `content?` (locally imported text), timestamps |
| `assistantMessages` | `StoredMessage` | `id`, `role` (`user`/`assistant`), `text`, `kind?`, `citations[]`, `suggestions[]`, `createdAt` |
| `backups` | `BackupEnvelope` | `app: 'nuzaze'`, `format: 1`, `createdAt`, `salt`, `iterations`, `payload` (encrypted), `counts` |

## Static (not user data)

- `Question`, `FollowUp`, `Category` (`src/data/types.ts`)
- `PrayerEntry`, `Teaching`, `GlossaryTerm`, `ReadingPlan`, `BibleBook` (`src/data/library.ts`)
- `KnowledgeEntry`, `KnowledgeSource` (`src/data/knowledge.ts`)
- Liturgical items computed on demand (`src/lib/calendarData.ts`)

## Derived views (never persisted as verdicts)

`AnalysisResult` (`src/engine/analysis.ts`) is regenerated from a session: overview counts, items with levels, category stats, patterns, reflections, priest questions, reconciliation suggestions, forgotten matters, disclaimer. It contains **no score or rank field**, by design; a regression test serialises the whole object and asserts that no score-like field appears.

## Integrity rules

1. A session records `bankVersion`; question text changes must bump it, so old sessions are interpreted against the version they used.
2. Reports reference `sessionId` and the selected item ids; regenerating never mutates the original session.
3. Checklists merge authored defaults with stored done-state, so content updates do not lose user progress.
4. Deleting a session does not delete reports already created from it (reports are independent documents).
5. Backup restore validates `app/format`, then decrypts; merge never clears existing records, replace clears only `records` (vault metadata survives).
