/**
 * NUZAZE — Ethiopian ⇄ Gregorian calendar conversion.
 *
 * Date conversion (arithmetic) is deliberately separated from liturgical
 * calculations (feasts & fasting seasons), which live in `calendarData.ts`.
 *
 * Conversion is based on the Amete Mihret epoch (JDN 1724221 = 1 Meskerem 1 A.M.)
 * and the 4-year leap cycle (every Ethiopian year Y with Y mod 4 = 3 is a leap
 * year, gaining a 6th day of Pagume). Verified against published anchors in
 * tests/ethiopianCalendar.test.ts.
 */

export const ETHIOPIAN_MONTHS = [
  'መስከረም', 'ጥቅምት', 'ኅዳር', 'ታኅሣሥ', 'ጥር', 'የካቲት',
  'መጋቢት', 'ሚያዝያ', 'ግንቦት', 'ሰኔ', 'ሐምሌ', 'ነሐሴ', 'ጳጉሜን',
] as const;

export const ETHIOPIAN_MONTHS_EN = [
  'Meskerem', 'Tikimt', 'Hidar', 'Tahsas', 'Tir', 'Yekatit',
  'Megabit', 'Miazia', 'Ginbot', 'Sene', 'Hamle', 'Nehase', 'Pagume',
] as const;

export const WEEKDAYS_AM = ['እሑድ', 'ሰኞ', 'ማክሰኞ', 'ረቡዕ', 'ሐሙስ', 'ዓርብ', 'ቅዳሜ'] as const;
export const WEEKDAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

export const GREGORIAN_MONTHS_AM = [
  'ጃንዩወሪ', 'ፌብሩወሪ', 'ማርች', 'ኤፕሪል', 'ሜይ', 'ጁን',
  'ጁላይ', 'ኦገስት', 'ሴፕቴምበር', 'ኦክቶበር', 'ኖቬምበር', 'ዲሴምበር',
] as const;

const JD_EPOCH_OFFSET = 1723856; // Amete Mihret epoch

export const AMHARIC_DIGITS = ['፩', '፪', '፫', '፬', '፭', '፮', '፯', '፰', '፱'] as const;

export interface EthiopianDate {
  year: number;
  month: number; // 1..13
  day: number; // 1..30 (Pagume 1..5/6)
}

export interface GregorianDate {
  year: number;
  month: number; // 1..12
  day: number;
}

const mod = (a: number, b: number): number => ((a % b) + b) % b;

export function isEthiopianLeapYear(year: number): boolean {
  return mod(year, 4) === 3;
}

export function daysInEthiopianMonth(year: number, month: number): number {
  if (month === 13) return isEthiopianLeapYear(year) ? 6 : 5;
  return 30;
}

/** Julian Day Number from a Gregorian calendar date (proleptic Gregorian). */
export function gregorianToJDN({ year, month, day }: GregorianDate): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

export function jdnToGregorian(jdn: number): GregorianDate {
  const a = jdn + 32044;
  const b = Math.floor((4 * a + 3) / 146097);
  const c = a - Math.floor((146097 * b) / 4);
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);
  return {
    day: e - Math.floor((153 * m + 2) / 5) + 1,
    month: m + 3 - 12 * Math.floor(m / 10),
    year: 100 * b + d - 4800 + Math.floor(m / 10),
  };
}

export function ethiopianToJDN({ year, month, day }: EthiopianDate): number {
  return (
    JD_EPOCH_OFFSET +
    365 +
    365 * (year - 1) +
    Math.floor(year / 4) +
    30 * month +
    day -
    31
  );
}

export function jdnToEthiopian(jdn: number): EthiopianDate {
  const r = mod(jdn - JD_EPOCH_OFFSET, 1461);
  const n = mod(r, 365) + 365 * Math.floor(r / 1460);
  return {
    year:
      4 * Math.floor((jdn - JD_EPOCH_OFFSET) / 1461) +
      Math.floor(r / 365) -
      Math.floor(r / 1460),
    month: Math.floor(n / 30) + 1,
    day: mod(n, 30) + 1,
  };
}

export function gregorianToEthiopian(date: GregorianDate): EthiopianDate {
  return jdnToEthiopian(gregorianToJDN(date));
}

export function ethiopianToGregorian(date: EthiopianDate): GregorianDate {
  return jdnToGregorian(ethiopianToJDN(date));
}

export function todayEthiopian(now: Date = new Date()): EthiopianDate {
  return gregorianToEthiopian({
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  });
}

/** Day of week: 0 = Sunday … 6 = Saturday. */
export function jdnToWeekday(jdn: number): number {
  return mod(jdn + 1, 7);
}

export function weekdayAm(jdn: number): string {
  return WEEKDAYS_AM[jdnToWeekday(jdn)];
}

export function addEthiopianDays(date: EthiopianDate, days: number): EthiopianDate {
  return jdnToEthiopian(ethiopianToJDN(date) + days);
}

export function compareEthiopian(a: EthiopianDate, b: EthiopianDate): number {
  return ethiopianToJDN(a) - ethiopianToJDN(b);
}

export function ethiopianMonthName(month: number): string {
  return ETHIOPIAN_MONTHS[month - 1] ?? '';
}

/** Amharic numeral (፩, ፲፪, ፳፻፲፱ …) for elegant date display. */
export function toAmharicNumeral(value: number): string {
  if (!Number.isFinite(value) || value < 0) return '';
  if (value === 0) return '፩';
  const n = Math.floor(value);
  let out = '';
  const parts: Array<[number, string]> = [
    [10000, '፼'],
    [100, '፻'],
  ];
  let rest = n;
  for (const [unit, glyph] of parts) {
    const count = Math.floor(rest / unit);
    rest %= unit;
    if (count > 0) {
      out += (count === 1 ? '' : toAmharicNumeral(count)) + glyph;
    }
  }
  const tens = Math.floor(rest / 10);
  const ones = rest % 10;
  const tensGlyphs = ['', '፲', '፳', '፴', '፵', '፶', '፷', '፸', '፹', '፺'];
  out += tensGlyphs[tens] ?? '';
  out += ones > 0 ? AMHARIC_DIGITS[ones - 1] : '';
  return out || '፩';
}

export function formatEthiopian(date: EthiopianDate, opts: { numerals?: boolean } = {}): string {
  const name = ethiopianMonthName(date.month);
  if (opts.numerals) {
    return `${name} ${toAmharicNumeral(date.day)} ቀን ${toAmharicNumeral(date.year)} ዓ.ም`;
  }
  return `${name} ${date.day} ቀን ${date.year} ዓ.ም`;
}

export function formatEthiopianShort(date: EthiopianDate): string {
  return `${ethiopianMonthName(date.month)} ${date.day}፣ ${date.year} ዓ.ም`;
}

export function formatGregorian(date: GregorianDate, opts: { amharic?: boolean } = {}): string {
  if (opts.amharic) {
    return `${GREGORIAN_MONTHS_AM[date.month - 1]} ${date.day} ቀን ${date.year} ዓ.ዓ`;
  }
  return `${String(date.day).padStart(2, '0')}/${String(date.month).padStart(2, '0')}/${date.year}`;
}

/**
 * Ethiopian clock ("የኢትዮጵያ ሰዓት"): the day begins at 6:00 AM local time,
 * so 07:30 becomes 1:30 in Ethiopian hours.
 */
export function toEthiopianClock(hours24: number, minutes: number): string {
  const ethHour = mod(hours24 - 6, 12) === 0 ? 12 : mod(hours24 - 6, 12);
  return `${ethHour}:${String(minutes).padStart(2, '0')}`;
}

export function nextOccurrence(
  fromJdn: number,
  target: (jdn: number) => boolean,
  maxDays = 400,
): number | null {
  for (let i = 0; i <= maxDays; i += 1) {
    const jdn = fromJdn + i;
    if (target(jdn)) return jdn;
  }
  return null;
}
