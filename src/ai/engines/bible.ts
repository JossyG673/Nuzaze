/**
 * Module 4 — Bible study assistant (on-device floor).
 *
 * Ground rules:
 *   • No Bible text is bundled or invented. The user's locally imported text is
 *     quoted back; otherwise the app shows metadata only and says so.
 *   • Context notes are labelled authored / pending review, never presented as
 *     universal EOTC interpretation.
 *   • Book, chapter, edition, related references and attribution are always
 *     visible. Pastoral questions recommend a priest.
 */

import { BIBLE_BOOKS, GLOSSARY, READING_PLANS } from '../../data/library';
import { chapterFromContent } from '../../lib/bibleText';
import { citationsForEntries } from '../knowledge';
import type { AILanguage, LocalResult } from '../types';

export interface BibleStudy {
  bookId: string;
  bookName: string;
  chapter: number;
  verse?: number;
  edition: string;
  testament: string;
  facts: string[];
  passage: string;
  passageSource: 'imported' | 'none';
  context: string;
  words: Array<{ term: string; definition: string }>;
  questions: string[];
  relatedPlans: string[];
  priestNote: string;
  limitations: string[];
}

export interface BibleStudyInput {
  bookId: string;
  chapter: number;
  verse?: number;
  language?: AILanguage;
  imports?: Array<{ id: string; name: string; content?: string }>;
  /** Explicitly user-pasted passage; treated as user-supplied text. */
  pastedText?: string;
}

const SECTION_NOTES: Record<string, string> = {
  'ኦሪት': 'የኦሪት መጻሕፍት የፍጥረት፣ የቃል ኪዳንና የሕግ መሠረት ናቸው። በኢትዮጵያ ኦርቶዶክስ አምልኮ ውስጥ ለሥርዓትና ለሥነ-ምግባር መመሪያ ያገለግላሉ።',
  'ታሪክ': 'የታሪክ መጻሕፍት የእስራኤልን ሕይወት፣ የነገሥታትን ጊዜና የእግዚአብሔርን ታማኝነት ያሳያሉ።',
  'ጥበብ': 'የጥበብ መጻሕፍት ስለ ጸሎት፣ ስቃይ፣ ትሕትናና የሕይወት ትርጉም ያስተምራሉ፤ ብዙዎቹ በግጥም የተጻፉ ናቸው።',
  'ትንቢት': 'የትንቢት መጻሕፍት ጥሪን፣ ማስጠንቀቂያንና ተስፋን ያቀርባሉ። ትርጉማቸው በአውድና በቤተክርስቲያን ትምህርት ይመረመራል።',
  'ወንጌል': 'ወንጌላት የጌታችን የኢየሱስ ክርስቶስን ሕይወት፣ ትምህርት፣ ስቅለትና ትንሣኤ ያቀርባሉ።',
  'መልእክት': 'የሐዋርያት መልእክታት ለቤተክርስቲያን ሕይወትና ለእምነት መመሪያ የተጻፉ ናቸው።',
  'ራእይ': 'የራእይ መጽሐፍ በምሳሌያዊ ምስሎች ተስፋንና የመጨረሻ ድልን ያሳያል፤ ትርጉሙ በቤተክርስቲያን መመሪያ ይመረመራል።',
};

const NO_PASSAGE_AM =
  'የተፈቀደ የመጽሐፍ ቅዱስ ጽሑፍ በመተግበሪያው ውስጥ አልተካተተም። ጥቅስ ወይም የቁጥር ማጣቀሻ አልፈጠርኩም። ትንተናው በመጽሐፉ መረጃና በአጠቃላይ የአውድ መመሪያ ላይ ብቻ የተመሠረተ ነው።';

const NO_PASSAGE_EN =
  'No licensed Bible text is bundled. I have not invented a quotation or verse number. This study uses book metadata and general context guidance only.';

export function buildBibleStudy(input: BibleStudyInput): LocalResult<BibleStudy> {
  const language = input.language ?? 'am';
  const book = BIBLE_BOOKS.find((candidate) => candidate.id === input.bookId) ?? BIBLE_BOOKS[0];
  const chapter = Math.min(Math.max(1, Math.round(input.chapter || 1)), book.chapters);
  const verse = input.verse && input.verse > 0 ? Math.round(input.verse) : undefined;

  let passage = (input.pastedText ?? '').trim();
  let edition = language === 'en' ? 'Not bundled — user-supplied text' : 'በመተግበሪያው ውስጥ አልተካተተም';
  let source: 'imported' | 'none' = 'none';

  if (!passage && input.imports?.length) {
    for (const item of input.imports) {
      const found = chapterFromContent(item.content, book.name, chapter);
      if (found) {
        passage = found;
        edition = item.name;
        source = 'imported';
        break;
      }
    }
  } else if (passage) {
    source = 'imported';
    edition = language === 'en' ? 'Text pasted by you on this device' : 'በአንተ በመሣሪያህ ላይ የተገባ ጽሑፍ';
  }

  const words: Array<{ term: string; definition: string }> = [];
  if (passage) {
    for (const entry of GLOSSARY) {
      if (passage.includes(entry.term) && words.length < 5) {
        words.push({ term: entry.term, definition: entry.definition });
      }
    }
  }

  const relatedPlans = READING_PLANS.filter((plan) => {
    if (plan.scope.includes(book.name)) return true;
    if (book.section === 'ወንጌል' && plan.id === 'gospels-60') return true;
    if (book.section === 'ጥበብ' && plan.id === 'wisdom-21') return true;
    if (book.id === 'psa' && plan.id === 'psalms-30') return true;
    return false;
  }).map((plan) => `${plan.title} (${plan.days} ቀን)`);

  const facts =
    language === 'en'
      ? [
          `Book: ${book.name} (${book.section})`,
          `Chapter: ${chapter} of ${book.chapters}${verse ? `, verse ${verse}` : ''}`,
          `Testament: ${book.testament === 'new' ? 'New' : book.testament === 'old' ? 'Old' : 'Deuterocanonical'}`,
          `Edition / source: ${edition}`,
        ]
      : [
          `መጽሐፍ፦ ${book.name} (${book.section})`,
          `ምዕራፍ፦ ${chapter} ከ ${book.chapters}${verse ? ` · ቁጥር ${verse}` : ''}`,
          `ኪዳን፦ ${book.testament === 'new' ? 'አዲስ ኪዳን' : book.testament === 'old' ? 'ብሉይ ኪዳን' : 'ዲዩትሮካኖኒካል'}`,
          `እትም / ምንጭ፦ ${edition}`,
        ];

  const questions =
    language === 'en'
      ? [
          'What does this chapter show about God, and what does it show about people?',
          'Which verse stays with you, and why? (Read it from your own imported text.)',
          'Is there a teaching here that your church tradition reads in a particular way? Ask your priest.',
          'What one small response could you practise this week?',
        ]
      : [
          'ይህ ምዕራፍ ስለ እግዚአብሔር ምን ያሳያል? ስለ ሰውስ?',
          'የትኛው አንቀጽ ልብህን ነካ? ለምን? (ከአንተ ከገባው ጽሑፍ አንብበው።)',
          'ቤተክርስቲያንህ ይህን ክፍል በልዩ መንገድ ትረዳዋለች? ካህንህን ጠይቅ።',
          'በዚህ ሳምንት ልትለማመደው የምትችለው አንድ ትንሽ ተግባር ምንድን ነው?',
        ];

  const context =
    (language === 'en' ? 'General context (authored, pending clergy review): ' : 'አጠቃላይ አውድ (በNUZAZE የተጻፈ፣ የካህን ማረጋገጫ ይጠብቃል)፦ ') +
    (SECTION_NOTES[book.section] ??
      (language === 'en' ? 'This section’s context note is not yet authored.' : 'የዚህ ክፍል የአውድ ማስታወሻ ገና አልተጻፈም።'));

  return {
    data: {
      bookId: book.id,
      bookName: book.name,
      chapter,
      verse,
      edition,
      testament: book.testament,
      facts,
      passage,
      passageSource: source,
      context,
      words,
      questions,
      relatedPlans,
      priestNote:
        language === 'en'
          ? 'For pastoral judgment, disputed interpretations or confession questions, speak with an Ethiopian Orthodox priest. This app does not decide doctrine.'
          : 'ለመንፈሳዊ ፍርድ፣ ለተከራካሪ ትርጉም ወይም ለኑዛዜ ጉዳይ የኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ካህን ያነጋግሩ። ይህ መተግበሪያ ትምህርትን አይወስንም።',
      limitations: passage
        ? [
            language === 'en'
              ? 'The passage shown is the text you imported locally; the app cannot verify a licensed edition.'
              : 'የሚታየው ጽሑፍ በአንተ በመሣሪያህ ላይ የገባ ነው፤ መተግበሪያው ፈቃድ ያለውን እትም ማረጋገጥ አይችልም።',
          ]
        : [language === 'en' ? NO_PASSAGE_EN : NO_PASSAGE_AM],
    },
    citations: citationsForEntries(['k-bible-text', 'k-priest-question']),
    reviewNote:
      language === 'en'
        ? 'Authored context is pending EOTC review; no scripture text was generated.'
        : 'የተጻፈው አውድ የEOTC ማረጋገጫ ይጠብቃል፤ የመጽሐፍ ቅዱስ ጽሑፍ አልተፈጠረም።',
  };
}
