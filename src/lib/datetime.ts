/** NUZAZE — small date/time helpers shared by planner, journal and home. */
import { toEthiopianClock } from './ethiopianCalendar';

export function todayISO(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isoToDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function addDaysISO(iso: string, days: number): string {
  const date = isoToDate(iso);
  date.setDate(date.getDate() + days);
  return todayISO(date);
}

/** Monday-based week start. */
export function weekStartISO(iso: string = todayISO()): string {
  const date = isoToDate(iso);
  const day = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - day);
  return todayISO(date);
}

export function weekDates(startISO: string): string[] {
  return Array.from({ length: 7 }, (_, index) => addDaysISO(startISO, index));
}

export const WEEKDAY_SHORT = ['እሑድ', 'ሰኞ', 'ማክሰኞ', 'ረቡዕ', 'ሐሙስ', 'ዓርብ', 'ቅዳሜ'];

export function weekdayShortForISO(iso: string): string {
  return WEEKDAY_SHORT[isoToDate(iso).getDay()];
}

export function amharicTime(_iso: string, hour24: number, minute: number): string {
  return `${toEthiopianClock(hour24, minute)} ሰዓት`;
}

export function formatClock(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  return `${toEthiopianClock(h, m)} ሰዓት (${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')})`;
}

export function greetingForHour(hour: number): string {
  if (hour < 5) return 'የሌሊት ሰላምታ';
  if (hour < 12) return 'እንደምን አደሩ';
  if (hour < 16) return 'እንደምን ዋሉ';
  if (hour < 19) return 'እንደምን አመሹ';
  return 'የምሽት ሰላምታ';
}

export function relativeAmharic(iso: string): string {
  const then = new Date(iso).getTime();
  const diff = Date.now() - then;
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return 'አሁን';
  if (minutes < 60) return `${minutes} ደቂቃ በፊት`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} ሰዓት በፊት`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} ቀን በፊት`;
  return iso.slice(0, 10);
}
