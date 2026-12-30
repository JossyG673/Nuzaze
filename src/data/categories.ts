import type { Category } from './types';

/**
 * The fourteen examination categories.
 * Explanations are intentionally neutral: they describe an area for reflection,
 * never a verdict, and never a "sin score".
 */
export const CATEGORIES: Category[] = [
  {
    id: 'c01',
    order: 1,
    name: 'ከእግዚአብሔር ጋር ያለኝ ግንኙነት',
    nameEn: 'My relationship with God',
    description: 'እምነት፣ መተማመን፣ ምስጋናና የልብ ቅንነት።',
    area: 'relationship-with-god',
    explanation:
      'ግንኙነት በዕለት ተዕለት ኑሮ የሚታደስ ነው። የተጠራቀመ ርቀት ወይም ቸልተኝነት መኖሩን በትሕትና ማየት የመጀመሪያው እርምጃ ነው።',
    action: 'ለሚቀጥለው ሳምንት አንድ የተወሰነ የጸሎትና የምስጋና ሰዓት መድብ።',
  },
  {
    id: 'c02',
    order: 2,
    name: 'ጸሎትና አምልኮ',
    nameEn: 'Prayer and worship',
    description: 'የጸሎት ልማድ፣ ትኩረት፣ አክብሮትና የልብ ተሳትፎ።',
    area: 'prayer',
    explanation:
      'ጸሎት በመጠን ሳይሆን በታማኝነትና በልብ ተሳትፎ የሚለካ ነው። የተበተነ ሐሳብ ወይም የተጣደፈ ጸሎት ለማስተካከል የሚጋብዝ ምልክት ነው፣ የመኮነኛ መለኪያ አይደለም።',
    action: 'ጸሎትህን በአጭር ጊዜ ብትመድብም በትኩረት ለመጸለይ ሞክር።',
  },
  {
    id: 'c03',
    order: 3,
    name: 'ጾምና የቤተክርስቲያን ሥርዓት',
    nameEn: 'Fasting and church discipline',
    description: 'ጾም፣ በዓላት፣ የቤተክርስቲያን ሥርዓትና አክብሮት።',
    area: 'discipline',
    explanation:
      'ጾምና ሥርዓት ለመንፈሳዊ ነፃነት የሚረዱ መንገዶች ናቸው። ሥርዓቱን መጠበቅ ሲሳነው ወይም ዓላማውን መርሳት ሲፈጠር፣ በትሕትና መመርመር ይጠቅማል።',
    action: 'የሚቀጥለውን የጾም ቀን በጸሎትና በምጽዋት አያይዘው።',
  },
  {
    id: 'c04',
    order: 4,
    name: 'ቤተሰብና ወላጆች',
    nameEn: 'Family and parents',
    description: 'አክብሮት፣ እንክብካቤ፣ ትዕግስትና የቤት ውስጥ ሰላም።',
    area: 'family',
    explanation:
      'ቤተሰብ የመጀመሪያው የፍቅር ማዕድ ነው። በቅርብ ሰዎች ላይ የሚደርስ ጉዳት ብዙ ጊዜ በቀላሉ ይዘነጋል፤ በትኩረት መመርመር ግን ያከማቻል።',
    action: 'ዛሬ ለአንድ የቤተሰብ አባል ልባዊ ምስጋና ግለጽ።',
  },
  {
    id: 'c05',
    order: 5,
    name: 'ከሰዎች ጋር ያለኝ ግንኙነት',
    nameEn: 'Relationships with others',
    description: 'ትዕግስት፣ ቅንነት፣ ይቅርታና ሰላም።',
    area: 'neighbour',
    explanation:
      'በሌሎች ላይ የምናደርሰው ጉዳት ብዙ ጊዜ በትንሽ ነገር ይጀምራል። ግንኙነትን መጠገን የመንፈሳዊ ሕይወት ዋና አካል ነው።',
    action: 'ይቅርታ የሚጠይቅ ወይም ይቅር መሰጠት ያለበትን ሰው አስብና አንድ እርምጃ ውሰድ።',
  },
  {
    id: 'c06',
    order: 6,
    name: 'አንደበትና ንግግር',
    nameEn: 'Speech and the tongue',
    description: 'እውነት፣ ጸባሀ፣ ሐሜት፣ ቁጣና ቃል መጠበቅ።',
    area: 'speech',
    explanation:
      'ቃል ብዙ ጊዜ ከድርጊት ቀድሞ ይመጣል። ሐሜት፣ ስድብ ወይም ያልተጠበቀ ቃል በሌሎች ላይ የሚያሳድረውን ተጽዕኖ ማስተዋል ጠቃሚ ነው።',
    action: 'ከመናገርህ በፊት ሦስት ሰከንድ በመጠበቅ ቃልህን መርምር።',
  },
  {
    id: 'c07',
    order: 7,
    name: 'ሐሳብና የውስጥ ሕይወት',
    nameEn: 'Thoughts and inner life',
    description: 'ምኞት፣ ቅናት፣ ኩራት፣ ፍርሃትና የልብ ሰላም።',
    area: 'inner-life',
    explanation:
      'ሐሳብ በራሱ ኃጢአት አይደለም። የሚመጡ ሐሳቦችን መለየትና በፈቃድ ላይ የሚወስኑትን መመርመር ዋናው ነው። በዚህ ክፍል የሚገኙ ጥያቄዎች ሐሳብን ብቻ ሳይሆን የልብን አቅጣጫ ይመረምራሉ።',
    action: 'በቀኑ መጨረሻ ሦስት ደቂቃ ልብህን በዝምታ ተመልከት።',
  },
  {
    id: 'c08',
    order: 8,
    name: 'የግል ኃላፊነት',
    nameEn: 'Personal responsibility',
    description: 'ቃል መጠበቅ፣ ጊዜ፣ ትእዛዝና የግል ምርጫ።',
    area: 'responsibility',
    explanation:
      'ቃልን መጠበቅና ኃላፊነትን መወጣት የታመነ ሰው ምልክት ነው። ያልተወጡ ኃላፊነቶች ብዙ ጊዜ በቀላሉ ይዘነጋሉ።',
    action: 'ያልተወጣ አንድ ቃል ወይም ኃላፊነት ዛሬ አስተካክል።',
  },
  {
    id: 'c09',
    order: 9,
    name: 'ትምህርትና ሥራ',
    nameEn: 'Study and work',
    description: 'ትጋት፣ ታማኝነት፣ ፍትሐዊነትና ሥራን ማክበር።',
    area: 'work',
    explanation:
      'ሥራ የጸሎት ቀጣይ አካል ነው። ታማኝነት፣ ጊዜን ማክበርና ፍትሐዊነት በሥራ ቦታ የሚታዩ የእምነት ምልክቶች ናቸው።',
    action: 'ዛሬ ሥራህን በሚገባ አከናውን፤ ጊዜን አክብር።',
  },
  {
    id: 'c10',
    order: 10,
    name: 'ገንዘብና ሀብት',
    nameEn: 'Money and possessions',
    description: 'ቅንነት፣ ምጽዋት፣ ዕዳና ስግብግብነት።',
    area: 'wealth',
    explanation:
      'ገንዘብ መሣሪያ ነው፣ ጌታ አይደለም። በገንዘብ አያያዝ፣ በዕዳና በምጽዋት ረገድ ቅንነትን መመርመር ይጠቅማል።',
    action: 'ከገቢህ ትንሽ ክፍል ለምጽዋት መድብ።',
  },
  {
    id: 'c11',
    order: 11,
    name: 'ዲጂታል ሕይወት',
    nameEn: 'Digital life',
    description: 'ስልክ፣ ማኅበራዊ ሚዲያ፣ ጊዜና የውሸት መረጃ።',
    area: 'digital',
    explanation:
      'የዲጂታል ሕይወት ጊዜን፣ ትኩረትንና ግንኙነትን ይወስዳል። በመስመር ላይ የምናደርገው ነገር በእውነተኛ ሕይወት ላይ ተጽዕኖ አለው።',
    action: 'ዛሬ ለተወሰነ ጊዜ ስልክህን ከዓይንህ አርቅ።',
  },
  {
    id: 'c12',
    order: 12,
    name: 'ቤተክርስቲያንና ማኅበረሰብ',
    nameEn: 'Church and community',
    description: 'አንድነት፣ አገልግሎት፣ አስተዋጽኦና ኃላፊነት።',
    area: 'community',
    explanation:
      'ቤተክርስቲያን የጋራ ሕይወት ናት። በማኅበረሰብ ውስጥ ያለው ተሳትፎ፣ አስተዋጽኦና አንድነት የእምነት መገለጫ ነው።',
    action: 'በሚቀጥለው ሳምንት ለቤተክርስቲያንህ ወይም ማኅበረሰብህ አንድ አገልግሎት ስጥ።',
  },
  {
    id: 'c13',
    order: 13,
    name: 'ፍቅር፣ ምሕረትና መልካም ሥራ',
    nameEn: 'Love, mercy and good works',
    description: 'መስጠት፣ መርዳት፣ ይቅር ማለትና ርህራሄ።',
    area: 'charity',
    explanation:
      'ፍቅር በተግባር የሚታወቅ ነው። እድል ሲፈጠር ችላ ማለት፣ ወይም ምሕረትን ማጣት፣ በዚህ ክፍል የሚመረመር ጉዳይ ነው።',
    action: 'ዛሬ ለሚያስፈልገው ሰው አንድ ትንሽ ተግባራዊ እርዳታ አድርግ።',
  },
  {
    id: 'c14',
    order: 14,
    name: 'የግል መንፈሳዊ እድገት',
    nameEn: 'Personal spiritual growth',
    description: 'ትሕትና፣ ትዕግስት፣ ተስፋና ቀጣይነት።',
    area: 'growth',
    explanation:
      'መንፈሳዊ እድገት በደረጃ የሚለካ አይደለም። የሚመረመረው አቅጣጫ፣ ቀጣይነትና ፍላጎት ነው።',
    action: 'ለዚህ ወር አንድ ትንሽ፣ ተጨባጭ የመንፈሳዊ ግብ አቀምጥ።',
  },
];

export const CATEGORY_BY_ID = new Map(CATEGORIES.map((c) => [c.id, c]));
