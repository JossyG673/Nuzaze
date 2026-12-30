/**
 * NUZAZE — Mode-specific examination banks.
 *
 * • Ten Commandments (ዘጸአት 20)
 * • Beatitudes (ማቴዎስ 5)
 * • Sins of omission
 * • Life timeline
 *
 * Explanations are authored summaries — they cite chapter and verse for the
 * scriptural basis but deliberately do not reproduce quoted text, so no
 * quotation can be misattributed. REVIEW STATUS: awaiting EOTC clergy review.
 */

import { followUpsFor, type FollowUpKind, type Question } from './types';

type Flags = { priest?: boolean; sensitive?: boolean; detail?: string; action?: string };
type Def = [text: string, reflection: string, fu?: FollowUpKind[], flags?: Flags];

export interface Commandment {
  id: string;
  number: number;
  title: string;
  reference: string;
  explanation: string;
  questions: Def[];
}

export const COMMANDMENTS: Commandment[] = [
  {
    id: 'cmd01',
    number: 1,
    title: 'ሌሎች አማልክት ከእኔ በፊት አይኑሩህ።',
    reference: 'ዘጸአት 20፥3',
    explanation:
      'ይህ ትእዛዝ ስለ ቅድሚያ ነው። እግዚአብሔር በሕይወት ውስጥ የመጀመሪያ ቦታ ሊኖረው ይገባል፤ ይህም ሌሎች ነገሮች ሙሉ በሙሉ መጥፋት ማለት ሳይሆን ትክክለኛ ቅደም ተከተል ማለት ነው።',
    questions: [
      ['ከእግዚአብሔር በፊት ሌላ ነገር ቅድሚያ ሰጥተሃል?', 'ቅድሚያን መመርመር።', ['context', 'intent']],
      ['በሌላ መንፈሳዊ መንገድ ወይም በሽምቅ ኃይል ተማምነሃል?', 'እምነትን መጠበቅ።', ['context'], { priest: true, sensitive: true }],
      ['ስልጣንን፣ ገንዘብን ወይም ስምን እንደ መጨረሻ ግብ አድርገሃል?', 'ግብን መመርመር።', ['intent']],
      ['በሕይወትህ ውስጥ እግዚአብሔርን ቀዳሚ ለማድረግ ጥረት አድርገሃል?', 'ትንሽ ጥረትም ይቆጠራል።', ['frequency']],
    ],
  },
  {
    id: 'cmd02',
    number: 2,
    title: 'ጣዖትን አታድርግ፤ አታምልክ።',
    reference: 'ዘጸአት 20፥4-6',
    explanation:
      'ጣዖት በቃሉ ጥብቅ ትርጉም ብቻ ሳይሆን ማንኛውም ነገር የልብን ቦታ ሲይዝ ነው። ይህን ትእዛዝ ስንመረምር ልብን የሚይዙ ነገሮችን በትሕትና እናያለን።',
    questions: [
      ['ልብህን ከእግዚአብሔር ያርቀው ነገር አለ?', 'ልብን የሚይዝ ነገርን መለየት።', ['context']],
      ['ለራስህ የሠራህውን ምስል ወይም ነገር አምልከሃል?', 'ምስልን ከመሣሪያነት ማለፍ።', ['context'], { priest: true }],
      ['የራስህን ምስል ወይም ስም ለማስፋፋት ከመጠን በላይ ሠርተሃል?', 'ምስልን መመርመር።', ['intent']],
      ['በሕይወትህ ውስጥ ቅዱስ የሆነውን ነገር አክብረሃል?', 'አክብሮትን መለማመድ።', ['frequency']],
    ],
  },
  {
    id: 'cmd03',
    number: 3,
    title: 'የእግዚአብሔርን ስም በከንቱ አትጥራ።',
    reference: 'ዘጸአት 20፥7',
    explanation:
      'ስም ማክበር ስለ ቃል ክብደት ነው። ይህ ትእዛዝ ስለ አንደበት፣ ስለ መሐላና ስለ ገባንበት ቃል ታማኝነት ያስተምራል።',
    questions: [
      ['የእግዚአብሔርን ስም በቀላል አውድ ተጠቅመሃል?', 'ስሙን በአክብሮት መጥራት።', ['frequency']],
      ['ያለ አስፈላጊነት መሐላ ፈጽመሃል?', 'መሐላን መጠንቀቅ።', ['consequence']],
      ['የገባህን ቃል ጠብቀሃል?', 'ቃልን መጠበቅ።', ['frequency']],
      ['በንግግርህ ቅዱስ የሆነውን ነገር ቀልድ አድርገሃል?', 'ክብርን መጠበቅ።', ['frequency']],
    ],
  },
  {
    id: 'cmd04',
    number: 4,
    title: 'የሰንበትን ቀን ቀድስ።',
    reference: 'ዘጸአት 20፥8-11',
    explanation:
      'በኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ቤተክርስቲያን እሑድና ቅዳሜ (ሰንበት) በተለይ የሚከበሩ የእረፍትና የአምልኮ ቀናት ናቸው። ቀኑን ለጸሎት፣ ለእረፍትና ለጋራ ሕይወት መስጠት ይጠበቃል።',
    questions: [
      ['የሰንበትን ቀን ለአምልኮና ለእረፍት መድበሃል?', 'ቀኑን መቀደስ።', ['frequency'], {}],
      ['በሰንበት ቀን ሥራ ሠርተሃል?', 'ቀኑን ከሥራ መለየት።', ['frequency', 'context'], { action: 'የሚቀጥለውን ሰንበት ለጸሎት መድብ።' }],
      ['በቤተክርስቲያን ተገኝተሃል?', 'መሰብሰብን መለማመድ።', ['frequency']],
      ['ቀኑን ለቤተሰብህ ሰጥተሃል?', 'የጋራ ጊዜ ስጦታ ነው።', ['frequency']],
    ],
  },
  {
    id: 'cmd05',
    number: 5,
    title: 'አባትህንና እናትህን አክብር።',
    reference: 'ዘጸአት 20፥12',
    explanation:
      'አክብሮት በቃል ብቻ ሳይሆን በእንክብካቤ፣ በመከባበርና በመገኘት የሚታይ ነው። ይህ ትእዛዝ ስለ ቤተሰብ ግንኙነት ሁሉ መሠረት አለው።',
    questions: [
      ['ወላጆችህን በቃል አከብረሃል?', 'በቃል የሚገለጽ አክብሮት።', ['frequency']],
      ['በእንክብካቤና በመገኘት አከብረሃል?', 'ተግባራዊ አክብሮት።', ['frequency']],
      ['ለወላጆችህ የሚያስፈልገውን ድጋፍ ችላ ብለሃል?', 'እንክብካቤን መስጠት።', ['frequency'], { priest: true }],
      ['ወላጆችህን በቁጣ ተናግረሃል?', 'ቃልን መጠበቅ።', ['consequence', 'intent'], { priest: true }],
    ],
  },
  {
    id: 'cmd06',
    number: 6,
    title: 'አትግደል።',
    reference: 'ዘጸአት 20፥13',
    explanation:
      'ይህ ትእዛዝ ስለ ሕይወት ክብርና ስለ ቁጣ አያያዝ ነው። ቁጣ፣ ጥላቻና ልብን የሚያጠቁ ስሜቶች ወደ ጉዳት እንዳይመሩ መመርመር ይጠቅማል።',
    questions: [
      ['ሰውን በአካል ጎድተሃል?', 'ጉዳትን መቀበልና መፍታት።', ['consequence', 'intent'], { priest: true, sensitive: true }],
      ['በቁጣህ ሌላውን አስፈራርተሃል?', 'ቁጣን መምራት።', ['frequency'], { priest: true }],
      ['ሰውን በሐሳብህ ጠልተሃል?', 'ጥላቻን መመርመር።', ['intent', 'context'], { priest: true }],
      ['ግጭትን በሰላም ለመፍታት ሞክረሃል?', 'ሰላምን መለማመድ።', ['context']],
    ],
  },
  {
    id: 'cmd07',
    number: 7,
    title: 'አታመንዝር።',
    reference: 'ዘጸአት 20፥14',
    explanation:
      'ይህ ትእዛዝ ስለ ታማኝነት፣ ስለ ንጽሕናና ስለ ሌሎች ክብር ነው። ሐሳብ፣ ንግግርና ድርጊት በአንድ መስመር ላይ ይመረመራሉ፤ ድንገተኛ ሐሳብ በራሱ ኃጢአት አይደለም።',
    questions: [
      ['በጋብቻ ወይም በግንኙነት ታማኝነትን ጠብቀሃል?', 'ታማኝነትን መመርመር።', ['context'], { priest: true, sensitive: true }],
      ['ሌሎችን በፍቅር ስም ተጠቅመሃል?', 'ሰውን እንደ መሣሪያ አለመመልከት።', ['intent', 'consequence'], { priest: true, sensitive: true }],
      ['ያልተገባ ይዘትን በስልክ ተመልክተሃል?', 'ንጽሕናን መጠበቅ።', ['frequency'], { priest: true, sensitive: true }],
      ['የሌሎችን ክብር በንግግር ጠብቀሃል?', 'ክብርን መጠበቅ።', ['frequency']],
    ],
  },
  {
    id: 'cmd08',
    number: 8,
    title: 'አትስረቅ።',
    reference: 'ዘጸአት 20፥15',
    explanation:
      'ስርቆት ከቁሳዊ ነገር በላይ ነው፤ የሰውን ጊዜ፣ ጥረትና እድል መውሰድም ያካትታል። ቅንነት በትንሽ ነገር ይመረመራል።',
    questions: [
      ['የመራራህን ንብረት አልመለስክም?', 'መመለስ የግዴታ እርምጃ ነው።', ['consequence'], { priest: true }],
      ['በሥራ ወይም በትምህርት ላይ ተንኮል ፈጽመሃል?', 'ቅንነትን መለማመድ።', ['intent'], { priest: true }],
      ['የሌሎችን ጊዜ ወይም ጥረት በከንቱ ተጠቅመሃል?', 'ጊዜን ማክበር።', ['frequency']],
      ['የተመለሰ ነገር ለማድረግ እርምጃ ወስደሃል?', 'መመለስን ማቀድ።', ['context']],
    ],
  },
  {
    id: 'cmd09',
    number: 9,
    title: 'በሐሰት አትመስክር።',
    reference: 'ዘጸአት 20፥16',
    explanation:
      'ስለ ሌላ ሰው የምንናገረው ቃል በሕይወታቸው ላይ ትልቅ ተጽዕኖ አለው። እውነት መናገርና ሐሜትን ማስወገድ የዚህ ትእዛዝ ዋና ክፍል ነው።',
    questions: [
      ['ስለ ሌላ ሰው ሐሰት ተናግረሃል?', 'እውነትን መናገር።', ['consequence', 'intent'], { priest: true }],
      ['ሐሜትን አሰራጭተሃል?', 'ሐሜትን ማስወገድ።', ['relationship'], { priest: true }],
      ['ያልተረጋገጠ መረጃ አጋርተሃል?', 'ማረጋገጥን መለማመድ።', ['frequency']],
      ['ስለ ራስህ ስህተት በእውነት ተናግረሃል?', 'እውነትን መቀበል።', ['context']],
    ],
  },
  {
    id: 'cmd10',
    number: 10,
    title: 'የባልደረባህን ንብረት አትመኝ።',
    reference: 'ዘጸአት 20፥17',
    explanation:
      'መመኘት ስለ ልብ አቅጣጫ ነው። የሌሎችን ሕይወት ማየት ራስን ከማነጻጸርና ካለመዕገብ ሊያርቅ ይገባል።',
    questions: [
      ['የሌሎችን ሀብት በምኞት ተመልክተሃል?', 'ዕግብተኝነትን መለማመድ።', ['intent']],
      ['ያለህን ነገር አመስግነሃል?', 'ምስጋናን መለማመድ።', ['frequency']],
      ['ራስህን ከሌሎች ጋር በማነጻጸር ተጨንቀሃል?', 'ማነጻጸርን መቀነስ።', ['frequency']],
      ['የሌሎችን ስኬት በደስታ ተቀብለሃል?', 'ለሌሎች መደሰት።', ['context']],
    ],
  },
];

export interface Beatitude {
  id: string;
  title: string;
  virtue: string;
  reference: string;
  explanation: string;
  questions: Def[];
}

export const BEATITUDES: Beatitude[] = [
  {
    id: 'bt01',
    title: 'በመንፈስ ድሆች',
    virtue: 'ትሕትና',
    reference: 'ማቴዎስ 5፥3',
    explanation:
      'በመንፈስ ድሆች መሆን ማለት ራስን ሳይቻል እግዚአብሔርን መተማመን ነው። እውነተኛ ትሕትና ራስን ማዋረድ ሳይሆን ራስን በእውነት ማየት ነው።',
    questions: [
      ['በራስህ ኃይል ብቻ መቆም ሞክረሃል?', 'መተማመንን ማካፈል።', ['context']],
      ['ስለ ስኬትህ በኩራት ተናግረሃል?', 'ስኬትን በትሕትና መቀበል።', ['intent']],
      ['እርዳታ ለመጠየቅ ተቸግረሃል?', 'እርዳታ መጠየቅን መለማመድ።', ['frequency']],
    ],
  },
  {
    id: 'bt02',
    title: 'የሚያዝኑ',
    virtue: 'የልብ ራህርሃነት',
    reference: 'ማቴዎስ 5፥4',
    explanation:
      'ማዘን ስለ ስህተትና ስለ ሌሎች ስቃይ የሚመጣ ልባዊ ስሜት ነው። ልብን ደንዝዞ ከመቀጠል ይልቅ መረዳትን ያመጣል።',
    questions: [
      ['በስህተትህ ልብህ አዝኗል?', 'ልባዊ ስሜትን መቀበል።', ['context'], { sensitive: true }],
      ['የሌሎችን ስቃይ ተረድተሃል?', 'ርህራሄን መለማመድ።', ['context']],
      ['ስሜትህን ደብቀሃል?', 'ስሜትን መግለጽ።', ['frequency'], { sensitive: true }],
    ],
  },
  {
    id: 'bt03',
    title: 'ቸሮች (የዋሆች)',
    virtue: 'የዋህነት',
    reference: 'ማቴዎስ 5፥5',
    explanation:
      'የዋህነት ድክመት አይደለም፤ ቁጣን በትዕግስት የመምራት ኃይል ነው።',
    questions: [
      ['በቁጣ ጊዜ ራስህን መግዛት ችለሃል?', 'ራስን መግዛት።', ['context']],
      ['ለሌሎች በየዋህነት ተናግረሃል?', 'የዋህነትን መለማመድ።', ['frequency']],
      ['መብትህን በትዕግስት አስከብረሃል?', 'ትዕግስትን መለማመድ።', ['context']],
    ],
  },
  {
    id: 'bt04',
    title: 'ጽድቅን የሚራቡና የሚጠሙ',
    virtue: 'ጽድቅ',
    reference: 'ማቴዎስ 5፥6',
    explanation:
      'ጽድቅን መሻት ትክክለኛ የሆነውን ነገር ማድረግ ማለት ነው፤ በትንሽም በትልቅም ጉዳይ።',
    questions: [
      ['ትክክለኛውን ነገር ለማድረግ ተግባራዊ ጥረት አድርገሃል?', 'ጽድቅን መለማመድ።', ['frequency']],
      ['ኢ-ፍትሐዊነት ሲፈጸም ዝም ብለሃል?', 'ዝምታን መመርመር።', ['context'], { priest: true }],
      ['በሥራህ ቅን ሆነሃል?', 'ቅንነትን መለማመድ።', ['consequence']],
    ],
  },
  {
    id: 'bt05',
    title: 'ምሕረት የሚያደርጉ',
    virtue: 'ምሕረት',
    reference: 'ማቴዎስ 5፥7',
    explanation:
      'ምሕረት ማድረግ በሌሎች ላይ ቸርነትን መግለጽ ነው፣ በተለይ ለማይችሉ ሰዎች።',
    questions: [
      ['ለተቸገረ ሰው ምሕረት አድርገሃል?', 'ምሕረትን መለማመድ።', ['frequency']],
      ['ይቅርታ ለመስጠት ፈቅደሃል?', 'ይቅርታን መለማመድ።', ['context'], { priest: true }],
      ['ለሌሎች ጊዜህን ሰጥተሃል?', 'ጊዜን መስጠት።', ['frequency']],
    ],
  },
  {
    id: 'bt06',
    title: 'ልባቸው ንጹሕ',
    virtue: 'የልብ ንጽሕና',
    reference: 'ማቴዎስ 5፥8',
    explanation:
      'የልብ ንጽሕና ስለ ሐሳብ፣ ስለ ምኞትና ስለ ውስጣዊ ቅንነት ነው። ድንገተኛ ሐሳብ በራሱ ኃጢአት አይደለም፤ የልብ አቅጣጫ ይመረመራል።',
    questions: [
      ['ሐሳብህን በትኩረት ተከታትለሃል?', 'ሐሳብን መለየት።', ['frequency']],
      ['ያልተገባ ምኞትን አሳድገሃል?', 'ምኞትን መምራት።', ['intent'], { priest: true, sensitive: true }],
      ['ልብህን በጸሎት አጽድተሃል?', 'ልብን ማጽዳት።', ['frequency']],
    ],
  },
  {
    id: 'bt07',
    title: 'ሰላም የሚያደርጉ',
    virtue: 'ሰላም መፍጠር',
    reference: 'ማቴዎስ 5፥9',
    explanation:
      'ሰላም መፍጠር በተጨባጭ ግንኙነት ውስጥ ማስታረቅን ያካትታል። ይህ ድካም የሚጠይቅ ቢሆንም የተባረከ ተግባር ነው።',
    questions: [
      ['በሁለት ሰዎች መካከል ሰላም ፈጥረሃል?', 'ማስታረቅን መለማመድ።', ['context']],
      ['ግጭትን አስከብደሃል?', 'ግጭትን ማቃለል።', ['consequence']],
      ['ለቤተሰብህ ሰላም ፈጥረሃል?', 'በቤት ውስጥ ሰላም።', ['frequency']],
    ],
  },
  {
    id: 'bt08',
    title: 'ስለ ጽድቅ የሚሰደዱ',
    virtue: 'ጽናት',
    reference: 'ማቴዎስ 5፥10',
    explanation:
      'ጽናት በትክክለኛው ነገር ላይ መቆምን ያመለክታል፤ ተቃውሞ ሲያጋጥምም በትዕግስት መቀጠል።',
    questions: [
      ['ተከራካሪ ሁኔታ ሲፈጠር በትክክለኛው ነገር ላይ ቆመሃል?', 'ጽናትን መለማመድ።', ['context']],
      ['በተቃወሙህ ጊዜ ተስፋ ቆርጠሃል?', 'ተስፋን መጠበቅ።', ['context'], { priest: true }],
      ['በመንፈሳዊ ሕይወትህ ቀጣይነት አለ?', 'ቀጣይነትን መለማመድ።', ['frequency']],
    ],
  },
];

/** Sins of omission — neglected good rather than committed wrong. */
export const OMISSION_QUESTIONS: Def[] = [
  ['ይቅርታ መጠየቅ የሚገባውን ሰው ችላ ብለሃል?', 'ይቅርታ መጠየቅ መጀመሪያው እርምጃ ነው።', ['context'], { action: 'ዛሬ ለአንድ ሰው ይቅርታ ጠይቅ።' }],
  ['የተቸገረን ሰው ልታግዝ ችለህ አልረዳህም?', 'እድልን መጠቀም።', ['context'], { priest: true }],
  ['የምትጸልይለት የነበረችውን ሰው ረስተሃል?', 'መጸለይን መቀጠል።', ['frequency']],
  ['ለተጠራህ ሰው ስለ እምነትህ ልትናገር ችለህ ዝም ብለሃል?', 'በትሕትና መመስከር።', ['context']],
  ['የሚያውቀውን መልካም ነገር ለሌሎች አላካፈልክም?', 'ማካፈል።', ['frequency']],
  ['ለወላጆችህ ደውለህ አታውቅም?', 'መገናኘት።', ['frequency'], { action: 'ዛሬ ለወላጅህ ደውል።' }],
  ['የምታውቀውን ችግር ለመፍታት አልተነሳህም?', 'መነሳት።', ['context']],
  ['የተገባህን ኃላፊነት አስተላልፈሃል?', 'ኃላፊነትን መወጣት።', ['context']],
  ['ስለ ሌሎች ችግር በቂ ጊዜ አልሰጠህም?', 'ጊዜን መስጠት።', ['frequency']],
  ['ስለ ራስህ መንፈሳዊ ሕይወት ጊዜ አልመደብህም?', 'ጊዜ መድብ።', ['frequency']],
  ['ያለህን ሀብት ለማካፈል አላሰብክም?', 'ማካፈል።', ['frequency']],
  ['በቤተክርስቲያን አገልግሎት ላለመሳተፍ ትተኛል?', 'ተሳትፎ።', ['frequency']],
  ['ለሚያስፈልገው ሰው ቃልህን አልጠበቅክም?', 'ቃልን መጠበቅ።', ['consequence']],
  ['የሚቻልህን መልካም ሥራ ለሌላ ጊዜ አስተላልፈሃል?', 'ዛሬ ማድረግ።', ['frequency']],
  ['ለሌሎች ማበረታቻ መስጠት ረስተሃል?', 'ማበረታታት።', ['frequency']],
  ['በቤትህ ውስጥ ያለውን ሰላም ለማድረግ አልሞከርክም?', 'ሰላም መፍጠር።', ['context']],
  ['የምታውቀውን ውሸት ለማስተካከል አልተናገርክም?', 'እውነትን መናገር።', ['context'], { priest: true }],
  ['ለተቸገረ ቤተሰብ አባል አልዘረጋህም?', 'መዘርጋት።', ['frequency']],
  ['ስለ ሌሎች ሰዎች በጸሎት አላስታወስክም?', 'መጸለይ።', ['frequency']],
  ['ንስሐን ለሌላ ጊዜ አስተላልፈሃል?', 'ዛሬ መጀመር።', ['frequency'], { priest: true }],
  ['ያየኸውን መልካም ምሳሌ ለመከተል አልሞከርክም?', 'መከተል።', ['context']],
  ['ለልጆችህ ወይም ታናናሾች ጊዜ አልሰጠህም?', 'ጊዜ መስጠት።', ['frequency']],
  ['የሚቻልህን ነገር በጸሎት ጠይቀህ በተግባር አልሞከርክም?', 'ተግባርን ማያያዝ።', ['context']],
  ['ለቤተክርስቲያን ወይም ማኅበረሰብ አስተዋጽኦ ማድረግ ረስተሃል?', 'አስተዋጽኦ።', ['frequency']],
];

export interface LifePeriod {
  id: string;
  label: string;
  minAge: number;
  maxAge: number | null;
  guidance: string;
  questions: Def[];
}

const timelineQuestions = (period: string, age: string): Def[] => [
  [`በ${period} ጊዜ ወደ እግዚአብሔር በመቅረብ ላይ ቸልተኝነት ነበር?`, 'ያለፈውን ወቅት በትሕትና መመልከት።', ['context']],
  [`በ${period} በግንኙነቶችህ ላይ የጎዳህ ድርጊት ፈጽመሃል?`, 'ግንኙነትን መመርመር።', ['intent', 'consequence'], { priest: true, sensitive: true }],
  [`በ${period} የተናገርከው ቃል ሌላውን ጎድቷል?`, 'ቃልን መመርመር።', ['consequence'], { priest: true }],
  [`በ${period} ያልተጠበቀ ቃል ነበር?`, 'ቃልን መመርመር።', ['frequency']],
  [`በ${period} የተዘነጋ የቤተሰብ ኃላፊነት አለ?`, 'ኃላፊነትን መመርመር።', ['context']],
  [`በ${period} ለራስህ ብቻ አስበሃል?`, 'ለሌሎች ማሰብን መለማመድ።', ['context']],
  [`በ${period} ከእግዚአብሔር ጋር የነበረህን ግንኙነት አስታውሰሃል?`, 'ትዝታን መመልከት።', ['context']],
  [`በ${period} ስለ ${age} ያለው ተሞክሮ አሁንም ይጎዳሃል?`, 'ያለፈውን በሰላም መመልከት።', ['context'], { sensitive: true, priest: true }],
];

export const LIFE_PERIODS: LifePeriod[] = [
  {
    id: 'childhood',
    label: 'ልጅነት',
    minAge: 0,
    maxAge: 12,
    guidance:
      'የልጅነት ዘመንን በለስላሳነት ተመልከት። በዚያ ዘመን በሌሎች ላይ የደረሰብህ ጉዳት የአንተ ኃጢአት አይደለም። ያለፈ አስቸጋሪ ትዝታ ማስታወስ ግዴታ አይደለም።',
    questions: timelineQuestions('ልጅነት', 'ዕድሜህ'),
  },
  {
    id: 'early-teen',
    label: 'የጉርምስና መጀመሪያ',
    minAge: 12,
    maxAge: 15,
    guidance: 'የለውጥ ወቅት ነው። ራስን መረዳት ይቻላል፤ ግምገማ ሳይሆን መረዳት ዋናው ነው።',
    questions: timelineQuestions('የጉርምስና መጀመሪያ', 'ያን ጊዜ'),
  },
  {
    id: 'late-teen',
    label: 'የጉርምስና መጨረሻ',
    minAge: 15,
    maxAge: 19,
    guidance: 'በዚህ ወቅት ብዙ ውሳኔዎች ይወሰናሉ። በትዕግስት ተመልከት።',
    questions: timelineQuestions('የጉርምስና መጨረሻ', 'ያን ጊዜ'),
  },
  {
    id: 'early-adult',
    label: 'የጎልማሳነት መጀመሪያ',
    minAge: 19,
    maxAge: 30,
    guidance: 'ኃላፊነት የሚጀምርበት ወቅት ነው። የተወሰዱ ውሳኔዎችን በትሕትና ተመልከት።',
    questions: timelineQuestions('የጎልማሳነት መጀመሪያ', 'ያን ጊዜ'),
  },
  {
    id: 'recent-life',
    label: 'የቅርብ ጊዜ ሕይወት',
    minAge: 30,
    maxAge: null,
    guidance: 'የቅርብ ጊዜ ሕይወት ለውጥን ለመፈለግ በጣም ተስማሚ ነው።',
    questions: timelineQuestions('የቅርብ ጊዜ ሕይወት', 'ያን ጊዜ'),
  },
  {
    id: 'current-period',
    label: 'የአሁኑ ወቅት',
    minAge: 0,
    maxAge: null,
    guidance: 'የአሁኑ ወቅት ትኩረት የሚያስፈልገው ጉዳይ ነው።',
    questions: timelineQuestions('የአሁኑ ወቅት', 'አሁን'),
  },
];

function materialize(defs: Def[], modePrefix: string, group: string, startOrder: number): Question[] {
  return defs.map((def, index) => {
    const [text, reflection, fu, flags] = def;
    const id = `${modePrefix}${String(startOrder + index).padStart(3, '0')}`;
    return {
      id,
      category: modePrefix.startsWith('om') ? 'c13' : 'c14',
      mode: modePrefix.startsWith('cmd')
        ? 'commandments'
        : modePrefix.startsWith('bt')
          ? 'beatitudes'
          : modePrefix.startsWith('om')
            ? 'omission'
            : 'timeline',
      text,
      detail: flags?.detail,
      reflection,
      action: flags?.action,
      priest: flags?.priest,
      sensitive: flags?.sensitive,
      group,
      order: startOrder + index,
      followUps: fu && fu.length > 0 ? followUpsFor(fu, id) : undefined,
    } satisfies Question;
  });
}

const commandmentQuestions: Question[] = COMMANDMENTS.flatMap((cmd) =>
  materialize(cmd.questions, `cmd${String(cmd.number).padStart(2, '0')}q`, cmd.id, 1),
);

const beatitudeQuestions: Question[] = BEATITUDES.flatMap((bt) =>
  materialize(bt.questions, `${bt.id}q`, bt.id, 1),
);

const omissionQuestions: Question[] = materialize(OMISSION_QUESTIONS, 'om', 'omission', 1);

const timelineQuestionsAll: Question[] = LIFE_PERIODS.flatMap((period) =>
  materialize(period.questions, `tl${period.id}q`, period.id, 1),
);

export const MODE_QUESTIONS: Record<string, Question[]> = {
  commandments: commandmentQuestions,
  beatitudes: beatitudeQuestions,
  omission: omissionQuestions,
  timeline: timelineQuestionsAll,
};

export const ALL_MODE_QUESTIONS: Question[] = [
  ...commandmentQuestions,
  ...beatitudeQuestions,
  ...omissionQuestions,
  ...timelineQuestionsAll,
];

export const MODE_QUESTION_BY_ID = new Map(ALL_MODE_QUESTIONS.map((q) => [q.id, q]));

export const COMMANDMENT_BY_GROUP = new Map(COMMANDMENTS.map((c) => [c.id, c]));
export const BEATITUDE_BY_GROUP = new Map(BEATITUDES.map((b) => [b.id, b]));
export const LIFE_PERIOD_BY_ID = new Map(LIFE_PERIODS.map((p) => [p.id, p]));

/** Human-friendly mode metadata for the UI. */
export const EXAM_MODES = [
  {
    id: 'general' as const,
    name: 'አጠቃላይ ምርመራ',
    short: 'ሁሉንም 14 ክፍሎች የሚሸፍን ሙሉ ምርመራ።',
    description: 'ሁሉንም 14 ክፍሎች የሚሸፍን ሙሉ ምርመራ። በአንድ ጊዜ በርካታ ጥያቄዎችን ማለፍ ይችላል።',
    estimated: '40–180 ደቂቃ',
    requiresConnectivity: false,
  },
  {
    id: 'adaptive' as const,
    name: 'ተስማሚ ምርመራ',
    short: 'ለመልሶችህ ተስማሚ ተከታይ ጥያቄዎችን የሚጠይቅ።',
    description: 'በመልሶችህ ላይ ተመስርቶ ተከታይ ጥያቄዎችን የሚያክል፣ ወደ ዓላማና ሁኔታ የሚወስድ ምርመራ።',
    estimated: '25–60 ደቂቃ',
    requiresConnectivity: false,
  },
  {
    id: 'commandments' as const,
    name: 'ዐሥርቱ ትእዛዛት',
    short: 'በዐሥሩ ትእዛዛት መሠረት የተዘጋጀ ምርመራ።',
    description: 'እያንዳንዱ ትእዛዝ ማብራሪያ፣ የመጽሐፍ ማጣቀሻ፣ ጥያቄዎችና የራስ አንጸባራቂ ያካትታል።',
    estimated: '20–45 ደቂቃ',
    requiresConnectivity: false,
  },
  {
    id: 'beatitudes' as const,
    name: 'የደስታ ቃላት',
    short: 'ትሕትና፣ ምሕረት፣ ንጽሕናና ሰላምን የሚመረምር።',
    description: 'በማቴዎስ 5 ላይ በተጠቀሱት የደስታ ቃላት ላይ የተመሠረተ የበጎ ልማድ ምርመራ።',
    estimated: '15–35 ደቂቃ',
    requiresConnectivity: false,
  },
  {
    id: 'omission' as const,
    name: 'የመተው ኃጢአት',
    short: 'ያልተፈጸሙ መልካም ሥራዎችን የሚመረምር።',
    description: 'ከመጥፎ ድርጊት ይልቅ ያልተደረገውን መልካም ነገር የሚመረምር ምርመራ።',
    estimated: '10–25 ደቂቃ',
    requiresConnectivity: false,
  },
  {
    id: 'timeline' as const,
    name: 'የሕይወት ጉዞ',
    short: 'የሕይወትን ወቅቶች በለስላሳነት የሚመለከት።',
    description: 'የሕይወት ወቅቶችን በራስ ፍቃድ መርምር። አስቸጋሪ ትዝታዎችን ማስታወስ ግዴታ አይደለም።',
    estimated: '15–40 ደቂቃ',
    requiresConnectivity: false,
  },
];
