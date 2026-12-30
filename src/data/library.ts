/**
 * NUZAZE — Spiritual library content.
 *
 * CONTENT POLICY
 * --------------
 * • Licensed Amharic Bible text and EOTC liturgical books are NOT bundled.
 *   The Bible module ships metadata, reading plans, bookmarks and an importer
 *   so an authorised text can be loaded locally, offline, by the user.
 * • Prayer entries below are either (a) the short, universally used liturgical
 *   formula marked as such, or (b) authored prayer guidance that deliberately
 *   paraphrases instead of quoting. Each entry carries an approval status.
 * • Teachings and glossary definitions are authored summaries. No saying is
 *   attributed to a saint or council without a reference field, and no entry
 *   claims clergy approval until it has been reviewed.
 */

export type ApprovalStatus = 'approved' | 'pending' | 'authored' | 'restricted';

export const APPROVAL_LABEL: Record<ApprovalStatus, string> = {
  approved: 'የተረጋገጠ (የቤተክርስቲያን ማረጋገጫ አለው)',
  pending: 'የካህን ማረጋገጫ በመጠባበቅ ላይ',
  authored: 'በኑዛዜ የተዘጋጀ (ማረጋገጫ ይጠብቃል)',
  restricted: 'ያልተካተተ (ፈቃድ ያስፈልጋል)',
};

export interface PrayerEntry {
  id: string;
  title: string;
  category: 'morning' | 'evening' | 'personal' | 'beforeReading' | 'beforeConfession' | 'repentance' | 'thanksgiving' | 'other';
  categoryLabel: string;
  summary: string;
  body?: string;
  structure?: string[];
  source: string;
  approval: ApprovalStatus;
  durationMinutes: number;
}

export const PRAYERS: PrayerEntry[] = [
  {
    id: 'p-trisagion',
    title: 'የመክፈቻ ቅዱስ ቃል',
    category: 'other',
    categoryLabel: 'የተለመደ የመክፈቻ ቃል',
    summary: 'ማንኛውንም ጸሎት ለመጀመር የሚያገለግል አጭር የተለመደ ቅዱስ ቃል።',
    body: 'በስመ አብ ወወልድ ወመንፈስ ቅዱስ አሐዱ አምላክ አሜን።',
    source: 'የቤተክርስቲያን የተለመደ የመክፈቻ ቅዱስ ቃል',
    approval: 'pending',
    durationMinutes: 1,
  },
  {
    id: 'p-morning',
    title: 'የጠዋት ጸሎት ማዕቀፍ',
    category: 'morning',
    categoryLabel: 'የጠዋት ጸሎት',
    summary: 'የጠዋት ጸሎትን በስርዓት ለማድረግ የሚረዳ የይዘት ማዕቀፍ። የግል ቃላትህን በመጨመር ተጠቀምበት።',
    structure: [
      'የመክፈቻ ቅዱስ ቃልና ምስጋና።',
      'የዕለቱን ስጦታዎች በመቁጠር ማመስገን።',
      'ለራስህ መመሪያና ጥበብ መጠየቅ።',
      'ለቤተሰብ፣ ለማኅበረሰብና ለሚቸገሩ ሰዎች መጸለይ።',
      'የእለቱን ተግባር ለእግዚአብሔር አደራ መስጠት።',
      'በስም ማጠቃለል።',
    ],
    source: 'በኑዛዜ የተዘጋጀ የጸሎት ማዕቀፍ',
    approval: 'authored',
    durationMinutes: 5,
  },
  {
    id: 'p-evening',
    title: 'የማታ ጸሎትና የራስ ምርመራ',
    category: 'evening',
    categoryLabel: 'የማታ ጸሎት',
    summary: 'የዕለቱን ክስተቶች በሰላም መመልከትና ማመስገን።',
    structure: [
      'የዕለቱን መልካም ነገሮች በማስታወስ ማመስገን።',
      'የዕለቱን ስህተቶች ያለመኮነን በመመልከት ይቅርታ መጠየቅ።',
      'ያልተጠቃሚ ሐሳቦችን ለእግዚአብሔር አደራ መስጠት።',
      'ለሚቀጥለው ቀን አንድ መልካም ውሳኔ ማድረግ።',
    ],
    source: 'በኑዛዜ የተዘጋጀ የጸሎት ማዕቀፍ',
    approval: 'authored',
    durationMinutes: 5,
  },
  {
    id: 'p-before-reading',
    title: 'መጽሐፍ ቅዱስን ከማንበብ በፊት',
    category: 'beforeReading',
    categoryLabel: 'ከማንበብ በፊት',
    summary: 'ትኩረትንና ልብን ለመጻሕፍት ለማዘጋጀት አጭር ጸሎት።',
    structure: [
      'ልብንና ሐሳብን ለማተኮር ጥቂት ሰከንዶች ዝምታ።',
      'ጥበብን ለመረዳት እርዳታ መጠየቅ።',
      'የተነበበውን በሕይወት ለመተግበር ፍላጎት መግለጽ።',
    ],
    source: 'በኑዛዜ የተዘጋጀ የጸሎት ማዕቀፍ',
    approval: 'authored',
    durationMinutes: 2,
  },
  {
    id: 'p-before-confession',
    title: 'ከንስሐ በፊት የሚደረግ ጸሎት',
    category: 'beforeConfession',
    categoryLabel: 'ከንስሐ በፊት',
    summary: 'ለካህን ከመቅረብህ በፊት ልብን ለማዘጋጀት።',
    structure: [
      'በፍርሃትና በራስ መተማመን ሳይሆን በትሕትና መቅረብን መጠየቅ።',
      'የረሳኸውን ጉዳይ ለማስታወስ እርዳታ መጠየቅ።',
      'ለካህን መጠየቅ የምትፈልገውን ጥያቄ በቀድሞ መጻፍ።',
      'በሰላምና በመተማመን ለመቅረብ ጸለይ።',
    ],
    source: 'በኑዛዜ የተዘጋጀ የጸሎት ማዕቀፍ',
    approval: 'authored',
    durationMinutes: 3,
  },
  {
    id: 'p-repentance',
    title: 'የንስሐ ጸሎት ማዕቀፍ',
    category: 'repentance',
    categoryLabel: 'የንስሐ ጸሎት',
    summary: 'ንስሐን በትሕትና ለመግለጽ የሚረዳ መዋቅር።',
    structure: [
      'ያለ ሰበብ ስህተትን መቀበል።',
      'የተጎዳውን ሰው ማስታወስና ለመጠገን ፍላጎት መግለጽ።',
      'የካህንን መመሪያ በትሕትና ለመቀበል ቃል መግባት።',
      'ከድጋሚ ውድቀት ለመጠበቅ አንድ ተጨባጭ እርምጃ መወሰን።',
    ],
    source: 'በኑዛዜ የተዘጋጀ የጸሎት ማዕቀፍ',
    approval: 'authored',
    durationMinutes: 4,
  },
  {
    id: 'p-thanksgiving',
    title: 'የምስጋና ጸሎት',
    category: 'thanksgiving',
    categoryLabel: 'ምስጋና',
    summary: 'ሦስት ስጦታዎችን በመጥቀስ ማመስገን።',
    structure: [
      'የዕለቱ ሦስት መልካም ነገሮች።',
      'ለሰዎች ማመስገንና ለመጸለይ።',
      'ለሚመጣው ቀን ምስጋናን ማዘጋጀት።',
    ],
    source: 'በኑዛዜ የተዘጋጀ የጸሎት ማዕቀፍ',
    approval: 'authored',
    durationMinutes: 3,
  },
  {
    id: 'p-personal',
    title: 'የግል ጸሎት',
    category: 'personal',
    categoryLabel: 'የግል ጸሎት',
    summary: 'በራስህ ቃላት መጸለይ — ልብህ ያለውን በቀጥታ መግለጽ።',
    structure: ['ልብህ ያለውን በቀላል ቃላት ንገር።', 'ስሜትህን ሳትደብቅ አካፍል።', 'በትዕግስት ስማ።'],
    source: 'በኑዛዜ የተዘጋጀ መመሪያ',
    approval: 'authored',
    durationMinutes: 5,
  },
];

export interface Teaching {
  id: string;
  title: string;
  summary: string;
  body: string[];
  reference?: string;
  approval: ApprovalStatus;
  minutes: number;
}

export const TEACHINGS: Teaching[] = [
  {
    id: 't-confession',
    title: 'ኑዛዜና ንስሐ ምን ማለት ነው?',
    summary: 'የንስሐ ሥርዓት ትርጉምና የካህን ሚና — በአጭሩ።',
    body: [
      'ንስሐ ማለት ስህተትን በቅንነት መቀበልና ወደ ትክክለኛው መንገድ መመለስ ነው። ይህ የአንድ ጊዜ ክስተት ሳይሆን ቀጣይ የሕይወት አቅጣጫ ነው።',
      'በኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ቤተክርስቲያን ኑዛዜ በካህን ፊት የሚካሄድ ሥርዓት ነው። ካህኑ መመሪያ ይሰጣል፤ ፍርድ አይፈርድም።',
      'ኑዛዜ ለመግባት መዘጋጀት ማለት ስህተቶችን በማስታወስ፣ ዓላማን በመመርመርና ለመጠገን የሚቻልበትን እርምጃ በማቀድ ነው።',
      'ይህ መተግበሪያ የዝግጅት መሣሪያ ነው። የንስሐ ሥርዓቱን አይተካም።',
    ],
    approval: 'authored',
    minutes: 4,
  },
  {
    id: 't-fasting',
    title: 'የጾም ወቅቶችና ዓላማ',
    summary: 'ዋና የጾም ወቅቶችና የጾም መንፈሳዊ ዓላማ።',
    body: [
      'ቤተክርስቲያን በዓመቱ ውስጥ የተለያዩ የጾም ወቅቶችን ታከብራለች፤ ከእነዚህም ዓቢይ ጾም፣ ጾመ ነነዌ፣ ጾመ ድኅነት፣ ጾመ ሐዋርያትና ጾመ ፍልሰታ ይገኙባቸዋል። በየሳምንቱም ረቡዕና ዓርብ ይታወሳሉ።',
      'የጾም ዓላማ ምግብን መከልከል ብቻ ሳይሆን ልብን ማስተካከል፣ ጸሎትን ማጠናከርና ለሌሎች መስጠትን ማበረታታት ነው።',
      'የጾምን ዝርዝር ሥርዓት በተመለከተ ለካህንህ መጠየቅ ይመረጣል፤ ምክንያቱም ሁኔታዎች ሰው በሰው ይለያያሉ።',
      'የዚህ መተግበሪያ የጾም ቀናት መረጃ በስሌት የተገኘ ሲሆን ከቤተክርስቲያን የዘመን መርሐ ግብር ጋር መመሳከር ይኖርበታል።',
    ],
    approval: 'authored',
    minutes: 5,
  },
  {
    id: 't-prayer',
    title: 'ጸሎትን በቀጣይነት ማድረግ',
    summary: 'ትንሽና ቀጣይ ጸሎት ከትልቅና አልፎ አልፎ ከሚደረግ ጸሎት ይበልጣል።',
    body: [
      'ጸሎት በመጠን ሳይሆን በቀጣይነትና በልብ ተሳትፎ ይለካል። ትንሽ ጊዜ በየቀኑ መስጠት የተሻለ ነው።',
      'ለጸሎት የተወሰነ ቦታና ሰዓት መምረጥ ልማድን ያጠናክራል።',
      'ትኩረት ሲበተን መውቀስ አያስፈልግም፤ በአጭር ቃል ተመልሶ መቀጠል ይበቃል።',
      'ጸሎትን ከምስጋናና ከምጽዋት ጋር ማያያዝ ልብን ያሰፋል።',
    ],
    approval: 'authored',
    minutes: 4,
  },
  {
    id: 't-examination',
    title: 'ሕሊናን መመርመር',
    summary: 'ምርመራ ራስን ለመውቀስ ሳይሆን ራስን በእውነት ለማየት ነው።',
    body: [
      'ሕሊናን መመርመር በዕለት ተዕለት ሕይወት ውስጥ የሚደረግ ልማድ ነው። ዓላማው ራስን መውቀስ ሳይሆን ራስን በእውነት ማየትና መሻሻል ነው።',
      'ስሜት፣ ሐሳብና ድርጊት የተለያዩ ናቸው። ድንገተኛ ሐሳብ በራሱ ኃጢአት አይደለም፤ በፈቃድ የሚወሰነው ድርጊት ይመረመራል።',
      'ምርመራ ሲያልቅ የሚገኘው ውጤት ውጤት ሳይሆን የመነሻ ነጥብ ነው።',
      'በየቀኑ ሦስት ደቂቃ በዝምታ መመልከት በቂ ነው።',
    ],
    approval: 'authored',
    minutes: 3,
  },
  {
    id: 't-church-calendar',
    title: 'የቤተክርስቲያን ዘመን አቆጣጠር',
    summary: 'የኢትዮጵያ ዘመን አቆጣጠርና የቤተክርስቲያን በዓላት እንዴት እንደሚታዩ።',
    body: [
      'የኢትዮጵያ ዘመን አቆጣጠር 13 ወራት ያሉት ሲሆን ጳጉሜን የመጨረሻው ወር ነው።',
      'ተንቀሳቃሽ በዓላት (እንደ ፋሲካና ዕርገት) በፋሲካ ስሌት ላይ ተመስርተው ይወሰናሉ።',
      'የኑዛዜ ውስጥ ያሉት ቀኖች በስሌት የተገኙ ናቸው፤ ለትክክለኛው የዘመን መርሐ ግብር ከቤተክርስቲያንህ ማመሳከር ይመረጣል።',
    ],
    approval: 'authored',
    minutes: 3,
  },
];

export interface GlossaryTerm {
  term: string;
  translit: string;
  definition: string;
  tags: string[];
}

export const GLOSSARY: GlossaryTerm[] = [
  { term: 'ኑዛዜ', translit: 'Nuzaze', definition: 'በካህን ፊት ስህተትን የመናገርና መመሪያ የመቀበል ሥርዓት።', tags: ['ሥርዓት'] },
  { term: 'ንስሐ', translit: 'Niseha', definition: 'ስህተትን በቅንነት መቀበልና ወደ ትክክለኛው መንገድ መመለስ።', tags: ['መሠረታዊ'] },
  { term: 'ቃለ አባት', translit: 'Qale Abat', definition: 'የመንፈሳዊ አባት ወይም የካህን መመሪያ።', tags: ['ሥርዓት'] },
  { term: 'ሕሊና', translit: 'Hilina', definition: 'የውስጥ የሞራል ግንዛቤ፤ ራስን የመመርመር ችሎታ።', tags: ['መሠረታዊ'] },
  { term: 'ጾም', translit: 'Tsome', definition: 'ለመንፈሳዊ ዓላማ ከተወሰኑ ምግቦች መራቅና ጸሎትን ማጠናከር።', tags: ['ሥርዓት'] },
  { term: 'ምጽዋት', translit: 'Mitswat', definition: 'ለሚያስፈልገው ሰው የሚሰጥ ልባዊ እርዳታ።', tags: ['ተግባር'] },
  { term: 'ጸሎት', translit: 'Tsilot', definition: 'ከእግዚአብሔር ጋር የሚደረግ የልብ ንግግር።', tags: ['መሠረታዊ'] },
  { term: 'ቅዳሴ', translit: 'Qidase', definition: 'የቅዱስ ቁርባን ሥርዓት።', tags: ['ሥርዓት'] },
  { term: 'ቁርባን', translit: 'Qurban', definition: 'በቅዳሴ የሚቀርብ ቅዱስ ምሥጢር።', tags: ['ሥርዓት'] },
  { term: 'ጥምቀት', translit: 'Timket', definition: 'የክርስትና መግቢያ ምሥጢር፤ የጌታችን ጥምቀት በዓልም ይባላል።', tags: ['ምሥጢር', 'በዓል'] },
  { term: 'ምሥጢር', translit: 'Mister', definition: 'በቤተክርስቲያን ውስጥ የሚፈጸሙ ቅዱሳን ሥርዓቶች።', tags: ['ሥርዓት'] },
  { term: 'በዓል', translit: "Be'al", definition: 'የቤተክርስቲያን የመታሰቢያ ወይም የደስታ ቀን።', tags: ['በዓል'] },
  { term: 'ጳጉሜን', translit: 'Pagume', definition: 'የኢትዮጵያ ዘመን አቆጣጠር አሥራ ሦስተኛው ወር፤ 5 ወይም 6 ቀናት አሉት።', tags: ['ዘመን'] },
  { term: 'አጽዋማት', translit: 'Atswamat', definition: 'የጾም ወቅቶች።', tags: ['ሥርዓት'] },
  { term: 'ዓቢይ ጾም', translit: "Abiy Tsome", definition: 'ከፋሲካ በፊት የሚጾም የአርባ ስድስት ቀን ጾም።', tags: ['ሥርዓት'] },
  { term: 'ጾመ ሐዋርያት', translit: 'Tsome Hawaryat', definition: 'ከጰራቅሊጦስ በኋላ የሚጀመር የሐዋርያት ጾም።', tags: ['ሥርዓት'] },
  { term: 'ጾመ ፍልሰታ', translit: 'Tsome Filseta', definition: 'የእመቤታችንን ፍልሰት የሚቀድም ጾም።', tags: ['ሥርዓት'] },
  { term: 'ጾመ ነነዌ', translit: 'Tsome Nineweh', definition: 'የሦስት ቀን ጾም።', tags: ['ሥርዓት'] },
  { term: 'ጾመ ድኅነት', translit: 'Tsome Dihnet', definition: 'የልደት ዝግጅት ጾም።', tags: ['ሥርዓት'] },
  { term: 'ፋሲካ', translit: 'Fasika', definition: 'የጌታችን የኢየሱስ ክርስቶስ ትንሣኤ በዓል።', tags: ['በዓል'] },
  { term: 'ሆሳዕና', translit: 'Hosanna', definition: 'የጌታ ወደ ኢየሩሳሌም መግቢያ መታሰቢያ በዓል፤ ከፋሲካ ሰባት ቀን በፊት።', tags: ['በዓል'] },
  { term: 'ስቅለት', translit: 'Siklet', definition: 'የጌታችን ስቅለት መታሰቢያ።', tags: ['በዓል'] },
  { term: 'ዕርገት', translit: "Erget", definition: 'የጌታችን ዕርገት በዓል፤ ከትንሣኤ በኋላ በ39ኛው ቀን።', tags: ['በዓል'] },
  { term: 'ጰራቅሊጦስ', translit: 'Peraklitos', definition: 'የመንፈስ ቅዱስ መውረድ በዓል።', tags: ['በዓል'] },
  { term: 'መስቀል', translit: 'Meskel', definition: 'የመስቀል በዓል፤ በመስከረም 17 ይከበራል።', tags: ['በዓል'] },
  { term: 'ገና', translit: 'Genna', definition: 'የጌታችን ልደት በዓል፤ በታኅሣሥ 29 ይከበራል።', tags: ['በዓል'] },
  { term: 'ጥምቀት በዓል', translit: 'Timket', definition: 'የጌታችን ጥምቀት በዓል፤ በጥር 11 ይከበራል።', tags: ['በዓል'] },
  { term: 'እመቤታችን', translit: 'Emebetachin', definition: 'ቅድስት ድንግል ማርያም የምትባልበት አክባሪ ስም።', tags: ['መታሰቢያ'] },
  { term: 'ሰንበት', translit: 'Senbet', definition: 'የእረፍትና የአምልኮ ቀን፤ በኢትዮጵያ ኦርቶዶክስ ቤተክርስቲያን እሑድና ቅዳሜ ይከበራሉ።', tags: ['ዘመን'] },
  { term: 'ጸሎተ ምሕረት', translit: 'Tsilote Mihret', definition: 'የይቅርታና የምሕረት ጸሎት።', tags: ['ጸሎት'] },
  { term: 'ትሕትና', translit: 'Tihtina', definition: 'ራስን በእውነት ማየትና በእግዚአብሔር መተማመን።', tags: ['በጎ ልማድ'] },
];

export interface BibleBook {
  id: string;
  name: string;
  testament: 'old' | 'new' | 'deuterocanonical';
  chapters: number;
  section: string;
}

/** Book/chapter metadata only — no licensed text is bundled. */
export const BIBLE_BOOKS: BibleBook[] = [
  { id: 'gen', name: 'ኦሪት ዘፍጥረት', testament: 'old', chapters: 50, section: 'ኦሪት' },
  { id: 'exo', name: 'ኦሪት ዘጸአት', testament: 'old', chapters: 40, section: 'ኦሪት' },
  { id: 'lev', name: 'ኦሪት ዘሌዋውያን', testament: 'old', chapters: 27, section: 'ኦሪት' },
  { id: 'num', name: 'ኦሪት ዘኍልቍ', testament: 'old', chapters: 36, section: 'ኦሪት' },
  { id: 'deu', name: 'ኦሪት ዘዳግም', testament: 'old', chapters: 34, section: 'ኦሪት' },
  { id: 'jos', name: 'መጽሐፈ ኢያሱ', testament: 'old', chapters: 24, section: 'ታሪክ' },
  { id: 'jdg', name: 'መጽሐፈ መሳፍንት', testament: 'old', chapters: 21, section: 'ታሪክ' },
  { id: 'rut', name: 'መጽሐፈ ሩት', testament: 'old', chapters: 4, section: 'ታሪክ' },
  { id: 'sam1', name: 'መጽሐፈ ሳሙኤል ቀዳማዊ', testament: 'old', chapters: 31, section: 'ታሪክ' },
  { id: 'sam2', name: 'መጽሐፈ ሳሙኤል ካልዕ', testament: 'old', chapters: 24, section: 'ታሪክ' },
  { id: 'kgs1', name: 'መጽሐፈ ነገሥት ቀዳማዊ', testament: 'old', chapters: 22, section: 'ታሪክ' },
  { id: 'kgs2', name: 'መጽሐፈ ነገሥት ካልዕ', testament: 'old', chapters: 25, section: 'ታሪክ' },
  { id: 'chr1', name: 'መጽሐፈ ዜና መዋዕል ቀዳማዊ', testament: 'old', chapters: 29, section: 'ታሪክ' },
  { id: 'chr2', name: 'መጽሐፈ ዜና መዋዕል ካልዕ', testament: 'old', chapters: 36, section: 'ታሪክ' },
  { id: 'ezr', name: 'መጽሐፈ ዕዝራ', testament: 'old', chapters: 10, section: 'ታሪክ' },
  { id: 'neh', name: 'መጽሐፈ ነህምያ', testament: 'old', chapters: 13, section: 'ታሪክ' },
  { id: 'est', name: 'መጽሐፈ አስቴር', testament: 'old', chapters: 10, section: 'ታሪክ' },
  { id: 'job', name: 'መጽሐፈ ኢዮብ', testament: 'old', chapters: 42, section: 'ጥበብ' },
  { id: 'psa', name: 'መዝሙረ ዳዊት', testament: 'old', chapters: 150, section: 'ጥበብ' },
  { id: 'pro', name: 'መጽሐፈ ምሳሌ', testament: 'old', chapters: 31, section: 'ጥበብ' },
  { id: 'ecc', name: 'መጽሐፈ መክብብ', testament: 'old', chapters: 12, section: 'ጥበብ' },
  { id: 'sng', name: 'መኃልየ መኃልይ', testament: 'old', chapters: 8, section: 'ጥበብ' },
  { id: 'isa', name: 'ትንቢተ ኢሳይያስ', testament: 'old', chapters: 66, section: 'ትንቢት' },
  { id: 'jer', name: 'ትንቢተ ኤርምያስ', testament: 'old', chapters: 52, section: 'ትንቢት' },
  { id: 'lam', name: 'ሰቆቃወ ኤርምያስ', testament: 'old', chapters: 5, section: 'ትንቢት' },
  { id: 'ezk', name: 'ትንቢተ ሕዝቅኤል', testament: 'old', chapters: 48, section: 'ትንቢት' },
  { id: 'dan', name: 'ትንቢተ ዳንኤል', testament: 'old', chapters: 12, section: 'ትንቢት' },
  { id: 'hos', name: 'ትንቢተ ሆሴዕ', testament: 'old', chapters: 14, section: 'ትንቢት' },
  { id: 'jol', name: 'ትንቢተ ኢዮኤል', testament: 'old', chapters: 3, section: 'ትንቢት' },
  { id: 'amo', name: 'ትንቢተ አሞጽ', testament: 'old', chapters: 9, section: 'ትንቢት' },
  { id: 'oba', name: 'ትንቢተ አብድዩ', testament: 'old', chapters: 1, section: 'ትንቢት' },
  { id: 'jon', name: 'ትንቢተ ዮናስ', testament: 'old', chapters: 4, section: 'ትንቢት' },
  { id: 'mic', name: 'ትንቢተ ሚክያስ', testament: 'old', chapters: 7, section: 'ትንቢት' },
  { id: 'nah', name: 'ትንቢተ ናሆም', testament: 'old', chapters: 3, section: 'ትንቢት' },
  { id: 'hab', name: 'ትንቢተ ዕንባቆም', testament: 'old', chapters: 3, section: 'ትንቢት' },
  { id: 'zep', name: 'ትንቢተ ሶፎንያስ', testament: 'old', chapters: 3, section: 'ትንቢት' },
  { id: 'hag', name: 'ትንቢተ ሐጌ', testament: 'old', chapters: 2, section: 'ትንቢት' },
  { id: 'zec', name: 'ትንቢተ ዘካርያስ', testament: 'old', chapters: 14, section: 'ትንቢት' },
  { id: 'mal', name: 'ትንቢተ ሚልክያስ', testament: 'old', chapters: 4, section: 'ትንቢት' },
  { id: 'mat', name: 'ወንጌለ ማቴዎስ', testament: 'new', chapters: 28, section: 'ወንጌል' },
  { id: 'mrk', name: 'ወንጌለ ማርቆስ', testament: 'new', chapters: 16, section: 'ወንጌል' },
  { id: 'luk', name: 'ወንጌለ ሉቃስ', testament: 'new', chapters: 24, section: 'ወንጌል' },
  { id: 'jhn', name: 'ወንጌለ ዮሐንስ', testament: 'new', chapters: 21, section: 'ወንጌል' },
  { id: 'act', name: 'የሐዋርያት ሥራ', testament: 'new', chapters: 28, section: 'ታሪክ' },
  { id: 'rom', name: 'መልእክተ ጳውሎስ ወደ ሮሜ', testament: 'new', chapters: 16, section: 'መልእክት' },
  { id: 'cor1', name: 'መልእክተ ጳውሎስ ወደ ቆሮንቶስ ቀዳማዊ', testament: 'new', chapters: 16, section: 'መልእክት' },
  { id: 'cor2', name: 'መልእክተ ጳውሎስ ወደ ቆሮንቶስ ካልዕ', testament: 'new', chapters: 13, section: 'መልእክት' },
  { id: 'gal', name: 'መልእክተ ጳውሎስ ወደ ገላትያ', testament: 'new', chapters: 6, section: 'መልእክት' },
  { id: 'eph', name: 'መልእክተ ጳውሎስ ወደ ኤፌሶን', testament: 'new', chapters: 6, section: 'መልእክት' },
  { id: 'php', name: 'መልእክተ ጳውሎስ ወደ ፊልጵስዩስ', testament: 'new', chapters: 4, section: 'መልእክት' },
  { id: 'col', name: 'መልእክተ ጳውሎስ ወደ ቈላስይስ', testament: 'new', chapters: 4, section: 'መልእክት' },
  { id: 'th1', name: 'መልእክተ ጳውሎስ ወደ ተሰሎንቄ ቀዳማዊ', testament: 'new', chapters: 5, section: 'መልእክት' },
  { id: 'th2', name: 'መልእክተ ጳውሎስ ወደ ተሰሎንቄ ካልዕ', testament: 'new', chapters: 3, section: 'መልእክት' },
  { id: 'tim1', name: 'መልእክተ ጳውሎስ ወደ ጢሞቴዎስ ቀዳማዊ', testament: 'new', chapters: 6, section: 'መልእክት' },
  { id: 'tim2', name: 'መልእክተ ጳውሎስ ወደ ጢሞቴዎስ ካልዕ', testament: 'new', chapters: 4, section: 'መልእክት' },
  { id: 'tit', name: 'መልእክተ ጳውሎስ ወደ ቲቶ', testament: 'new', chapters: 3, section: 'መልእክት' },
  { id: 'phm', name: 'መልእክተ ጳውሎስ ወደ ፊልሞና', testament: 'new', chapters: 1, section: 'መልእክት' },
  { id: 'heb', name: 'መልእክት ወደ ዕብራውያን', testament: 'new', chapters: 13, section: 'መልእክት' },
  { id: 'jas', name: 'መልእክተ ያዕቆብ', testament: 'new', chapters: 5, section: 'መልእክት' },
  { id: 'pet1', name: 'መልእክተ ጴጥሮስ ቀዳማዊ', testament: 'new', chapters: 5, section: 'መልእክት' },
  { id: 'pet2', name: 'መልእክተ ጴጥሮስ ካልዕ', testament: 'new', chapters: 3, section: 'መልእክት' },
  { id: 'jn1', name: 'መልእክተ ዮሐንስ ቀዳማዊ', testament: 'new', chapters: 5, section: 'መልእክት' },
  { id: 'jn2', name: 'መልእክተ ዮሐንስ ካልዕ', testament: 'new', chapters: 1, section: 'መልእክት' },
  { id: 'jn3', name: 'መልእክተ ዮሐንስ ሣልሳዊ', testament: 'new', chapters: 1, section: 'መልእክት' },
  { id: 'jud', name: 'መልእክተ ይሁዳ', testament: 'new', chapters: 1, section: 'መልእክት' },
  { id: 'rev', name: 'ራእየ ዮሐንስ', testament: 'new', chapters: 22, section: 'ራእይ' },
];

export interface ReadingPlan {
  id: string;
  title: string;
  description: string;
  days: number;
  dailyMinutes: number;
  scope: string;
}

export const READING_PLANS: ReadingPlan[] = [
  {
    id: 'psalms-30',
    title: 'መዝሙረ ዳዊት በ30 ቀን',
    description: 'በየቀኑ አምስት መዝሙር። የጸሎትና የምስጋና ልማድን ለመገንባት።',
    days: 30,
    dailyMinutes: 12,
    scope: 'መዝሙረ ዳዊት (150 ምዕራፍ)',
  },
  {
    id: 'gospels-60',
    title: 'አራቱ ወንጌላት በ60 ቀን',
    description: 'የክርስቶስን ሕይወትና ትምህርት በቅደም ተከተል ማንበብ።',
    days: 60,
    dailyMinutes: 15,
    scope: 'ማቴዎስ፣ ማርቆስ፣ ሉቃስ፣ ዮሐንስ',
  },
  {
    id: 'wisdom-21',
    title: 'የጥበብ መጻሕፍት በ21 ቀን',
    description: 'ምሳሌ፣ መክብብና ኢዮብ ከጸሎት ጋር።',
    days: 21,
    dailyMinutes: 15,
    scope: 'ምሳሌ፣ መክብብ፣ ኢዮብ',
  },
  {
    id: 'epistles-45',
    title: 'የመልእክታት ንባብ በ45 ቀን',
    description: 'የሐዋርያትን መልእክታት በስርዓት ማንበብ።',
    days: 45,
    dailyMinutes: 15,
    scope: 'ከሮሜ እስከ ይሁዳ',
  },
];

export interface DailyReflection {
  id: string;
  title: string;
  body: string;
  prompt: string;
}

/** Authored reflections — no quotations, no saint attributions. */
export const DAILY_REFLECTIONS: DailyReflection[] = [
  { id: 'r01', title: 'ልብን ማየት', body: 'የዕለቱ መጀመሪያ ሦስት ደቂቃ ዝምታ ልብን ያሳርፋል። ሐሳብ ሲመጣ መውቀስ አያስፈልግም፤ መመልከት ብቻ።', prompt: 'ዛሬ ልቤ ምን ይፈልጋል?' },
  { id: 'r02', title: 'ትንሽ ተግባር', body: 'ትልቅ ነገርን መጠበቅ ብዙ መልካም ሥራን ያስተላልፋል። ዛሬ በእጅህ ያለውን ትንሽ ነገር አድርግ።', prompt: 'ዛሬ ማድረግ የምችለው ትንሽ መልካም ነገር ምን ይሆን?' },
  { id: 'r03', title: 'ምስጋና', body: 'ምስጋና ያለውን ነገር ማየት ያስችላል። ዛሬ ሦስት ነገሮችን በልብህ ቁጠር።', prompt: 'ዛሬ ላመሰግነው የምችለው ሦስት ነገር ምን ናቸው?' },
  { id: 'r04', title: 'ማዳመጥ', body: 'ማዳመጥ ፍቅርን የሚገልጽ ቀላል መንገድ ነው። ዛሬ አንድ ሰውን ሳትቆርጥ አዳምጥ።', prompt: 'ማንን በትኩረት ማዳመጥ አለብኝ?' },
  { id: 'r05', title: 'ይቅርታ', body: 'ይቅርታ ሌላውን ከእስር ማላቀቅ ብቻ ሳይሆን ራስንም ማላቀቅ ነው።', prompt: 'ዛሬ ይቅር ማለት የምችለው ማንን ነው?' },
  { id: 'r06', title: 'ቃልን መጠበቅ', body: 'ቃል ሲጠበቅ በሰዎች መካከል መተማመን ይጨምራል። ዛሬ የገባኸውን ቃል አስብ።', prompt: 'ያልተጠበቀ ቃል አለ?' },
  { id: 'r07', title: 'እረፍት', body: 'እረፍት ስህተት አይደለም። ሰውነትና ልብ ለመታደስ ጊዜ ያስፈልጋል።', prompt: 'ዛሬ ለእረፍት ምን ያህል ጊዜ መድቤያለሁ?' },
  { id: 'r08', title: 'ትሕትና', body: 'ትሕትና ራስን ማና ማዋረድ ሳይሆን ራስን በእውነት ማየት ነው።', prompt: 'ዛሬ ስለ ራሴ የተማርኩት ነገር ምን ይሆን?' },
  { id: 'r09', title: 'የሰው ስቃይ', body: 'በዙሪያህ ያለውን ሰው ችላ ማለት ቀላል ነው። ዛሬ አንድ ሰውን በትኩረት ተመልከት።', prompt: 'ዛሬ እርዳታ የሚፈልግ ሰው አለ?' },
  { id: 'r10', title: 'ቀጣይነት', body: 'ትንሽና ቀጣይ ልማድ ከትልቅና አልፎ አልፎ ከሚደረግ ይበልጣል።', prompt: 'ዛሬ የቀጠልኩት ትንሽ ልማድ ምን ይሆን?' },
  { id: 'r11', title: 'ዝምታ', body: 'ዝምታ ብዙ ጊዜ ከቃል የበለጠ ይናገራል። ዛሬ ለሦስት ደቂቃ ዝም በል።', prompt: 'በዝምታ ውስጥ ምን አየሁ?' },
  { id: 'r12', title: 'የዕለት ምርመራ', body: 'ቀኑን ማጠቃለል ነገን ቀላል ያደርገዋል። ሁለት ደቂቃ በቂ ነው።', prompt: 'ዛሬ ስለ ራሴ የተማርኩት ምን ይሆን?' },
  { id: 'r13', title: 'መስጠት', body: 'መስጠት የሚጀምረው ትንሽ ከሆነ ቀላል ነው።', prompt: 'ዛሬ ምን ማካፈል እችላለሁ?' },
  { id: 'r14', title: 'ተስፋ', body: 'ተስፋ ሁኔታዎችን መለወጥ ሳይችል አቅጣጫን ይለውጣል።', prompt: 'ዛሬ ተስፋ የምይዘው በምን ነው?' },
  { id: 'r15', title: 'የቤተሰብ ጊዜ', body: 'በቤት ውስጥ ያለ ጊዜ ትንሽ ሊመስል ይችላል፤ ግን ያከማቻል።', prompt: 'ዛሬ ለቤተሰቤ የሰጠሁት ጊዜ ስንት ነው?' },
  { id: 'r16', title: 'ሐሳብ', body: 'ሐሳብ በራሱ ኃጢአት አይደለም። የሚመጣውን መመልከትና በፈቃድ ላይ መወሰን ዋናው ነው።', prompt: 'ዛሬ በሐሳቤ ውስጥ ምን ተደጋገመ?' },
  { id: 'r17', title: 'ንስሐ', body: 'ንስሐ የአንድ ጊዜ ክስተት አይደለም፤ ቀጣይ አቅጣጫ ነው።', prompt: 'ዛሬ የቀየርኩት ትንሽ ነገር ምን ይሆን?' },
  { id: 'r18', title: 'ሰላም መፍጠር', body: 'ሰላም መፍጠር ብዙ ጊዜ ትዕግስትን ይጠይቃል።', prompt: 'ዛሬ ሰላም መፍጠር የምችልበት ጉዳይ ምን ይሆን?' },
  { id: 'r19', title: 'ጸሎትና ሥራ', body: 'ሥራን በጸሎት መጀመር ሥራውን ያቀድሳል።', prompt: 'ዛሬ ሥራዬን በጸሎት ጀመርኩት?' },
  { id: 'r20', title: 'ራስን መቀበል', body: 'ራስን መቀበል መሻሻልን ለመጀመር ያስፈልጋል።', prompt: 'ዛሬ ስለ ራሴ ምን መቀበል አለብኝ?' },
  { id: 'r21', title: 'ጥንቃቄ', body: 'ትኩረት በስልክ በቀላሉ ይበተናል። ዛሬ ለተወሰነ ጊዜ ስልክህን አርቅ።', prompt: 'ስልኬ ዛሬ ምን ያህል ጊዜ ወሰደ?' },
  { id: 'r22', title: 'አንድነት', body: 'ቤተክርስቲያን የጋራ ሕይወት ናት።', prompt: 'ዛሬ በማኅበረሰቤ ውስጥ ምን አስተዋጽኦ አደረግሁ?' },
  { id: 'r23', title: 'ትዕግስት', body: 'ትዕግስት በተደጋጋሚ ትንንሽ ውሳኔዎች ይገነባል።', prompt: 'ዛሬ ትዕግስት የሚጠይቅ ሁኔታ ምን ነበር?' },
  { id: 'r24', title: 'ትዝታ', body: 'ያለፈውን በሰላም ማየት አሁንን ያቀላል።', prompt: 'ዛሬ ስላለፈው ያሰብኩት በሰላም ነበር?' },
  { id: 'r25', title: 'ቅንነት', body: 'ቅንነት በሚመስሉ ትንንሽ ጉዳዮች ይታያል።', prompt: 'ዛሬ በትንሽ ጉዳይ ቅን ነበርኩ?' },
  { id: 'r26', title: 'ርህራሄ', body: 'ርህራሄ የሌላውን ቦታ መረዳት ነው።', prompt: 'ዛሬ የሌላውን ቦታ ለመረዳት ሞክሬያለሁ?' },
  { id: 'r27', title: 'ዕግብተኝነት', body: 'ያለህን ማየት የሌለህን መመኘትን ይቀንሳል።', prompt: 'ዛሬ ያለኝን አመሰገንኩ?' },
  { id: 'r28', title: 'ቃል', body: 'ቃል መጠበቅ ትንሽ ቢመስልም በሰዎች ሕይወት ትልቅ ተጽዕኖ አለው።', prompt: 'ዛሬ የተናገርኩት ቃል ጠብቄያለሁ?' },
  { id: 'r29', title: 'ማስጀመር', body: 'መጀመር ቀላል ነው፤ መቀጠል ነው ዋናው።', prompt: 'ዛሬ ምን ቀጠልኩ?' },
  { id: 'r30', title: 'ምስጋና በመጨረሻ', body: 'ቀኑን በምስጋና መዝጋት ትኩረትን ወደ መልካም ነገር ይመልሳል።', prompt: 'ዛሬ ምን አመሰገንኩ?' },
];

export function reflectionForDate(date: Date): DailyReflection {
  const index = Math.floor(date.getTime() / 86_400_000) % DAILY_REFLECTIONS.length;
  return DAILY_REFLECTIONS[index];
}

export function prayerCategoryLabel(category: PrayerEntry['category']): string {
  const found = PRAYERS.find((p) => p.category === category);
  return found?.categoryLabel ?? 'ጸሎት';
}
