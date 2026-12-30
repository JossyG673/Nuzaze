# NUZAZE — Content review register

> **All authored theological content is pending review by Ethiopian Orthodox Tewahedo Church clergy.** The app displays this status in the UI; this register exists so a reviewer can sign off item by item.

## 1. Review status by content type

| Content | Location | Authoring | Review status | Notes |
| --- | --- | --- | --- | --- |
| Examination questions (266) | `src/data/questions.ts` | Original wording, pastoral, non-condemning | ⏳ pending | Each question has a stable id; edits require bumping `BANK_VERSION`. |
| Commandments / Beatitudes / omission / timeline (136) | `src/data/modeQuestions.ts` | Commandment/Beatitude headings are scriptural references; surrounding questions original | ⏳ pending | Commandment references are cited (e.g. ዘጸአት 20፥3); no verse text quoted. |
| Reflections and corrective actions | `questions.ts`, `categories.ts`, `analysis.ts` | Original | ⏳ pending | Reviewed for non-shaming tone. |
| Prayers — universal liturgical formulas | `src/data/library.ts` | Titles/structure only; no verbatim liturgical text | ⏳ pending | Labelled “የጸሎት ማዕቀፍ” with source + approval status. |
| Prayers — authored frameworks | `library.ts` | Original prompts/structure | ⏳ pending | Explicitly not presented as Church-approved text. |
| Teachings | `library.ts` | Original summaries | ⏳ pending | No saint quotations or unverified attributions. |
| Glossary (Ge'ez terms) | `library.ts` | Original definitions | ⏳ pending | Needs Ge'ez/Amharic reviewer. |
| Knowledge base for assistant | `src/data/knowledge.ts` | Original, retrieval-only | ⏳ pending | Each entry has `review: 'pending'` and sources. |
| Daily reflections | `library.ts` | Original | ⏳ pending | Rotates by date. |

## 2. Scriptural policy

- The app **never fabricates Bible text**. It stores book/chapter/verse metadata and citations only.
- Verse text appears only if the user imports text they are licensed to use; imported content is stored locally and labelled as user-supplied.
- Commandment and Beatitude headings are given with references; readers are expected to open their own Bible.
- No quotations from Church Fathers, saints or liturgical books are included unless the source is verified — none are currently included.

## 3. Pastoral safety policy

- No sin/holiness/salvation score or ranking exists anywhere.
- “Yes” to a question is **not** treated as sin; it opens reflection, context and possible concern.
- Declined/skipped answers are treated as open questions, never as guilt.
- Trauma-sensitive questions are flagged `sensitive` and never auto-classified.
- Every analysis carries a disclaimer that final judgement and the sacrament belong to a priest.
- The assistant refuses absolution, never impersonates a priest, cites its sources, and escalates self-harm language to human support.

## 4. Open questions for reviewers

1. Are the 14 category names and descriptions pastorally appropriate and complete?
2. Is any question wording likely to cause scrupulosity or distress in this community? Which should be softened or gated?
3. Which prayers may be reproduced verbatim, with what attribution and permission?
4. Is the Ethiopian Orthodox broader canon mapping (currently 66-book metadata with a review note) acceptable, or should the metadata list follow the Church’s canon explicitly?
5. Should the life-timeline periods or the “sins of omission” framing be adjusted?
6. Confirm the annual fast/feast dates and names used by the calendar module.
7. Approve or amend the assistant’s answer style and its “ask a priest” escalation points.

## 5. Sign-off

| Role | Name | Date | Scope |
| --- | --- | --- | --- |
| EOTC clergy reviewer | | | Questions, reflections, prayers, teachings |
| Ge'ez language reviewer | | | Glossary, transliterations |
| Product/privacy reviewer | | | Data flow, consent copy |
