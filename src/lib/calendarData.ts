/**
 * NUZAZE — Liturgical calendar data (Ethiopian Orthodox Tewahedo Church).
 *
 * IMPORTANT — SOURCE & REVIEW STATUS
 * ------------------------------------------------------------------
 * • Date arithmetic (Ethiopian ⇄ Gregorian) lives in `ethiopianCalendar.ts`
 *   and is unit-tested against published anchors.
 * • Fixed commemorations below are stated on their Ethiopian calendar dates
 *   (e.g. ገና = ታኅሣሥ 29, ጥምቀት = ጥር 11).
 * • Movable observances (ፋሲካ, ዕርገት, ጰራቅሊጦስ, የዓቢይ ጾም, ጾመ ነነዌ, ጾመ ሐዋርያት)
 *   are *computed* with the Julian (Orthodox) Easter computus and the
 *   customary season lengths. They are `computed: true` and must be
 *   confirmed against the official EOTC calendar for the year in question.
 * • No saint's saying, prayer text or scripture quotation is generated here.
 *
 * Data coverage: computable for any year; verified-review pending for the
 * currently displayed year. See `CALENDAR_REVIEW_NOTE` shown in the app.
 */

import {
  type EthiopianDate,
  addEthiopianDays,
  ethiopianToJDN,
  jdnToEthiopian,
  jdnToWeekday,
  ethiopianMonthName,
  isEthiopianLeapYear,
} from './ethiopianCalendar';

export type LiturgicalKind = 'feast' | 'fast' | 'commemoration' | 'season';

export interface LiturgicalItem {
  id: string;
  name: string;
  kind: LiturgicalKind;
  /** Start date in the Ethiopian calendar. */
  start: EthiopianDate;
  /** Inclusive end date for multi-day seasons / fasts. */
  end?: EthiopianDate;
  description: string;
  /** True when the date was derived from the computus instead of a fixed table. */
  computed: boolean;
  /** Fasting obligation level, only for fasts. */
  intensity?: 'strict' | 'regular' | 'weekly';
}

export const CALENDAR_SOURCE =
  'የቀን መለወጫ፦ የአሜት ምሕረት ዘመን ስሌት (የኢትዮጵያ ዘመን አቆጣጠር)። ተንቀሳቃሽ በዓላት፦ በጁሊያን (ኦርቶዶክስ) የፋሲካ ስሌት።';

export const CALENDAR_REVIEW_NOTE =
  'የተንቀሳቃሽ በዓላትና የጾም ወቅቶች በስሌት የተገኙ ናቸው። ከኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ቤተክርስቲያን የዘመን መርሐ ግብር ጋር ማመሳከር ያስፈልጋል።';

const y = (year: number, month: number, day: number): EthiopianDate => ({ year, month, day });

/** Julian calendar date → Julian Day Number. */
export function julianToJDN(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const yy = year + 4800 - a;
  const mm = month + 12 * a - 3;
  return day + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - 32083;
}

/**
 * Orthodox (Julian) Easter for a Julian year, using the Meeus Julian
 * computus. Returns the Julian month/day, which is then anchored to a JDN.
 */
export function orthodoxEasterJDN(julianYear: number): number {
  const a = julianYear % 4;
  const b = julianYear % 7;
  const c = julianYear % 19;
  const d = (19 * c + 15) % 30;
  const e = (2 * a + 4 * b - d + 34) % 7;
  const month = Math.floor((d + e + 114) / 31);
  const day = ((d + e + 114) % 31) + 1;
  return julianToJDN(julianYear, month, day);
}

/** Orthodox Easter for an Ethiopian year (the Easter falling inside it). */
export function fasikaJdn(ecYear: number): number {
  return orthodoxEasterJDN(ecYear + 8);
}

export function fasika(ecYear: number): EthiopianDate {
  return jdnToEthiopian(fasikaJdn(ecYear));
}

const MONTHLY_COMMEMORATIONS: Array<{ day: number; name: string; note: string }> = [
  { day: 12, name: 'ቅዱስ ሚካኤል', note: 'ወርሃዊ መታሰቢያ' },
  { day: 19, name: 'ቅዱስ ገብርኤል', note: 'ወርሃዊ መታሰቢያ' },
  { day: 21, name: 'እመቤታችን ቅድስት ማርያም', note: 'ወርሃዊ መታሰቢያ' },
  { day: 23, name: 'ቅዱስ ጊዮርጊስ', note: 'ወርሃዊ መታሰቢያ' },
];

/**
 * All liturgically significant items for one Ethiopian year.
 * Multi-day fasts return a single item with `end`.
 */
export function liturgicalYear(ecYear: number): LiturgicalItem[] {
  const items: LiturgicalItem[] = [];
  const easterJdn = fasikaJdn(ecYear);

  // ---- Fixed feasts ----
  items.push({
    id: 'meskel',
    name: 'መስቀል',
    kind: 'feast',
    start: y(ecYear, 1, 17),
    description: 'የመስቀል በዓል — የክርስቶስ መስቀል መገኘት መታሰቢያ።',
    computed: false,
  });
  items.push({
    id: 'genna',
    name: 'ልደት (ገና)',
    kind: 'feast',
    start: y(ecYear, 4, 29),
    description: 'የጌታችን የኢየሱስ ክርስቶስ ልደት በዓል።',
    computed: false,
  });
  items.push({
    id: 'timkat',
    name: 'ጥምቀት',
    kind: 'feast',
    start: y(ecYear, 5, 11),
    description: 'የጌታችን ጥምቀት በዓል።',
    computed: false,
  });
  items.push({
    id: 'filseta-feast',
    name: 'ፍልሰታ ማርያም',
    kind: 'feast',
    start: y(ecYear, 12, 16),
    description: 'የእመቤታችን ዕረፍትና ፍልሰት በዓል።',
    computed: false,
  });
  items.push({
    id: 'addis-amet',
    name: 'እንቁጣጣሽ (አዲስ ዓመት)',
    kind: 'feast',
    start: y(ecYear, 1, 1),
    description: 'የኢትዮጵያ አዲስ ዓመት መጀመሪያ።',
    computed: false,
  });

  // ---- Movable feasts (computed) ----
  const movable: Array<{ id: string; name: string; offset: number; description: string }> = [
    { id: 'hosanna', name: 'ሆሳዕና', offset: -7, description: 'የጌታ ወደ ኢየሩሳሌም መግቢያ መታሰቢያ።' },
    { id: 'siklet', name: 'ስቅለት', offset: -2, description: 'የጌታችን ስቅለት መታሰቢያ።' },
    { id: 'tinsae', name: 'ትንሣኤ (ፋሲካ)', offset: 0, description: 'የጌታችን ትንሣኤ በዓል።' },
    { id: 'erget', name: 'ዕርገት', offset: 39, description: 'የጌታችን ዕርገት በዓል።' },
    { id: 'peraklitos', name: 'ጰራቅሊጦስ', offset: 49, description: 'የመንፈስ ቅዱስ መውረድ በዓል።' },
  ];
  for (const m of movable) {
    items.push({
      id: m.id,
      name: m.name,
      kind: 'feast',
      start: jdnToEthiopian(easterJdn + m.offset),
      description: m.description,
      computed: true,
    });
  }

  // ---- Fasting seasons ----
  items.push({
    id: 'advent-fast',
    name: 'ጾመ ድኅነት (ጾመ ነቢያት)',
    kind: 'fast',
    start: y(ecYear, 3, 15),
    end: y(ecYear, 4, 28),
    description: 'የልደት ዝግጅት ጾም።',
    computed: false,
    intensity: 'regular',
  });
  items.push({
    id: 'nineveh-fast',
    name: 'ጾመ ነነዌ',
    kind: 'fast',
    start: jdnToEthiopian(easterJdn - 69),
    end: jdnToEthiopian(easterJdn - 67),
    description: 'የሦስት ቀን ጾም።',
    computed: true,
    intensity: 'strict',
  });
  items.push({
    id: 'great-lent',
    name: 'ዓቢይ ጾም',
    kind: 'fast',
    start: jdnToEthiopian(easterJdn - 55),
    end: jdnToEthiopian(easterJdn - 2),
    description: 'አርባ ስድስቱ የዓቢይ ጾም ቀናት።',
    computed: true,
    intensity: 'strict',
  });
  items.push({
    id: 'apostles-fast',
    name: 'ጾመ ሐዋርያት',
    kind: 'fast',
    start: nextMonday(jdnToEthiopian(easterJdn + 50)),
    end: y(ecYear, 11, 5),
    description: 'ከጰራቅሊጦስ በኋላ የሚጀመር የሐዋርያት ጾም።',
    computed: true,
    intensity: 'regular',
  });
  items.push({
    id: 'filseta-fast',
    name: 'ጾመ ፍልሰታ',
    kind: 'fast',
    start: y(ecYear, 12, 1),
    end: y(ecYear, 12, 15),
    description: 'የእመቤታችንን ፍልሰት የሚቀድም ጾም።',
    computed: false,
    intensity: 'regular',
  });

  // Keep only items that truly fall inside this Ethiopian year (movable ones
  // derived from a neighbouring computus can spill over by a few days).
  return items
    .filter((item) => item.start.year === ecYear)
    .sort((a, b) => ethiopianToJDN(a.start) - ethiopianToJDN(b.start));
}

function nextMonday(date: EthiopianDate): EthiopianDate {
  const jdn = ethiopianToJDN(date);
  const dow = jdnToWeekday(jdn); // 0 = Sunday
  const delta = (1 - dow + 7) % 7;
  return jdnToEthiopian(jdn + delta);
}

export function ethiopianYearFor(date: EthiopianDate): number {
  return date.year;
}

/** Items (including weekly and monthly observances) active on a given date. */
export function liturgicalEventsOn(date: EthiopianDate): LiturgicalItem[] {
  const jdn = ethiopianToJDN(date);
  const dow = jdnToWeekday(jdn);
  const yearItems = liturgicalYear(date.year);
  const active: LiturgicalItem[] = [];

  for (const item of yearItems) {
    const startJdn = ethiopianToJDN(item.start);
    const endJdn = item.end ? ethiopianToJDN(item.end) : startJdn;
    if (jdn >= startJdn && jdn <= endJdn) active.push(item);
  }

  if (dow === 3 || dow === 5) {
    active.push({
      id: 'weekly-fast',
      name: dow === 3 ? 'የረቡዕ ጾም' : 'የዓርብ ጾም',
      kind: 'fast',
      start: date,
      description: dow === 3
        ? 'ረቡዕ — ጌታችን የተያዘበት ቀን መታሰቢያ ጾም።'
        : 'ዓርብ — የጌታችን ስቅለት መታሰቢያ ጾም።',
      computed: false,
      intensity: 'weekly',
    });
  }

  for (const c of MONTHLY_COMMEMORATIONS) {
    if (date.day === c.day) {
      active.push({
        id: `monthly-${c.day}`,
        name: `${c.name} — ${c.note}`,
        kind: 'commemoration',
        start: date,
        description: `${ethiopianMonthName(date.month)} ${date.day} ቀን የሚከበር ወርሃዊ መታሰቢያ።`,
        computed: false,
      });
    }
  }

  return active;
}

export interface UpcomingEvent {
  item: LiturgicalItem;
  startJdn: number;
  daysAway: number;
}

/** Next `limit` liturgical events after `date`, including weekly/monthly ones. */
export function upcomingEvents(date: EthiopianDate, limit = 5): UpcomingEvent[] {
  const fromJdn = ethiopianToJDN(date);
  const found: UpcomingEvent[] = [];
  for (let offset = 0; offset <= 370 && found.length < limit * 3; offset += 1) {
    const current = jdnToEthiopian(fromJdn + offset);
    for (const item of liturgicalEventsOn(current)) {
      if (item.kind === 'fast' && item.intensity === 'weekly') continue;
      const startJdn = ethiopianToJDN(item.start);
      if (startJdn < fromJdn) continue; // already begun before the reference date
      if (found.some((f) => f.item.id === item.id)) continue;
      found.push({ item, startJdn, daysAway: startJdn - fromJdn });
      if (found.length >= limit * 3) break;
    }
  }
  return found.sort((a, b) => a.startJdn - b.startJdn).slice(0, limit);
}

export function currentSeason(date: EthiopianDate): string {
  const active = liturgicalEventsOn(date).filter((i) => i.kind === 'fast');
  if (active.length > 0) return active[0].name;
  const upcoming = upcomingEvents(date, 1);
  if (upcoming.length > 0 && upcoming[0].item.kind === 'feast') {
    return `ወደ ${upcoming[0].item.name} ${upcoming[0].daysAway} ቀን`;
  }
  return 'የተራ የመንፈሳዊ ሕይወት ወቅት';
}

export function pagumeDays(ecYear: number): number {
  return isEthiopianLeapYear(ecYear) ? 6 : 5;
}

export function addDays(date: EthiopianDate, days: number): EthiopianDate {
  return addEthiopianDays(date, days);
}
