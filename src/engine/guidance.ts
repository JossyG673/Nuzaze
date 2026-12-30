/**
 * NUZAZE — Scenario guidance.
 *
 * Short, concrete, non-judgemental next steps attached to an analysed item.
 * Written to be safe in any pastoral situation: nothing here declares
 * forgiveness, assigns penance or replaces a priest.
 */

import type { Question } from '../data/types';
import type { ConcernLevel } from './analysis';

const BY_AREA: Record<string, Record<ConcernLevel, string>> = {
  'relationship-with-god': {
    reflection: 'ስሜትና ሐሳብ ብቻ ሊሆኑ ይችላሉ። ልብህን በዝምታ መመልከት ብቻ ይበቃል።',
    attention: 'ለሚቀጥለው ሳምንት አንድ አጭር የምስጋና ጊዜ መድብ።',
    concern: 'በቀጣይ ቃለ አባትህ ወይም ካህንህ ጋር ስለዚህ ጉዳይ መነጋገር ይጠቅማል።',
    open: 'መልስ ለመስጠት ጫና የለብህም። ሲመችህ ተመለስ።',
  },
  prayer: {
    reflection: 'የተበተነ ሐሳብ የተለመደ ነው፤ በአጭር ጸሎት ተመለስ።',
    attention: 'ጸሎትህን በትንሽ ጊዜ ጀምሮ በቀጣይነት ጠብቅ።',
    concern: 'የጸሎት ሰዓትን በቀን መዝገብህ ላይ አስተካክል፤ ስለ ተጨማሪ መመሪያ ካህንህን ጠይቅ።',
    open: 'በፈለግህ ጊዜ ተመልሰህ መጠየቅ ትችላለህ።',
  },
  discipline: {
    reflection: 'ሥርዓትን መረዳት ራሱ ግንዛቤ ነው።',
    attention: 'የሚቀጥለውን የጾም ቀን በጸሎትና በምጽዋት አያይዘው።',
    concern: 'ስለ ጾምና ሥርዓት ጉዳይ ለካህን ጥያቄ አዘጋጅ።',
    open: 'ስለ ሥርዓቱ መጠየቅ ግዴታ አይደለም።',
  },
  family: {
    reflection: 'በቤተሰብ ውስጥ ያለው ጉዳይ ብዙ ጊዜ ከተሳሳተ መግባባት ይመጣል።',
    attention: 'ዛሬ ለአንድ የቤተሰብ አባል ልባዊ ምስጋና ግለጽ።',
    concern: 'ይቅርታ መጠየቅ ወይም ማስታረቅ ሊቻል ይችል ይሆን? በጸሎት ተመካከር።',
    open: 'ቤተሰብን በጸሎት ማስታወስም በቂ ነው።',
  },
  neighbour: {
    reflection: 'ግንኙነትን መመርመር ራሱ ፍቅር ነው።',
    attention: 'የተጎዳውን ሰው በጸሎት አስታውስ፤ ተገቢ ሆኖ ከተረዳህ ይቅርታ ጠይቅ።',
    concern: 'ግንኙነትን መጠገን የሚቻልበትን አንድ እርምጃ አቅድ።',
    open: 'መልስ ለመስጠት ጫና የለብህም።',
  },
  speech: {
    reflection: 'ቃልን መጠንቀቅ የሚቻል ነው።',
    attention: 'ከመናገርህ በፊት ሦስት ሰከንድ በመጠበቅ ቃልህን መርምር።',
    concern: 'የተናገርከው ጉዳት ካስከተለ በተገቢው መንገድ ማስተካከልን አስብ።',
    open: 'ዝምታም መልስ ነው።',
  },
  'inner-life': {
    reflection: 'ሐሳብ በራሱ ኃጢአት አይደለም። የልብ አቅጣጫ ይመረመራል።',
    attention: 'በቀኑ መጨረሻ ሦስት ደቂቃ ልብህን በዝምታ ተመልከት።',
    concern: 'የሚደጋገሙ ሐሳቦችን ለካህን በመንገር መመሪያ ጠይቅ።',
    open: 'ሐሳብህን መግለጽ ግዴታ አይደለም።',
  },
  responsibility: {
    reflection: 'ራስን ማወቅ መጀመሪያ ነው።',
    attention: 'ያልተወጣ አንድ ቃል ዛሬ አስተካክል።',
    concern: 'ያልተወጡ ኃላፊነቶችን በዝርዝር አዘጋጅና አንዱን ጀምር።',
    open: 'በፈለግህ ጊዜ መመለስ ትችላለህ።',
  },
  work: {
    reflection: 'ሥራ የጸሎት ቀጣይ አካል ነው።',
    attention: 'ዛሬ ሥራህን በሚገባ አከናውን፤ ጊዜን አክብር።',
    concern: 'በሥራ ላይ ያለውን ጉዳይ ከካህን ጋር በመመካከር አቅጣጫ ፈልግ።',
    open: 'መልስ ለመስጠት ጫና የለብህም።',
  },
  wealth: {
    reflection: 'ገንዘብ መሣሪያ ነው።',
    attention: 'ከገቢህ ትንሽ ክፍል ለምጽዋት መድብ።',
    concern: 'ያልተከፈለ ዕዳ ወይም ያልተመለሰ ንብረት ካለ ለማስተካከል እቅድ አውጣ።',
    open: 'የገንዘብ ጉዳይ በዝምታም ሊመረመር ይችላል።',
  },
  digital: {
    reflection: 'ትኩረትን መጠበቅ ይቻላል።',
    attention: 'ዛሬ የስልክ ጊዜህን ገድብ።',
    concern: 'በመስመር ላይ የተፈጸመን ጉዳት ለማስተካከል ተገቢውን እርምጃ አስብ።',
    open: 'መልስ ለመስጠት ጫና የለብህም።',
  },
  community: {
    reflection: 'ቤተክርስቲያን የጋራ ሕይወት ናት።',
    attention: 'በሚቀጥለው ሳምንት ለቤተክርስቲያንህ አንድ አገልግሎት ስጥ።',
    concern: 'በማኅበረሰብ ውስጥ ያለውን ግጭት ለመፍታት ካህንን አማክር።',
    open: 'በፈለግህ ጊዜ መመለስ ትችላለህ።',
  },
  charity: {
    reflection: 'ፍቅር በተግባር ይታያል።',
    attention: 'ዛሬ ለሚያስፈልገው ሰው አንድ ትንሽ ተግባራዊ እርዳታ አድርግ።',
    concern: 'ችላ የተባለውን ሰው ለማገዝ አንድ ተጨባጭ እርምጃ ውሰድ።',
    open: 'መርዳት በሚቻልበት ጊዜ መጀመር ይቻላል።',
  },
  growth: {
    reflection: 'እድገት በደረጃ አይለካም፤ በአቅጣጫ ይታያል።',
    attention: 'ለዚህ ወር አንድ ትንሽ ግብ አቀምጥ።',
    concern: 'ስለ መንፈሳዊ እድገትህ ካህንህን አማክር።',
    open: 'በፈለግህ ጊዜ መመለስ ትችላለህ።',
  },
};

export function scenarioGuidance(
  question: Question,
  level: ConcernLevel,
  area?: string,
): string | undefined {
  if (question.sensitive) {
    return 'ይህ ጉዳይ ስሜታዊ ሊሆን ይችላል። ማስታወስ ወይም መግለጽ ግዴታ አይደለም፤ በፈለግከው ጊዜ ብቻ ተመለከት።';
  }
  const key = area ?? '';
  const table = BY_AREA[key];
  return table?.[level];
}
