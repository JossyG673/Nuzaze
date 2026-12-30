import { describe, expect, it } from 'vitest';
import {
  ethiopianToGregorian,
  ethiopianToJDN,
  formatEthiopian,
  gregorianToEthiopian,
  gregorianToJDN,
  isEthiopianLeapYear,
  jdnToEthiopian,
  jdnToWeekday,
  toAmharicNumeral,
  toEthiopianClock,
  todayEthiopian,
  weekdayAm,
} from '../src/lib/ethiopianCalendar';

describe('Ethiopian calendar conversion', () => {
  it('maps the Amete Mihret epoch (1 Meskerem 1 A.M.)', () => {
    expect(ethiopianToJDN({ year: 1, month: 1, day: 1 })).toBe(1724221);
    expect(jdnToEthiopian(1724221)).toEqual({ year: 1, month: 1, day: 1 });
  });

  // Published anchors: Ethiopian New Year dates in the Gregorian calendar.
  const newYearAnchors: Array<[number, number, number]> = [
    [2015, 2022, 11],
    [2016, 2023, 12],
    [2017, 2024, 11],
    [2018, 2025, 11],
    [2019, 2026, 11],
    [2020, 2027, 12],
  ];

  it.each(newYearAnchors)('1 Meskerem %i = %i-%i-11/12 (Gregorian)', (ec, gy, gd) => {
    expect(ethiopianToGregorian({ year: ec, month: 1, day: 1 })).toEqual({
      year: gy,
      month: 9,
      day: gd,
    });
    expect(gregorianToEthiopian({ year: gy, month: 9, day: gd })).toEqual({
      year: ec,
      month: 1,
      day: 1,
    });
  });

  it('converts Ethiopian Christmas (ታኅሣሥ 29) to 7 January', () => {
    expect(ethiopianToGregorian({ year: 2018, month: 4, day: 29 })).toEqual({
      year: 2026,
      month: 1,
      day: 7,
    });
  });

  it('converts Timkat (ጥር 11) to 19 January', () => {
    expect(ethiopianToGregorian({ year: 2018, month: 5, day: 11 })).toEqual({
      year: 2026,
      month: 1,
      day: 19,
    });
  });

  it('round-trips every day across a 5-year window', () => {
    const start = gregorianToJDN({ year: 2023, month: 1, day: 1 });
    for (let i = 0; i < 365 * 5; i += 1) {
      const jdn = start + i;
      const eth = jdnToEthiopian(jdn);
      expect(ethiopicRoundTrip(eth)).toBe(jdn);
      expect(eth.month).toBeGreaterThanOrEqual(1);
      expect(eth.month).toBeLessThanOrEqual(13);
    }
  });

  it('handles Pagume in leap years', () => {
    expect(isEthiopianLeapYear(2019)).toBe(true);
    expect(isEthiopianLeapYear(2018)).toBe(false);
    const pagume6 = ethiopianToGregorian({ year: 2019, month: 13, day: 6 });
    // 1 Meskerem 2020 falls on 12 Sept 2027, so ጳጉሜ 6 2019 is the day before.
    expect(pagume6).toEqual({ year: 2027, month: 9, day: 11 });
    expect(gregorianToEthiopian(pagume6)).toEqual({ year: 2019, month: 13, day: 6 });
  });

  it('reports weekdays correctly', () => {
    // 2026-12-30 is a Wednesday.
    const jdn = gregorianToJDN({ year: 2026, month: 12, day: 30 });
    expect(jdnToWeekday(jdn)).toBe(3);
    expect(weekdayAm(jdn)).toBe('ረቡዕ');
  });

  it('formats dates in Amharic', () => {
    const date = todayEthiopian(new Date(Date.UTC(2026, 11, 30)));
    expect(formatEthiopian({ year: 2019, month: 4, day: 21 })).toBe('ታኅሣሥ 21 ቀን 2019 ዓ.ም');
    expect(formatEthiopian({ year: 2019, month: 4, day: 21 }, { numerals: true })).toBe(
      'ታኅሣሥ ፳፩ ቀን ፳፻፲፱ ዓ.ም',
    );
    expect(date.year).toBe(2019);
  });

  it('renders Amharic numerals', () => {
    expect(toAmharicNumeral(1)).toBe('፩');
    expect(toAmharicNumeral(11)).toBe('፲፩');
    expect(toAmharicNumeral(21)).toBe('፳፩');
    expect(toAmharicNumeral(100)).toBe('፻');
    expect(toAmharicNumeral(2019)).toBe('፳፻፲፱');
    expect(toAmharicNumeral(12)).toBe('፲፪');
  });

  it('converts to Ethiopian clock hours', () => {
    expect(toEthiopianClock(7, 30)).toBe('1:30');
    expect(toEthiopianClock(6, 0)).toBe('12:00');
    expect(toEthiopianClock(18, 5)).toBe('12:05');
    expect(toEthiopianClock(5, 59)).toBe('11:59');
  });
});

function ethiopicRoundTrip(eth: { year: number; month: number; day: number }): number {
  return ethiopianToJDN(eth);
}
