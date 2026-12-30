/**
 * NUZAZE — Android widget projection (optional native shell).
 *
 * A browser cannot render Android home-screen widgets. When the app is hosted in
 * a native WebView shell (see docs/android-widgets.md), that shell may expose
 * `window.NuzazeWidgetBridge.publish(projection)`. This module publishes a
 * deliberately small, non-sensitive projection:
 *
 *   • Ethiopian date + weekday + season
 *   • today's activity counts and the first two activity titles
 *   • the next enabled reminder
 *   • whether the vault is locked
 *
 * It never publishes examination answers, concerns, journal text, reports,
 * priest notes or assistant messages. When no bridge exists (the normal web
 * case) it is a no-op.
 */

import { listRecords } from './vault';
import { todayEthiopian, formatEthiopian } from './ethiopianCalendar';
import { currentSeason } from './calendarData';
import { todayISO, weekdayShortForISO } from './datetime';
import type { Activity, Reminder } from '../types/planner';

export interface WidgetProjection {
  ethiopianDate: string;
  weekday: string;
  season: string;
  activitiesDone: number;
  activitiesTotal: number;
  nextActivities: Array<{ title: string; time: string }>;
  nextReminder?: { title: string; time: string };
  locked: boolean;
  generatedAt: string;
}

interface WidgetBridge {
  publish: (projection: WidgetProjection) => void;
}

function bridge(): WidgetBridge | undefined {
  const candidate = (globalThis as { NuzazeWidgetBridge?: Partial<WidgetBridge> }).NuzazeWidgetBridge;
  return typeof candidate?.publish === 'function' ? (candidate as WidgetBridge) : undefined;
}

function minutesOf(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return (Number.isFinite(hours) ? hours : 6) * 60 + (Number.isFinite(minutes) ? minutes : 0);
}

export async function publishWidgetProjection(locked: boolean): Promise<void> {
  const target = bridge();
  if (!target) return;

  const eth = todayEthiopian();
  const projection: WidgetProjection = {
    ethiopianDate: formatEthiopian(eth, { numerals: true }),
    weekday: weekdayShortForISO(todayISO()),
    season: currentSeason(eth),
    activitiesDone: 0,
    activitiesTotal: 0,
    nextActivities: [],
    locked,
    generatedAt: new Date().toISOString(),
  };

  if (!locked) {
    try {
      const activities = (await listRecords<Activity>('activities')).filter((item) => item.date === todayISO());
      projection.activitiesDone = activities.filter((item) => item.done).length;
      projection.activitiesTotal = activities.length;
      projection.nextActivities = activities
        .filter((item) => !item.done)
        .sort((a, b) => minutesOf(a.time ?? '06:30') - minutesOf(b.time ?? '06:30'))
        .slice(0, 2)
        .map((item) => ({ title: item.title, time: item.time ?? '06:30' }));

      const reminders = (await listRecords<Reminder>('reminders')).filter((item) => item.enabled);
      const next = reminders.sort((a, b) => minutesOf(a.time) - minutesOf(b.time))[0];
      if (next) projection.nextReminder = { title: next.title, time: next.time };
    } catch {
      // Locked/blocked storage must never break the app; publish the safe subset.
    }
  }

  try {
    target.publish(projection);
  } catch {
    /* the native bridge is best-effort */
  }
}
