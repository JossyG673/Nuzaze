/**
 * Module 2 — Journal analyzer (on-device floor).
 *
 * Only entries the user explicitly selects are read. The analyzer reports
 * recurring themes (word presence, not sentiment math), offers gentle
 * reflection questions and never scans unselected entries. It produces no
 * diagnosis and no sin/holiness score.
 */

import type { AILanguage, LocalResult } from '../types';

export interface JournalEntryInput {
  id: string;
  title: string;
  text: string;
  createdAt: string;
}

export interface JournalTheme {
  name: string;
  nameEn: string;
  count: number;
  example: string;
}

export interface JournalAnalysis {
  entryCount: number;
  themes: JournalTheme[];
  questions: string[];
  supportNote?: string;
  summary: string;
  disclaimer: string;
}

interface ThemeRule {
  name: string;
  nameEn: string;
  words: RegExp;
}

const THEMES: ThemeRule[] = [
  { name: 'ጸሎትና ምስጋና', nameEn: 'Prayer & gratitude', words: /(ጸሎት|ጸለይ|ምስጋና|አመሰግናለሁ|pray|prayer|thank)/i },
  { name: 'ትሕትና', nameEn: 'Humility', words: /(ትሕትና|ትዕቢት|ኩራት|humble|humility|pride)/i },
  { name: 'ፍርሃትና ጭንቀት', nameEn: 'Fear & anxiety', words: /(ፈራሁ|ፍርሃት|ጭንቀት|ተጨንቄ|አስጨንቂ|fear|afraid|anx|worried)/i },
  { name: 'ቁጣ', nameEn: 'Anger', words: /(ተቆጣሁ|ቁጣ|ንዴት|ተናደድ|angry|anger|furious)/i },
  { name: 'ይቅርታ', nameEn: 'Forgiveness', words: /(ይቅርታ|ተይቅር|ቂም|forgive|forgiveness|resent)/i },
  { name: 'ቤተሰብ', nameEn: 'Family', words: /(ቤተሰብ|እናት|አባት|ልጅ|ወንድም|እህት|family|mother|father|child|sister|brother)/i },
  { name: 'ሥራና ትምህርት', nameEn: 'Work & study', words: /(ሥራ|ስራ|ትምህርት|ፈተና|ቢሮ|work|job|study|exam)/i },
  { name: 'ጤናና ድካም', nameEn: 'Health & tiredness', words: /(ድካም|ደከመኝ|ታመም|ሕመም|ጤና|tired|sick|illness|health)/i },
  { name: 'ብቸኝነት', nameEn: 'Loneliness', words: /(ብቸኛ|ብቸኝነት|ተገለልኩ|alone|lonely|isolated)/i },
  { name: 'ተስፋ', nameEn: 'Hope', words: /(ተስፋ|ተስፋ አለኝ|hope|hopeful|encourag)/i },
  { name: 'ንስሐ', nameEn: 'Repentance', words: /(ንስሐ|ኑዛዜ|ተጸጽቻለሁ|repent|confess)/i },
  { name: 'ጾም', nameEn: 'Fasting', words: /(ጾም|ጾመ|ፆም|fasting|fasted)/i },
  { name: 'ምጽዋት', nameEn: 'Giving', words: /(ምጽዋት|ለገሰ|ርዳታ|give|charity|donat)/i },
];

const CRISIS = /(ራሴን\s*ልግደል|ራሴን\s*ማጥፋት|ልሞት|መሞት\s*እፈልጋለሁ|suicide|kill myself|self.?harm)/i;

function excerpt(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= 160) return clean;
  return `${clean.slice(0, 157)}…`;
}

function questionSet(language: AILanguage, themes: JournalTheme[]): string[] {
  const primary = themes[0];
  if (language === 'en') {
    return [
      primary ? `What made “${primary.nameEn}” appear repeatedly in these entries?` : 'What stands out to you as you read these entries again?',
      'Which of these moments felt most like peace, and which felt heavy?',
      'Is there one small step you would like to take this week?',
      'Would it help to bring one of these themes to your priest?',
    ];
  }
  return [
    primary ? `«${primary.name}» በእነዚህ ማስታወሻዎች ውስጥ ተደጋግሞ ሲታይ ምን እያሳየህ ይመስልሃል?` : 'እነዚህን ማስታወሻዎች ደግመህ ስታነብ በግልጽ የሚታየው ምንድን ነው?',
    'ከእነዚህ ጊዜያት ውስጥ ሰላም የተሰማህበትና ሸክም የተሰማህበት የቱ ነው?',
    'በዚህ ሳምንት ልትወስድ የምትፈልገው አንድ ትንሽ እርምጃ አለ?',
    'ከእነዚህ ገጽታዎች አንዱን ለካህንህ ማካፈል ይረዳል?',
  ];
}

export function analyzeJournal(entries: JournalEntryInput[], language: AILanguage = 'am'): LocalResult<JournalAnalysis> {
  const selected = entries.filter((entry) => entry.text.trim().length > 0);
  const themes: JournalTheme[] = [];
  let crisis = false;

  const perTheme = new Map<string, { count: number; example: string }>();
  for (const entry of selected) {
    if (CRISIS.test(`${entry.title} ${entry.text}`)) crisis = true;
    for (const rule of THEMES) {
      if (!rule.words.test(`${entry.title} ${entry.text}`)) continue;
      const current = perTheme.get(rule.name);
      if (current) {
        current.count += 1;
      } else {
        perTheme.set(rule.name, { count: 1, example: excerpt(entry.text) });
      }
    }
  }

  for (const rule of THEMES) {
    const found = perTheme.get(rule.name);
    if (!found) continue;
    themes.push({ name: rule.name, nameEn: rule.nameEn, count: found.count, example: found.example });
  }
  themes.sort((a, b) => b.count - a.count);

  const summary =
    selected.length === 0
      ? language === 'en'
        ? 'Select at least one entry to analyze.'
        : 'ለመተንተን ቢያንስ አንድ ማስታወሻ ምረጥ።'
      : language === 'en'
        ? `${selected.length} selected ${selected.length === 1 ? 'entry' : 'entries'} read. ${themes.length} recurring themes were noticed. No score, diagnosis or spiritual verdict was produced.`
        : `${selected.length} የተመረጡ ማስታወሻዎች ተነበቡ። ${themes.length} ተደጋጋሚ ገጽታዎች ተስተውለዋል። ነጥብ፣ ምርመራ ወይም መንፈሳዊ ፍርድ አልተሰጠም።`;

  return {
    data: {
      entryCount: selected.length,
      themes,
      questions: questionSet(language, themes),
      supportNote: crisis
        ? language === 'en'
          ? 'One of these entries mentions self-harm or not wanting to live. Please talk to someone you trust, a priest or a health professional now. This app is not an emergency service.'
          : 'ከማስታወሻዎቹ አንዱ ራስን መጉዳት ወይም ለመኖር ያለመፈለግን ይጠቅሳል። እባክህ አሁን ከሚያምኑት ሰው፣ ካህን ወይም የጤና ባለሙያ ጋር ተነጋገር። ይህ መተግበሪያ የአደጋ ጊዜ አገልግሎት አይደለም።'
        : undefined,
      summary,
      disclaimer:
        language === 'en'
          ? 'Reflection only. Themes are word-pattern observations, not diagnosis, and not a measure of your faith.'
          : 'የአንጸባራቂ ሐሳብ ብቻ። ገጽታዎቹ የቃላት ድግግሞሽ ምልከታ ናቸው፤ ምርመራም ሆነ የእምነት መለኪያ አይደሉም።',
    },
    citations: [
      { id: 'k-journal', label: 'የመንፈሳዊ ማስታወሻ ትንተና መመሪያ', kind: 'app-doc', review: 'pending' },
    ],
    reviewNote:
      language === 'en'
        ? 'On-device analysis. Nothing was sent anywhere.'
        : 'በመሣሪያው ላይ የተሠራ ትንተና። ወደ ውጭ ምንም አልተላከም።',
  };
}
