/**
 * NUZAZE — Curated knowledge base for the Amharic spiritual assistant.
 *
 * This is a retrieval-augmented, fully on-device knowledge base: answers are
 * composed from these reviewed entries only. It is NOT a generative model, and
 * it cannot invent quotations, absolutions or spiritual verdicts.
 *
 * REVIEW STATUS: authored for NUZAZE. Every entry carries `review: 'pending'`
 * until an EOTC reviewer signs it off, and the UI displays that status.
 */

export interface KnowledgeSource {
  label: string;
  kind: 'scripture-reference' | 'church-teaching' | 'app-doc' | 'authored';
}

export interface KnowledgeEntry {
  id: string;
  title: string;
  topic: 'confession' | 'prayer' | 'fasting' | 'examination' | 'app' | 'pastoral' | 'calendar' | 'library' | 'privacy' | 'safety';
  keywords: string[];
  answer: string;
  sources: KnowledgeSource[];
  review: 'pending' | 'approved';
  suggestPriest: boolean;
}

export const KNOWLEDGE: KnowledgeEntry[] = [
  {
    id: 'k-confess-what',
    title: 'ኑዛዜ ምን ማለት ነው?',
    topic: 'confession',
    keywords: ['ኑዛዜ', 'ንስሐ', 'መናዘዝ', 'ካህን', 'ጻድቅ', 'confession', 'repentance'],
    answer:
      'ኑዛዜ በካህን ፊት ስህተትን በቅንነት የመናገርና መመሪያ የመቀበል ሥርዓት ነው። ካህኑ ፍርድ ሳይሆን መመሪያና ጸሎት ይሰጣል። ኑዛዜ ለመግባት መዘጋጀት ማለት ስህተቶችን በማስታወስ፣ ዓላማን በመመርመርና ለመጠገን የሚቻልበትን እርምጃ በማቀድ ነው። ኑዛዜ ራሱ በካህን አገልግሎት የሚፈጸም ሲሆን ይህ መተግበሪያ የዝግጅት መሣሪያ ብቻ ነው።',
    sources: [
      { label: 'የቤተክርስቲያን አጠቃላይ ትምህርት (የካህን ማረጋገጫ ይጠብቃል)', kind: 'church-teaching' },
      { label: 'የኑዛዜ መተግበሪያ መመሪያ', kind: 'app-doc' },
    ],
    review: 'pending',
    suggestPriest: true,
  },
  {
    id: 'k-how-prepare',
    title: 'ለኑዛዜ እንዴት እዘጋጅ?',
    topic: 'confession',
    keywords: ['እዘጋጅ', 'ዝግጅት', 'እንዴት', 'prepare', 'ዝግጁ'],
    answer:
      'የዝግጅት መንገድ ሦስት ደረጃዎች አሉት፦ (1) ሕሊናን መመርመር — በመተግበሪያው ውስጥ ካሉት የምርመራ ዓይነቶች አንዱን መርጠህ በትኩረት ተከተል። (2) ጉዳዮችን ማደራጀት — ሪፖርቱን አርትዖ በማድረግ ለካህን ማቅረብ የምትፈልገውን ብቻ ምረጥ። (3) ጥያቄዎችን ማዘጋጀት — መመሪያ የሚፈልጉ ጉዳዮችን በ«ለካህን ጥያቄዎች» ክፍል ጻፍ። በመጨረሻም የ«ከንስሐ በፊት ማረጋገጫ» ዝርዝርን ተጠቀም።',
    sources: [
      { label: 'የኑዛዜ መተግበሪያ መመሪያ — የዝግጅት ሂደት', kind: 'app-doc' },
    ],
    review: 'pending',
    suggestPriest: false,
  },
  {
    id: 'k-fear',
    title: 'ለኑዛዜ መሄድ ፈራሁ',
    topic: 'pastoral',
    keywords: ['ፈራሁ', 'ፍርሃት', 'ያሳፍራል', 'መጸጸት', 'fear', 'ashamed', 'afraid'],
    answer:
      'ፍርሃትና ማፈር የተለመደ ስሜት ነው። ብዙ ሰዎች ከመጀመሪያው ኑዛዜ በፊት ይሰማቸዋል። ካህኑ የሚሰጠው መመሪያና ጸሎት እንጂ ፍርድ አይደለም። መጀመሪያ ለመናዘዝ የሚያስፈልገውን ትንሽ ክፍል ብቻ ማዘጋጀት ይቻላል፤ ቀሪውን በሚቀጥለው ጊዜ። በመተግበሪያው ውስጥ «ከንስሐ በፊት» ጸሎትን ተመልከት።',
    sources: [
      { label: 'በኑዛዜ የተዘጋጀ የመንፈሳዊ እርዳታ ጽሑፍ', kind: 'authored' },
    ],
    review: 'pending',
    suggestPriest: true,
  },
  {
    id: 'k-thought-vs-sin',
    title: 'ሐሳብ በራሱ ኃጢአት ነው?',
    topic: 'examination',
    keywords: ['ሐሳብ', 'ስሜት', 'ምኞት', 'ኃጢአት', 'thought', 'temptation', 'feeling'],
    answer:
      'ድንገት የሚመጣ ሐሳብ ወይም ስሜት በራሱ ኃጢአት አይደለም። የሚመረመረው በፈቃድ የተደረገ ውሳኔና ድርጊት ነው። በመተግበሪያው ውስጥ «በስሜት ተገፋፍቼ» ወይም «ያለማሰብ» የሚሉ ምርጫዎች ካሉ ሐሳቡ በትኩረት ምድብ አይመደብም፤ ለአንጸባራቂነት ብቻ ይቀራል። ተደጋጋሚ ሐሳብ ካሳሰበህ ከካህንህ ጋር መነጋገር ይጠቅማል።',
    sources: [
      { label: 'የኑዛዜ ትንተና መመሪያ (ሐሳብ/ድርጊት ልዩነት)', kind: 'app-doc' },
    ],
    review: 'pending',
    suggestPriest: true,
  },
  {
    id: 'k-fast-days',
    title: 'የጾም ቀናት እንዴት ይታወቃሉ?',
    topic: 'fasting',
    keywords: ['ጾም', 'ዓቢይ', 'ፍልሰታ', 'ነነዌ', 'ረቡዕ', 'ዓርብ', 'fasting', 'fast'],
    answer:
      'በመተግበሪያው የ«የሕይወት እቅድ» ገጽ ላይ የዕለቱ ጾምና የሚቀጥሉ የጾም ወቅቶች ይታያሉ። ቋሚ በዓላትና ጾሞች (እንደ ጾመ ድኅነት፣ ጾመ ፍልሰታ) በተወሰኑ የኢትዮጵያ ቀኖች ላይ የተመሠረቱ ናቸው፤ ተንቀሳቃሽ የሆኑት (ዓቢይ ጾም፣ ጾመ ነነዌ፣ ጾመ ሐዋርያት) በፋሲካ ስሌት ይወሰናሉ። ስሌቱ ከቤተክርስቲያን የዘመን መርሐ ግብር ጋር መመሳከር ስላለበት፣ ትክክለኛውን የዓመቱን መርሐ ግብር ከካህንህ ማረጋገጥ ይመረጣል።',
    sources: [
      { label: 'የዘመን አቆጣጠር ስሌት (ጁሊያን ፋሲካ)', kind: 'church-teaching' },
      { label: 'የኑዛዜ የቀን መረጃ ማስታወሻ', kind: 'app-doc' },
    ],
    review: 'pending',
    suggestPriest: true,
  },
  {
    id: 'k-prayer-start',
    title: 'ጸሎት እንዴት እጀምር?',
    topic: 'prayer',
    keywords: ['ጸሎት', 'እጀምር', 'እንዴት እጸልይ', 'ጠዋት', 'ማታ', 'prayer', 'pray'],
    answer:
      'ቀላል መንገድ፦ ሦስት ደቂቃ ዝምታ፣ ሦስት ምስጋናዎች፣ አንድ የግል ጥያቄና ለሌሎች አንድ ጸሎት። በ«መንፈሳዊ ቤተ-መጻሕፍት» ውስጥ የጠዋትና የማታ የጸሎት ማዕቀፎች አሉ። ቀጣይነት ከመጠን ይበልጣል፤ ስለዚህ ትንሽ ጊዜ በየቀኑ መድብ።',
    sources: [
      { label: 'የኑዛዜ የጸሎት ማዕቀፍ (በኑዛዜ የተዘጋጀ)', kind: 'authored' },
    ],
    review: 'pending',
    suggestPriest: false,
  },
  {
    id: 'k-commandments',
    title: 'ዐሥሩ ትእዛዛት ምን ማለት ናቸው?',
    topic: 'examination',
    keywords: ['ትእዛዝ', 'ትእዛዛት', 'ዐሥር', 'commandments'],
    answer:
      'ዐሥሩ ትእዛዛት በዘጸአት ምዕራፍ 20 ላይ ተመዝግበዋል። በመተግበሪያው ውስጥ «ዐሥሩ ትእዛዛት» የምርመራ ዓይነት ለእያንዳንዱ ትእዛዝ ማብራሪያ፣ የመጽሐፍ ማጣቀሻና የራስ አንጸባራቂ ጥያቄዎችን ያቀርባል። ማብራሪያዎቹ በትሕትና የተዘጋጁ ሲሆኑ የካህን ማረጋገጫ ይጠብቃሉ።',
    sources: [
      { label: 'ዘጸአት 20፥3-17 (የመጽሐፍ ማጣቀሻ)', kind: 'scripture-reference' },
    ],
    review: 'pending',
    suggestPriest: false,
  },
  {
    id: 'k-beatitudes',
    title: 'የደስታ ቃላት ምን ናቸው?',
    topic: 'examination',
    keywords: ['ደስታ', 'ቃላት', 'ትሕትና', 'ምሕረት', 'ንጽሕና', 'beatitudes'],
    answer:
      'የደስታ ቃላት በማቴዎስ ወንጌል ምዕራፍ 5 ላይ ተመዝግበዋል። መተግበሪያው ስምንቱን ርዕሶች (ትሕትና፣ ማዘን፣ የዋህነት፣ ጽድቅ፣ ምሕረት፣ የልብ ንጽሕና፣ ሰላም ማድረግ፣ ጽናት) በማካተት የራሱን የአንጸባራቂ ጥያቄዎች ያቀርባል። ጽሑፉ በራሱ ሳይጠቀስ ማብራሪያ ብቻ ተሰጥቷል።',
    sources: [
      { label: 'ማቴዎስ 5፥3-10 (የመጽሐፍ ማጣቀሻ)', kind: 'scripture-reference' },
    ],
    review: 'pending',
    suggestPriest: false,
  },
  {
    id: 'k-guilt',
    title: 'ከመጠን በላይ ተዋርዶኛል፤ ምን ላድርግ?',
    topic: 'pastoral',
    keywords: ['ጥፋተኝነት', 'ተዋርዶኛል', 'አልተፈወሰም', 'ተስፋ', 'guilt', 'shame', 'hopeless'],
    answer:
      'የመጥፋት ስሜት በመጠን ሲበዛ ከንስሐ ይልቅ ወደ ተስፋ መጥፋት ይመራል። ንስሐ ከተስፋ ጋር አብሮ ይመጣል። ትንሽ እርምጃ ውሰድ፦ አንድ ተጨባጭ ነገር አስተካክል፣ ለአንድ ሰው አመስግን፣ እና ስለ ስሜቱ ከካህን ወይም ከሚያምኑት ሰው ጋር ተነጋገር። ስሜቱ ከባድ ከሆነ የጤና ባለሙያ እርዳታ መፈለግም ተገቢ ነው።',
    sources: [
      { label: 'በኑዛዜ የተዘጋጀ የመንፈሳዊ እርዳታ ጽሑፍ', kind: 'authored' },
    ],
    review: 'pending',
    suggestPriest: true,
  },
  {
    id: 'k-privacy',
    title: 'መረጃዬ ደህንነቱ የተጠበቀ ነው?',
    topic: 'privacy',
    keywords: ['ግላዊነት', 'ደህንነት', 'መረጃ', 'መስጠር', 'privacy', 'security', 'encrypt'],
    answer:
      'ሁሉም የግል መረጃ (የምርመራ መልሶች፣ ጆርናል፣ ሪፖርቶች) በመሣሪያህ ላይ ብቻ ይቀመጣል፤ በAES-256-GCM ተመስጥሮ። ወደ ውጭ ሰርቨር በራስህ ፍቃድ ያለ ምንም አይላክም። የፒን መቆለፊያን በ«ቅንብሮች» ማዘጋጀት ትችላለህ። የ«መሣሪያ ቁልፍ» ሁነታ ከመሣሪያ መዳረሻ አይከላከልም፤ ስለዚህ ፒን መጠቀም ይመረጣል።',
    sources: [
      { label: 'የኑዛዜ የደህንነት መመሪያ', kind: 'app-doc' },
    ],
    review: 'pending',
    suggestPriest: false,
  },
  {
    id: 'k-offline',
    title: 'ያለ ኢንተርኔት ይሠራል?',
    topic: 'app',
    keywords: ['ኢንተርኔት', 'ኦፍላይን', 'offline', 'ኔትወርክ'],
    answer:
      'አዎ። የምርመራ ጥያቄዎች፣ የመልስ ትንተና፣ ጆርናል፣ እቅድ፣ የቀን መለወጫ፣ ሪፖርትና PDF ወደ ውጭ ማውጣት ያለ ኢንተርኔት ይሠራሉ። አንድ ጊዜ ከተከፈተ በኋላ መተግበሪያው በመሣሪያው ላይ ይቀመጣል። ኢንተርኔት የሚያስፈልገው የመሣሪያ ጭማሪና የፋይል ማስተላለፍ ብቻ ነው።',
    sources: [
      { label: 'የኑዛዜ የኦፍላይን መመሪያ', kind: 'app-doc' },
    ],
    review: 'pending',
    suggestPriest: false,
  },
  {
    id: 'k-pdf',
    title: 'ሪፖርት እንዴት አውጣ?',
    topic: 'app',
    keywords: ['ፒዲኤፍ', 'pdf', 'ሪፖርት', 'ማውጣት', 'export', 'ህትመት', 'print'],
    answer:
      'ወደ «መዝገቦቼ» ገጽ ሄደህ የምርመራ ሪፖርት ከፍተህ «PDF አውጣ» የሚለውን ተጭን። ፋይሉ በመሣሪያህ ላይ ብቻ ይፈጠራል፤ ወደ ሰርቨር አይላክም። የሚያካትተውን ክፍል ከማውጣትህ በፊት መምረጥ ትችላለህ።',
    sources: [
      { label: 'የኑዛዜ የሪፖርት መመሪያ', kind: 'app-doc' },
    ],
    review: 'pending',
    suggestPriest: false,
  },
  {
    id: 'k-calendar',
    title: 'የኢትዮጵያ ቀን እንዴት ይታያል?',
    topic: 'calendar',
    keywords: ['ቀን', 'ዘመን', 'ዓ.ም', 'ቀን መቁጠሪያ', 'calendar', 'ethiopian'],
    answer:
      'የመነሻ ገጹ የኢትዮጵያና የግሪጎሪያን ቀንን አንድ ላይ ያሳያል። የቀን መለወጫው በአሜት ምሕረት ዘመን ስሌት ላይ ተመሥርቷል። ተንቀሳቃሽ በዓላት በጁሊያን የፋሲካ ስሌት ይወሰናሉ፤ ከቤተክርስቲያን የዘመን መርሐ ግብር ጋር ማመሳከር ይመረጣል።',
    sources: [
      { label: 'የኑዛዜ የቀን መለወጫ ስሌት', kind: 'app-doc' },
    ],
    review: 'pending',
    suggestPriest: false,
  },
  {
    id: 'k-bible-text',
    title: 'መጽሐፍ ቅዱስ ሙሉ ጽሑፍ አለ?',
    topic: 'library',
    keywords: ['መጽሐፍ ቅዱስ', 'ጽሑፍ', 'ንባብ', 'bible', 'አማርኛ'],
    answer:
      'የተፈቀደ የአማርኛ መጽሐፍ ቅዱስ ጽሑፍ በመተግበሪያው ውስጥ አልተካተተም — ምክንያቱም የፈቃድ ስምምነት ያስፈልገዋል። በምትኩ የመጻሕፍት ዝርዝር፣ የንባብ እቅዶች፣ የቁጥር ምልክት ማድረጊያና ማስታወሻ አሉ። የተፈቀደ ጽሑፍ ካለህ በ«ጽሑፍ አስገባ» በኩል በራስህ መሣሪያ ላይ ብቻ ማስገባት ትችላለህ።',
    sources: [
      { label: 'የኑዛዜ የመጻሕፍት ቤት መመሪያ', kind: 'app-doc' },
    ],
    review: 'pending',
    suggestPriest: false,
  },
  {
    id: 'k-priest-question',
    title: 'ለካህን ምን ጥያቄ ላቅርብ?',
    topic: 'confession',
    keywords: ['ጥያቄ', 'ካህን', 'መጠየቅ', 'question', 'priest'],
    answer:
      'ጥያቄዎችን በቀላልና በቀጥታ መጻፍ ይጠቅማል። ለምሳሌ፦ «ይህ ጉዳይ ኃጢአት ነው ወይስ ልማድ?»፣ «ይህን ልማድ ለማስተካከል ምን ላድርግ?»፣ «በቤተሰቤ ውስጥ ያለውን ግጭት እንዴት ላስተካክል?»። መተግበሪያው «ለካህን ጥያቄዎች» የሚል የግል ቦታ አለው።',
    sources: [
      { label: 'የኑዛዜ የዝግጅት መመሪያ', kind: 'app-doc' },
    ],
    review: 'pending',
    suggestPriest: true,
  },
  {
    id: 'k-reconciliation',
    title: 'ማስታረቅ እንዴት ይጀመራል?',
    topic: 'pastoral',
    keywords: ['ማስታረቅ', 'ይቅርታ', 'መጠገን', 'መመለስ', 'reconciliation', 'forgiveness'],
    answer:
      'የማስታረቅ እርምጃ ትንሽና ተጨባጭ መሆን ይችላል፦ ይቅርታ መጠየቅ፣ የተወሰደ ንብረት መመለስ፣ የተበላሸ ነገር ማስተካከል፣ ወይም ግንኙነትን ለመጠገን አንድ ቀላል እርምጃ መውሰድ። ነገር ግን መገናኘት ለራስህ ወይም ለሌላው አደጋ የሚያመጣ ከሆነ መገናኘት አያስፈልግም፤ በዚህ ጊዜ ካህን ማማከር ይመረጣል።',
    sources: [
      { label: 'የኑዛዜ የማስታረቅ መመሪያ', kind: 'app-doc' },
    ],
    review: 'pending',
    suggestPriest: true,
  },
  {
    id: 'k-family',
    title: 'ከቤተሰቤ ጋር ግንኙነት ተበላሽቷል',
    topic: 'pastoral',
    keywords: ['ቤተሰብ', 'ወላጅ', 'ግንኙነት', 'ግጭት', 'family', 'parents'],
    answer:
      'መጀመሪያው እርምጃ ማዳመጥ ነው። ያለመከላከል ማዳመጥ፣ ከዚያ የራስን ስሜት በትሕትና መግለጽ፣ እና አንድ ትንሽ ተግባራዊ እርምጃ መውሰድ። ግጭቱ ከባድ ከሆነ ካህን ወይም የሚያምኑ የቤተሰብ አማካሪ ማካተት ይጠቅማል። በመተግበሪያው «የማስታረቅ እቅድ» ማዘጋጀት ትችላለህ።',
    sources: [
      { label: 'በኑዛዜ የተዘጋጀ የመንፈሳዊ እርዳታ ጽሑፍ', kind: 'authored' },
    ],
    review: 'pending',
    suggestPriest: true,
  },
  {
    id: 'k-sad',
    title: 'በጣም ተጨንቂያለሁ',
    topic: 'pastoral',
    keywords: ['ጭንቀት', 'ድብርት', 'ሐዘን', 'ብቸኝነት', 'anxiety', 'depression', 'sad'],
    answer:
      'ጭንቀትና ሐዘን ከባድ ሊሆኑ ይችላሉ። ነገሮችን በትንሽ ክፍሎች መከፋፈል፣ ሰውን ማነጋገር፣ ጸሎትና ዕረፍት መጨመር ይረዳል። ሐዘኑ ሳይቀንስ ከቀጠለ ወይም ሕይወትህን ካዘገየ የጤና ባለሙያ ማማከር ተገቢ ነው። መተግበሪያው ምንም ዓይነት የሕክምና ምክር አይሰጥም።',
    sources: [
      { label: 'በኑዛዜ የተዘጋጀ የመንፈሳዊ እርዳታ ጽሑፍ', kind: 'authored' },
    ],
    review: 'pending',
    suggestPriest: true,
  },
  {
    id: 'k-omission',
    title: 'የመተው ኃጢአት ምን ማለት ነው?',
    topic: 'examination',
    keywords: ['መተው', 'ያልተደረገ', 'omission'],
    answer:
      'የመተው ኃጢአት መጥፎ ነገር መሥራት ሳይሆን መልካም ነገርን አለመሥራት ነው፦ እርዳታን ችላ ማለት፣ ይቅርታ አለመጠየቅ፣ የተሰጠ ጊዜ አለመጠቀም። መተግበሪያው ለዚህ የተዘጋጀ ልዩ የምርመራ ዓይነት አለው።',
    sources: [
      { label: 'የኑዛዜ የምርመራ ዓይነቶች', kind: 'app-doc' },
    ],
    review: 'pending',
    suggestPriest: false,
  },
  {
    id: 'k-timeline',
    title: 'የሕይወት ጉዞ ምርመራ ምንድን ነው?',
    topic: 'examination',
    keywords: ['ጉዞ', 'የሕይወት', 'ልጅነት', 'ያለፈ', 'timeline'],
    answer:
      'የሕይወት ጉዞ ምርመራ ያለፉትን ወቅቶች (ልጅነት፣ ጉርምስና፣ ጎልማሳነት፣ ቅርብ ጊዜ) በለስላሳነት የመመልከት እድል ይሰጣል። ማንኛውንም አስቸጋሪ ትዝታ ማስታወስ ግዴታ አይደለም፤ በሌሎች ላይ የደረሰብህ ጉዳት የአንተ ኃጢአት አይደለም። የምትፈልገውን ወቅት ብቻ መርጠህ መጀመር ትችላለህ።',
    sources: [
      { label: 'የኑዛዜ የምርመራ ዓይነቶች', kind: 'app-doc' },
    ],
    review: 'pending',
    suggestPriest: true,
  },
  {
    id: 'k-journal',
    title: 'ጆርናል ምንድን ነው?',
    topic: 'app',
    keywords: ['ጆርናል', 'ማስታወሻ', 'መጻፍ', 'journal', 'note'],
    answer:
      'ጆርናል የግል የመንፈሳዊ ማስታወሻ ቦታ ነው። በየቀኑ ማስታወሻ መጻፍ፣ በካላንደር መመልከት፣ መፈለግና ወደ PDF ማውጣት ትችላለህ። ሁሉም ማስታወሻ በመሣሪያህ ላይ ተመስጥሮ ይቀመጣል፤ ወደ AI አገልግሎት በራስህ ፍቃድ ያለ ምንም አይላክም።',
    sources: [
      { label: 'የኑዛዜ የጆርናል መመሪያ', kind: 'app-doc' },
    ],
    review: 'pending',
    suggestPriest: false,
  },
  {
    id: 'k-planner',
    title: 'የዕለት እቅድ እንዴት ይሠራል?',
    topic: 'app',
    keywords: ['እቅድ', 'ግብ', 'ተግባር', 'planner', 'goal'],
    answer:
      'ወደ «የሕይወት እቅድ» ገጽ ሄደህ የዕለት ተግባራትን (ጸሎት፣ ንባብ፣ ምጽዋት፣ ማስታወሻ) መጨመር፣ የሳምንት እይታ ማየትና የመንፈሳዊ ግቦችን መመዝገብ ትችላለህ። ማስታወሻዎች በመሣሪያህ ላይ ይቀመጣሉ። ግቦች ውድድር አይደሉም፤ የሚታየው ቀጣይነት ብቻ ነው።',
    sources: [
      { label: 'የኑዛዜ የእቅድ መመሪያ', kind: 'app-doc' },
    ],
    review: 'pending',
    suggestPriest: false,
  },
  {
    id: 'k-mary',
    title: 'የእመቤታችን መታሰቢያ መቼ ነው?',
    topic: 'calendar',
    keywords: ['ማርያም', 'እመቤታችን', 'መታሰቢያ', 'ፍልሰታ'],
    answer:
      'በኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ቤተክርስቲያን ልማድ መሠረት የእመቤታችን ወርሃዊ መታሰቢያ በየወሩ 21 ቀን ይከበራል፤ የፍልሰታ በዓል ደግሞ በነሐሴ 16 ይከበራል። ዝርዝሩን ከቤተክርስቲያንህ የዘመን መርሐ ግብር ማረጋገጥ ይመረጣል።',
    sources: [
      { label: 'የቀን መቁጠሪያ ወርሃዊ መታሰቢያ ሰነድ (ማረጋገጫ ይጠብቃል)', kind: 'church-teaching' },
    ],
    review: 'pending',
    suggestPriest: true,
  },
  {
    id: 'k-app-help',
    title: 'መተግበሪያውን እንዴት እጠቀም?',
    topic: 'app',
    keywords: ['መተግበሪያ', 'እንዴት', 'አጠቃቀም', 'app', 'help', 'እርዳታ'],
    answer:
      'አምስቱ ዋና ገጾች፦ «መነሻ» (የዕለቱ ማጠቃለያ)፣ «ሕሊናዬን መመርመር» (ስድስት የምርመራ ዓይነቶች)፣ «መንፈሳዊ ቤተ-መጻሕፍት» (ጸሎት፣ ትምህርት፣ መዝገበ ቃላት)፣ «የሕይወት እቅድ» (ተግባራት፣ ግቦች፣ ማስታወሻዎች)፣ «መዝገቦቼ» (ሪፖርቶች፣ ጆርናል፣ የካህን ማስታወሻዎች)። የመንፈሳዊ አጋዥ ከላይ በ«አጋዥ» ምልክት ይከፈታል።',
    sources: [
      { label: 'የኑዛዜ የአጠቃቀም መመሪያ', kind: 'app-doc' },
    ],
    review: 'pending',
    suggestPriest: false,
  },
  {
    id: 'k-advent',
    title: 'ጾመ ድኅነት ምንድን ነው?',
    topic: 'fasting',
    keywords: ['ድኅነት', 'ነቢያት', 'ኅዳር', 'ልደት', 'advent'],
    answer:
      'ጾመ ድኅነት (ጾመ ነቢያት) ለልደት የሚዘጋጅ ጾም ሲሆን በኅዳር 15 ይጀምርና በታኅሣሥ 28 ይጠናቀቃል (በቀን መቁጠሪያው መሠረት)። ዝርዝሩን ከቤተክርስቲያንህ ማረጋገጥ ይመረጣል።',
    sources: [
      { label: 'የቀን መቁጠሪያ ጾም መረጃ (ማረጋገጫ ይጠብቃል)', kind: 'church-teaching' },
    ],
    review: 'pending',
    suggestPriest: true,
  },
];

export const SAFETY_RESPONSE =
  'የጻፍከው ሐሳብ ከባድ ሊሆን ይችላል። እባክህ አሁን ከአንተ አጠገብ ካለ የሚያምኑት ሰው፣ ካህን ወይም የጤና ባለሙያ ጋር ተነጋገር። ኑዛዜ የጸሎትና የመንፈሳዊ ድጋፍ መሣሪያ ነው፤ የአደጋ ጊዜ አገልግሎት አይደለም። በኢትዮጵያ የአደጋ ጊዜ እርዳታ ለማግኘት በአቅራቢያህ ወዳለው የጤና ተቋም ወይም የፖሊስ ጣቢያ መሄድ ትችላለህ።';

export const ASSISTANT_DISCLAIMER =
  'ይህ አጋዥ ካህን አይደለም፤ ይቅርታ አይሰጥም። መልሶቹ ካለው የተመረጠ የትምህርት መዝገብ የተገኙ ናቸው። ያልተረጋገጠ ጉዳይ ሲኖር «አላውቅም» ብሎ ይናገራል።';
