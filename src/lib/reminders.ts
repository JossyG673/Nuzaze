/**
 * NUZAZE — Local reminders.
 *
 * While the app is open, reminders fire through the Notification API. Because a
 * web app cannot schedule OS-level alarms when it is closed, the user can also
 * export the same reminders as an .ics file, which the device calendar turns
 * into real alarms. Both paths are local — nothing is sent anywhere.
 */

import type { Reminder } from '../types/planner';

export async function requestNotificationPermission(): Promise<string> {
  if (typeof Notification === 'undefined') return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

let timer: number | null = null;
let firedKeys = new Set<string>();

function dayKey(now: Date): string {
  return now.toISOString().slice(0, 10);
}

export function scheduleLocalReminders(reminders: Reminder[]): void {
  if (timer !== null) {
    window.clearInterval(timer);
    timer = null;
  }
  if (typeof Notification === 'undefined') return;

  const tick = () => {
    if (Notification.permission !== 'granted') return;
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const key = `${dayKey(now)}-${hhmm}`;
    for (const reminder of reminders) {
      if (!reminder.enabled) continue;
      if (reminder.time !== hhmm) continue;
      if (reminder.frequency === 'weekly' && reminder.days && !reminder.days.includes(now.getDay())) continue;
      const fireKey = `${reminder.id}-${key}`;
      if (firedKeys.has(fireKey)) continue;
      firedKeys.add(fireKey);
      try {
        new Notification('ኑዛዜ — ማስታወሻ', { body: reminder.title, tag: reminder.id, icon: '/icons/icon-192.png' });
      } catch {
        /* notification failures must never break the app */
      }
    }
    if (firedKeys.size > 500) firedKeys = new Set([...firedKeys].slice(-200));
  };

  tick();
  timer = window.setInterval(tick, 30_000);
}

function icsDate(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}T${pad(date.getHours())}${pad(date.getMinutes())}00`;
}

const ICS_DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

export function exportRemindersIcs(reminders: Reminder[], startDate: Date = new Date()): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//NUZAZE//Spiritual Planner//AM',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:ኑዛዜ ማስታወሻዎች',
  ];
  for (const reminder of reminders) {
    if (!reminder.enabled) continue;
    const [hours, minutes] = reminder.time.split(':').map(Number);
    const start = new Date(startDate);
    start.setHours(hours || 6, minutes || 0, 0, 0);
    if (start.getTime() < Date.now()) start.setDate(start.getDate() + 1);
    const rule =
      reminder.frequency === 'weekly' && reminder.days && reminder.days.length > 0
        ? `RRULE:FREQ=WEEKLY;BYDAY=${reminder.days.map((day) => ICS_DAYS[day]).join(',')}`
        : 'RRULE:FREQ=DAILY';
    lines.push(
      'BEGIN:VEVENT',
      `UID:${reminder.id}@nuzaze.local`,
      `DTSTAMP:${icsDate(new Date())}`,
      `DTSTART:${icsDate(start)}`,
      'DURATION:PT5M',
      rule,
      `SUMMARY:${reminder.title.replace(/\n/g, ' ')}`,
      'DESCRIPTION:ኑዛዜ — የመንፈሳዊ ሕይወት ማስታወሻ. ሁሉም መረጃ በመሣሪያዎ ላይ ነው.',
      'BEGIN:VALARM',
      'TRIGGER:-PT0M',
      'ACTION:DISPLAY',
      `DESCRIPTION:${reminder.title.replace(/\n/g, ' ')}`,
      'END:VALARM',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
