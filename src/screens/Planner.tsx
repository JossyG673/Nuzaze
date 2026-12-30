import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { EmptyState, Field, Modal, Notice, Progress, Segmented } from '../components/ui';
import { useRecords, newId } from '../hooks/useRecords';
import { useApp } from '../state/appStore';
import { putRecord, deleteRecord } from '../lib/vault';
import { ACTIVITY_KINDS, type Activity, type ActivityKind, type CalendarEvent, type Goal, type Reminder, type WeeklyPlan } from '../types/planner';
import { addDaysISO, formatClock, todayISO, weekDates, weekStartISO, weekdayShortForISO, WEEKDAY_SHORT } from '../lib/datetime';
import {
  ETHIOPIAN_MONTHS,
  addEthiopianDays,
  ethiopianMonthName,
  ethiopianToGregorian,
  ethiopianToJDN,
  formatEthiopian,
  gregorianToEthiopian,
  jdnToWeekday,
  todayEthiopian,
  toAmharicNumeral,
  WEEKDAYS_AM,
} from '../lib/ethiopianCalendar';
import { liturgicalEventsOn, upcomingEvents, currentSeason } from '../lib/calendarData';
import { scheduleLocalReminders, requestNotificationPermission, exportRemindersIcs } from '../lib/reminders';
import { downloadText } from '../lib/download';

type Tab = 'today' | 'week' | 'goals' | 'reminders' | 'calendar';

const TABS: Array<{ value: Tab; label: string }> = [
  { value: 'today', label: 'ዛሬ' },
  { value: 'week', label: 'ሳምንት' },
  { value: 'goals', label: 'ግቦች' },
  { value: 'reminders', label: 'ማስታወሻ' },
  { value: 'calendar', label: 'ካላንደር' },
];

const VIRTUES = ['ምሕረት', 'ትሕትና', 'ቅንነት', 'ትዕግስት', 'ቸርነት', 'የጸሎት ቀጣይነት', 'ራስን መግዛት', 'ማስታረቅ'];

export function PlannerScreen() {
  const [params, setParams] = useSearchParams();
  const initial = (params.get('tab') as Tab) || 'today';
  const [tab, setTab] = useState<Tab>(TABS.some((t) => t.value === initial) ? initial : 'today');

  function changeTab(next: Tab) {
    setTab(next);
    setParams({ tab: next }, { replace: true });
  }

  return (
    <div className="page">
      <div className="page-head">
        <h1>የሕይወት እቅድ</h1>
        <p>ጸሎት፣ ንባብ፣ መልካም ሥራና የግል ግቦች። ግብ ውድድር አይደለም፤ ቀጣይነት ነው።</p>
        <p className="en-sub">Life plan · prayer, reading, goals and reminders</p>
      </div>

      <Segmented options={TABS} value={tab} onChange={changeTab} />

      {tab === 'today' ? <TodayTab /> : null}
      {tab === 'week' ? <WeekTab /> : null}
      {tab === 'goals' ? <GoalsTab /> : null}
      {tab === 'reminders' ? <RemindersTab /> : null}
      {tab === 'calendar' ? <CalendarTab /> : null}
    </div>
  );
}

/* --------------------------------- Today -------------------------------- */

function TodayTab() {
  const activities = useRecords<Activity>('activities');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<{ title: string; kind: ActivityKind; time: string }>({ title: '', kind: 'prayer', time: '06:30' });
  const showToast = useApp((state) => state.showToast);
  const today = todayISO();
  const eth = todayEthiopian();
  const events = liturgicalEventsOn(eth);
  const todays = activities.items.filter((activity) => activity.date === today);
  const done = todays.filter((activity) => activity.done).length;

  async function add() {
    if (!form.title.trim()) return;
    const now = new Date().toISOString();
    await putRecord('activities', {
      id: newId('act'),
      title: form.title.trim(),
      kind: form.kind,
      date: today,
      time: form.time,
      done: false,
      createdAt: now,
      updatedAt: now,
    } satisfies Activity);
    setForm({ title: '', kind: form.kind, time: form.time });
    setOpen(false);
    useApp.getState().bumpData();
  }

  function quickAdd(title: string, kind: ActivityKind) {
    setForm({ title, kind, time: kind === 'prayer' ? '06:30' : '19:00' });
    setOpen(true);
  }

  return (
    <div className="stack">
      <div className="card hero">
        <p className="muted" style={{ fontSize: '0.76rem' }}>{formatEthiopian(eth, { numerals: true })}</p>
        <h2 style={{ marginTop: 2 }}>{weekdayShortForISO(today)} · {currentSeason(eth)}</h2>
        {events.length > 0 ? (
          <div className="row wrap" style={{ gap: 6, marginTop: 8 }}>
            {events.map((event) => (
              <span key={event.id} className="tag gold">{event.name}</span>
            ))}
          </div>
        ) : null}
      </div>

      <div className="card">
        <div className="row-between">
          <div className="card-title"><Icon name="clock" size={18} className="icon" /> የዛሬ ተግባራት</div>
          <button className="btn small primary" onClick={() => setOpen(true)}>
            <Icon name="plus" size={15} /> ጨምር
          </button>
        </div>
        <div className="gold-rule" />
        {todays.length > 0 ? (
          <>
            <div className="row-between" style={{ marginBottom: 6 }}>
              <span className="tiny">{done} / {todays.length} ተጠናቅቋል</span>
            </div>
            <Progress value={(done / todays.length) * 100} />
          </>
        ) : null}

        {todays.length === 0 ? (
          <div className="stack" style={{ marginTop: 10 }}>
            <p className="muted" style={{ fontSize: '0.84rem' }}>ለዛሬ ተግባር የለም። ከሚከተሉት አንዱን መጀመር ትችላለህ፦</p>
            <div className="chips">
              <button className="chip" onClick={() => quickAdd('የጠዋት ጸሎት', 'prayer')}>የጠዋት ጸሎት</button>
              <button className="chip" onClick={() => quickAdd('የማታ ጸሎት', 'prayer')}>የማታ ጸሎት</button>
              <button className="chip" onClick={() => quickAdd('የመዝሙር ንባብ', 'reading')}>የመዝሙር ንባብ</button>
              <button className="chip" onClick={() => quickAdd('መልካም ሥራ', 'kindness')}>መልካም ሥራ</button>
            </div>
          </div>
        ) : (
          <div className="list" style={{ marginTop: 8 }}>
            {todays.map((activity) => (
              <div key={activity.id} className="list-item">
                <button
                  className="btn quiet"
                  aria-label={activity.done ? 'ወደ ላይ መልስ' : 'ጨርስ'}
                  onClick={async () => {
                    await putRecord('activities', { ...activity, done: !activity.done, updatedAt: new Date().toISOString() });
                    useApp.getState().bumpData();
                  }}
                >
                  <Icon name={activity.done ? 'checkCircle' : 'play'} size={20} />
                </button>
                <span className="grow">
                  <span style={{ display: 'block', fontSize: '0.88rem', fontWeight: 600, textDecoration: activity.done ? 'line-through' : 'none' }}>
                    {activity.title}
                  </span>
                  <span className="tiny">{ACTIVITY_KINDS.find((kind) => kind.id === activity.kind)?.label} · {formatClock(activity.time ?? '06:30')}</span>
                </span>
                <button
                  className="btn quiet"
                  aria-label="አጥፋ"
                  onClick={async () => {
                    await deleteRecord('activities', activity.id);
                    useApp.getState().bumpData();
                  }}
                >
                  <Icon name="trash" size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <Notice tone="info" icon="clock">
        ማስታወሻ ለመቀበል «ማስታወሻ» ትር ክፈት። መተግበሪያው ክፍት ሳለ ብቻ ማሳወቂያ ይላካል፤ ለተንቀሳቃሽ ስልክ ካላንደር ማስታወሻ መላክም ትችላለህ።
      </Notice>

      <Modal
        open={open}
        title="ተግባር ጨምር"
        onClose={() => setOpen(false)}
        actions={
          <>
            <button className="btn ghost grow" onClick={() => setOpen(false)}>ተወፍር</button>
            <button className="btn primary grow" onClick={() => void add()} disabled={!form.title.trim()}>አስቀምጥ</button>
          </>
        }
      >
        <div className="stack">
          <Field label="ርዕስ">
            <input className="input" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="ለምሳሌ፦ የጠዋት ጸሎት" />
          </Field>
          <Field label="ዓይነት">
            <select className="select" value={form.kind} onChange={(event) => setForm({ ...form, kind: event.target.value as ActivityKind })}>
              {ACTIVITY_KINDS.map((kind) => (
                <option key={kind.id} value={kind.id}>{kind.label}</option>
              ))}
            </select>
          </Field>
          <Field label="ሰዓት" hint={`የኢትዮጵያ ሰዓት አቆጣጠር በራስ-ሰር ይታያል`}>
            <input className="input" type="time" value={form.time} onChange={(event) => setForm({ ...form, time: event.target.value })} />
          </Field>
        </div>
      </Modal>
      <button className="sr-only" onClick={() => showToast('')} aria-hidden="true" />
    </div>
  );
}

/* ---------------------------------- Week -------------------------------- */

function WeekTab() {
  const activities = useRecords<Activity>('activities');
  const plans = useRecords<WeeklyPlan>('plans');
  const [weekStart, setWeekStart] = useState(weekStartISO());
  const dates = weekDates(weekStart);
  const plan = plans.items.find((item) => item.weekStart === weekStart);
  const [focus, setFocus] = useState(plan?.focus ?? '');
  const [notes, setNotes] = useState(plan?.notes ?? '');
  const showToast = useApp((state) => state.showToast);

  useEffect(() => {
    setFocus(plan?.focus ?? '');
    setNotes(plan?.notes ?? '');
  }, [plan?.id, weekStart]);

  async function savePlan() {
    const now = new Date().toISOString();
    await putRecord('plans', {
      id: plan?.id ?? newId('week'),
      weekStart,
      focus,
      notes,
      createdAt: plan?.createdAt ?? now,
      updatedAt: now,
    } satisfies WeeklyPlan);
    useApp.getState().bumpData();
    showToast('የሳምንቱ እቅድ ተቀምጧል');
  }

  return (
    <div className="stack">
      <div className="row-between">
        <button className="btn small ghost" onClick={() => setWeekStart(addDaysISO(weekStart, -7))}>
          <Icon name="chevronLeft" size={15} /> ያለፈ
        </button>
        <div className="center">
          <strong style={{ fontSize: '0.86rem' }}>
            {formatEthiopian(gregorianToEthiopian({ year: Number(dates[0].slice(0, 4)), month: Number(dates[0].slice(5, 7)), day: Number(dates[0].slice(8, 10)) }), { numerals: true })}
          </strong>
          <p className="tiny">→ {dates[6]}</p>
        </div>
        <button className="btn small ghost" onClick={() => setWeekStart(addDaysISO(weekStart, 7))}>
          ቀጣይ <Icon name="chevronRight" size={15} />
        </button>
      </div>

      <div className="card">
        <div className="card-title"><Icon name="calendar" size={18} className="icon" /> የሳምንቱ እይታ</div>
        <div className="gold-rule" />
        <div className="stack">
          {dates.map((date) => {
            const dayActivities = activities.items.filter((activity) => activity.date === date);
            const done = dayActivities.filter((activity) => activity.done).length;
            const eth = gregorianToEthiopian({ year: Number(date.slice(0, 4)), month: Number(date.slice(5, 7)), day: Number(date.slice(8, 10)) });
            return (
              <div key={date} className="row" style={{ gap: 10, padding: '6px 0', borderBottom: '1px solid var(--line)' }}>
                <span style={{ width: 42, fontSize: '0.74rem', color: 'var(--ink-faint)' }}>{weekdayShortForISO(date)}</span>
                <span className="grow">
                  <span style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600 }}>
                    {ethiopianMonthName(eth.month)} {eth.day}
                  </span>
                  <span className="tiny">
                    {dayActivities.length > 0 ? `${done}/${dayActivities.length} ተጠናቅቋል` : 'ተግባር የለም'}
                  </span>
                </span>
                <span className={`tag ${dayActivities.length > 0 && done === dayActivities.length ? 'forest' : ''}`}>{dayActivities.length}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="card">
        <div className="card-title"><Icon name="target" size={18} className="icon" /> የሳምንቱ ትኩረት</div>
        <div className="gold-rule" />
        <div className="stack">
          <Field label="የሳምንቱ ግብ">
            <input className="input" value={focus} onChange={(event) => setFocus(event.target.value)} placeholder="ለምሳሌ፦ በየቀኑ የጠዋት ጸሎት" />
          </Field>
          <Field label="ማስታወሻ">
            <textarea className="textarea" value={notes} onChange={(event) => setNotes(event.target.value)} rows={3} />
          </Field>
          <div className="chips">
            {WEEKDAY_SHORT.map((day) => (
              <span key={day} className="chip">{day}</span>
            ))}
          </div>
          <button className="btn primary block" onClick={() => void savePlan()}>አስቀምጥ</button>
        </div>
      </div>

      <Notice tone="info" icon="chart">
        የሳምንቱ ታሪክ ለማየት ወደ ኋላ መመለስ ትችላለህ። ቁጥሮቹ ለማበረታታት እንጂ ለውድድር አይደሉም።
      </Notice>
    </div>
  );
}

/* ---------------------------------- Goals ------------------------------- */

function GoalsTab() {
  const goals = useRecords<Goal>('goals');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', virtue: VIRTUES[0], target: 7, unit: 'days' as Goal['unit'] });
  const showToast = useApp((state) => state.showToast);

  async function add() {
    if (!form.title.trim()) return;
    const now = new Date().toISOString();
    await putRecord('goals', {
      id: newId('goal'),
      title: form.title.trim(),
      virtue: form.virtue,
      target: Math.max(1, form.target),
      progress: 0,
      unit: form.unit,
      active: true,
      createdAt: now,
      updatedAt: now,
    } satisfies Goal);
    setOpen(false);
    setForm({ title: '', virtue: VIRTUES[0], target: 7, unit: 'days' });
    useApp.getState().bumpData();
    showToast('ግቡ ተቀምጧል');
  }

  return (
    <div className="stack">
      <button className="btn primary block" onClick={() => setOpen(true)}>
        <Icon name="plus" size={16} /> አዲስ የመንፈሳዊ ግብ
      </button>

      {goals.items.length === 0 ? (
        <EmptyState icon="target" title="ግብ አልተቀመጠም" body="አንድ ትንሽ፣ ተጨባጭና ቀጣይ ግብ መጀመር ይበቃል።" />
      ) : (
        goals.items.map((goal) => (
          <div key={goal.id} className="card">
            <div className="row-between" style={{ alignItems: 'flex-start' }}>
              <div className="grow">
                <strong style={{ fontSize: '0.9rem' }}>{goal.title}</strong>
                <p className="tiny" style={{ marginTop: 2 }}>{goal.virtue} · {goal.progress}/{goal.target} {goal.unit === 'days' ? 'ቀናት' : 'ጊዜያት'}</p>
              </div>
              <span className={`tag ${goal.progress >= goal.target ? 'forest' : 'gold'}`}>
                {goal.progress >= goal.target ? 'ተጠናቅቋል' : 'በሂደት'}
              </span>
            </div>
            <div style={{ marginTop: 8 }}>
              <Progress value={goal.target ? (goal.progress / goal.target) * 100 : 0} />
            </div>
            <div className="row" style={{ gap: 8, marginTop: 10 }}>
              <button
                className="btn small ghost"
                onClick={async () => {
                  await putRecord('goals', { ...goal, progress: Math.max(0, goal.progress - 1), updatedAt: new Date().toISOString() });
                  useApp.getState().bumpData();
                }}
              >
                −
              </button>
              <button
                className="btn small primary grow"
                onClick={async () => {
                  await putRecord('goals', { ...goal, progress: Math.min(goal.target, goal.progress + 1), updatedAt: new Date().toISOString() });
                  useApp.getState().bumpData();
                }}
              >
                + ቀን ጨምር
              </button>
              <button
                className="btn small ghost"
                onClick={async () => {
                  await putRecord('goals', { ...goal, active: !goal.active, updatedAt: new Date().toISOString() });
                  useApp.getState().bumpData();
                }}
              >
                {goal.active ? 'አቁም' : 'ቀጥል'}
              </button>
              <button
                className="btn small ghost"
                aria-label="አጥፋ"
                onClick={async () => {
                  await deleteRecord('goals', goal.id);
                  useApp.getState().bumpData();
                }}
              >
                <Icon name="trash" size={15} />
              </button>
            </div>
          </div>
        ))
      )}

      <Modal
        open={open}
        title="አዲስ ግብ"
        onClose={() => setOpen(false)}
        actions={
          <>
            <button className="btn ghost grow" onClick={() => setOpen(false)}>ተወፍር</button>
            <button className="btn primary grow" onClick={() => void add()} disabled={!form.title.trim()}>አስቀምጥ</button>
          </>
        }
      >
        <div className="stack">
          <Field label="ግብ">
            <input className="input" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="ለምሳሌ፦ በየቀኑ ምስጋና" />
          </Field>
          <Field label="በጎ ልማድ">
            <select className="select" value={form.virtue} onChange={(event) => setForm({ ...form, virtue: event.target.value })}>
              {VIRTUES.map((virtue) => (
                <option key={virtue} value={virtue}>{virtue}</option>
              ))}
            </select>
          </Field>
          <div className="grid-2">
            <Field label="ግብ መጠን">
              <input className="input" type="number" min={1} value={form.target} onChange={(event) => setForm({ ...form, target: Number(event.target.value) })} />
            </Field>
            <Field label="መለኪያ">
              <select className="select" value={form.unit} onChange={(event) => setForm({ ...form, unit: event.target.value as Goal['unit'] })}>
                <option value="days">ቀናት</option>
                <option value="times">ጊዜያት</option>
              </select>
            </Field>
          </div>
          <Notice tone="info" icon="info">ግብ ራስን ለመግፋት ሳይሆን አቅጣጫ ለመስጠት ነው።</Notice>
        </div>
      </Modal>
    </div>
  );
}

/* -------------------------------- Reminders ----------------------------- */

function RemindersTab() {
  const reminders = useRecords<Reminder>('reminders');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<{ title: string; time: string; frequency: Reminder['frequency']; days: number[] }>({
    title: '',
    time: '06:30',
    frequency: 'daily',
    days: [0, 3, 5],
  });
  const showToast = useApp((state) => state.showToast);
  const [permission, setPermission] = useState<string>(typeof Notification !== 'undefined' ? Notification.permission : 'unsupported');

  useEffect(() => {
    scheduleLocalReminders(reminders.items);
  }, [reminders.items]);

  async function add() {
    if (!form.title.trim()) return;
    const now = new Date().toISOString();
    await putRecord('reminders', {
      id: newId('rem'),
      title: form.title.trim(),
      time: form.time,
      frequency: form.frequency,
      days: form.frequency === 'weekly' ? form.days : undefined,
      enabled: true,
      createdAt: now,
      updatedAt: now,
    } satisfies Reminder);
    setOpen(false);
    setForm({ title: '', time: '06:30', frequency: 'daily', days: [0, 3, 5] });
    useApp.getState().bumpData();
  }

  return (
    <div className="stack">
      <div className="card">
        <div className="row-between">
          <div className="card-title"><Icon name="bell" size={18} className="icon" /> ማሳወቂያ</div>
          <span className={`tag ${permission === 'granted' ? 'forest' : 'gold'}`}>
            {permission === 'granted' ? 'ተፈቅዷል' : permission === 'denied' ? 'ተከልክሏል' : permission === 'unsupported' ? 'አልተደገፈም' : 'አልተፈቀደም'}
          </span>
        </div>
        <p className="tiny" style={{ marginTop: 6 }}>
          ማሳወቂያ ለማግኘት ፈቃድ መስጠት ያስፈልጋል። መተግበሪያው ክፍት ሳለ ማሳወቂያ ይላካል፤ ዝግ ሲሆን የስልክ ካላንደር ማስታወሻ ይመረጣል።
        </p>
        <div className="row" style={{ gap: 8, marginTop: 10 }}>
          <button
            className="btn small ghost grow"
            onClick={async () => {
              const result = await requestNotificationPermission();
              setPermission(result);
              showToast(result === 'granted' ? 'ማሳወቂያ ተፈቅዷል' : 'ማሳወቂያ አልተፈቀደም');
            }}
          >
            ፈቃድ ጠይቅ
          </button>
          <button
            className="btn small ghost grow"
            onClick={() => {
              downloadText(exportRemindersIcs(reminders.items), 'nuzaze-reminders.ics', 'text/calendar;charset=utf-8');
              showToast('የካላንደር ፋይል ተዘጋጅቷል');
            }}
            disabled={reminders.items.length === 0}
          >
            <Icon name="calendar" size={15} /> ወደ ካላንደር
          </button>
        </div>
      </div>

      <button className="btn primary block" onClick={() => setOpen(true)}>
        <Icon name="plus" size={16} /> ማስታወሻ ጨምር
      </button>

      {reminders.items.length === 0 ? (
        <EmptyState icon="bell" title="ማስታወሻ የለም" body="የጸሎት፣ የንባብ ወይም የምርመራ ማስታወሻ ማዘጋጀት ትችላለህ።" />
      ) : (
        reminders.items.map((reminder) => (
          <div key={reminder.id} className="card">
            <div className="row-between">
              <div className="grow">
                <strong style={{ fontSize: '0.9rem' }}>{reminder.title}</strong>
                <p className="tiny" style={{ marginTop: 2 }}>
                  {formatClock(reminder.time)} · {reminder.frequency === 'daily' ? 'በየቀኑ' : `በ${(reminder.days ?? []).map((day) => WEEKDAY_SHORT[day]).join('፣ ')}`}
                </p>
              </div>
              <button
                className="btn small ghost"
                onClick={async () => {
                  await putRecord('reminders', { ...reminder, enabled: !reminder.enabled, updatedAt: new Date().toISOString() });
                  useApp.getState().bumpData();
                }}
              >
                {reminder.enabled ? 'አቁም' : 'አግብር'}
              </button>
            </div>
            <button
              className="btn small ghost"
              style={{ marginTop: 8 }}
              onClick={async () => {
                await deleteRecord('reminders', reminder.id);
                useApp.getState().bumpData();
              }}
            >
              <Icon name="trash" size={14} /> አጥፋ
            </button>
          </div>
        ))
      )}

      <Modal
        open={open}
        title="ማስታወሻ ጨምር"
        onClose={() => setOpen(false)}
        actions={
          <>
            <button className="btn ghost grow" onClick={() => setOpen(false)}>ተወፍር</button>
            <button className="btn primary grow" onClick={() => void add()} disabled={!form.title.trim()}>አስቀምጥ</button>
          </>
        }
      >
        <div className="stack">
          <Field label="ርዕስ">
            <input className="input" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="ለምሳሌ፦ የጠዋት ጸሎት" />
          </Field>
          <Field label="ሰዓት">
            <input className="input" type="time" value={form.time} onChange={(event) => setForm({ ...form, time: event.target.value })} />
          </Field>
          <Field label="ድግግሞሽ">
            <select className="select" value={form.frequency} onChange={(event) => setForm({ ...form, frequency: event.target.value as Reminder['frequency'] })}>
              <option value="daily">በየቀኑ</option>
              <option value="weekly">በየሳምንቱ</option>
            </select>
          </Field>
          {form.frequency === 'weekly' ? (
            <Field label="ቀናት">
              <div className="chips">
                {WEEKDAY_SHORT.map((day, index) => (
                  <button
                    key={day}
                    className={`chip${form.days.includes(index) ? ' active' : ''}`}
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        days: prev.days.includes(index) ? prev.days.filter((d) => d !== index) : [...prev.days, index],
                      }))
                    }
                  >
                    {day}
                  </button>
                ))}
              </div>
            </Field>
          ) : null}
        </div>
      </Modal>
    </div>
  );
}

/* -------------------------------- Calendar ------------------------------ */

function CalendarTab() {
  const today = todayEthiopian();
  const [cursor, setCursor] = useState({ year: today.year, month: today.month });
  const [selected, setSelected] = useState<string>(`${today.year}-${today.month}-${today.day}`);
  const events = useRecords<CalendarEvent>('events');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', kind: 'personal' as CalendarEvent['kind'] });

  const monthName = ethiopianMonthName(cursor.month);
  const firstJdn = ethiopianToJDN({ year: cursor.year, month: cursor.month, day: 1 });
  const startWeekday = jdnToWeekday(firstJdn);
  const daysInMonth = cursor.month === 13 ? (cursor.year % 4 === 3 ? 6 : 5) : 30;
  const cells = useMemo(() => {
    const list: Array<{ day: number } | null> = Array.from({ length: startWeekday }, () => null);
    for (let day = 1; day <= daysInMonth; day += 1) list.push({ day });
    return list;
  }, [startWeekday, daysInMonth]);

  const selectedParts = selected.split('-').map(Number);
  const selectedEth = { year: selectedParts[0], month: selectedParts[1], day: selectedParts[2] };
  const selectedEvents = liturgicalEventsOn(selectedEth);
  const selectedIso = (() => {
    const greg = ethiopianToGregorian(selectedEth);
    return `${greg.year}-${String(greg.month).padStart(2, '0')}-${String(greg.day).padStart(2, '0')}`;
  })();
  const personalEvents = events.items.filter((event) => event.date === selectedIso);
  const nextEvents = upcomingEvents(today, 4);

  async function addEvent() {
    if (!form.title.trim()) return;
    const now = new Date().toISOString();
    await putRecord('events', {
      id: newId('evt'),
      title: form.title.trim(),
      date: selectedIso,
      kind: form.kind,
      createdAt: now,
      updatedAt: now,
    } satisfies CalendarEvent);
    setOpen(false);
    setForm({ title: '', kind: 'personal' });
    useApp.getState().bumpData();
  }

  function shiftMonth(delta: number) {
    setCursor((prev) => {
      let month = prev.month + delta;
      let year = prev.year;
      if (month > 13) {
        month = 1;
        year += 1;
      } else if (month < 1) {
        month = 13;
        year -= 1;
      }
      return { year, month };
    });
  }

  return (
    <div className="stack">
      <div className="card">
        <div className="row-between">
          <button className="btn small ghost" onClick={() => shiftMonth(-1)} aria-label="ያለፈ ወር">
            <Icon name="chevronLeft" size={16} />
          </button>
          <div className="center">
            <strong>{monthName} {cursor.year}</strong>
            <p className="tiny">{ETHIOPIAN_MONTHS[cursor.month - 1]} · {cursor.year} ዓ.ም</p>
          </div>
          <button className="btn small ghost" onClick={() => shiftMonth(1)} aria-label="ቀጣይ ወር">
            <Icon name="chevronRight" size={16} />
          </button>
        </div>
        <div className="gold-rule" />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, marginBottom: 4 }}>
          {WEEKDAYS_AM.map((day) => (
            <span key={day} className="tiny center">{day.slice(0, 1)}</span>
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
          {cells.map((cell, index) => {
            if (!cell) return <span key={`empty-${index}`} />;
            const eth = { year: cursor.year, month: cursor.month, day: cell.day };
            const key = `${eth.year}-${eth.month}-${eth.day}`;
            const dayEvents = liturgicalEventsOn(eth);
            const isToday = eth.year === today.year && eth.month === today.month && eth.day === today.day;
            const isSelected = key === selected;
            return (
              <button
                key={key}
                onClick={() => setSelected(key)}
                style={{
                  aspectRatio: '1',
                  borderRadius: 10,
                  border: `1px solid ${isSelected ? 'var(--gold)' : 'var(--line)'}`,
                  background: isToday ? 'var(--brand)' : isSelected ? 'var(--gold-soft)' : 'var(--surface)',
                  color: isToday ? 'var(--brand-ink)' : 'var(--ink)',
                  fontSize: '0.78rem',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 2,
                }}
              >
                <span>{cell.day}</span>
                {dayEvents.length > 0 ? (
                  <span style={{ width: 4, height: 4, borderRadius: 2, background: isToday ? 'var(--gold)' : 'var(--gold)' }} />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      <div className="card">
        <div className="row-between">
          <div className="card-title">
            <Icon name="calendar" size={18} className="icon" /> {formatEthiopian(selectedEth, { numerals: true })}
          </div>
          <button className="btn small ghost" onClick={() => setOpen(true)}>
            <Icon name="plus" size={15} /> ክስተት
          </button>
        </div>
        <div className="gold-rule" />
        {selectedEvents.length === 0 && personalEvents.length === 0 ? (
          <p className="muted" style={{ fontSize: '0.84rem' }}>በዚህ ቀን የተመዘገበ ክስተት የለም።</p>
        ) : (
          <div className="list">
            {selectedEvents.map((event) => (
              <div key={event.id} className="list-item">
                <Icon name={event.kind === 'fast' ? 'flame' : event.kind === 'feast' ? 'cross' : 'heart'} size={17} className="icon" />
                <span className="grow">
                  <span style={{ display: 'block', fontSize: '0.86rem', fontWeight: 600 }}>{event.name}</span>
                  <span className="tiny">{event.description}</span>
                </span>
                {event.computed ? <span className="tag info">በስሌት</span> : null}
              </div>
            ))}
            {personalEvents.map((event) => (
              <div key={event.id} className="list-item">
                <Icon name="note" size={17} className="icon" />
                <span className="grow" style={{ fontSize: '0.86rem' }}>{event.title}</span>
                <button
                  className="btn quiet"
                  aria-label="አጥፋ"
                  onClick={async () => {
                    await deleteRecord('events', event.id);
                    useApp.getState().bumpData();
                  }}
                >
                  <Icon name="trash" size={15} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-title"><Icon name="clock" size={18} className="icon" /> የሚመጡ በዓላትና ጾሞች</div>
        <div className="gold-rule" />
        <div className="list">
          {nextEvents.map((event) => (
            <div key={event.item.id} className="list-item">
              <Icon name={event.item.kind === 'fast' ? 'flame' : 'cross'} size={16} className="icon" />
              <span className="grow">
                <span style={{ display: 'block', fontSize: '0.86rem', fontWeight: 600 }}>{event.item.name}</span>
                <span className="tiny">{formatEthiopian(event.item.start)} · {event.daysAway} ቀን</span>
              </span>
            </div>
          ))}
        </div>
        <p className="tiny" style={{ marginTop: 8 }}>
          ተንቀሳቃሽ በዓላት በስሌት የተገኙ ናቸው፤ ከቤተክርስቲያን የዘመን መርሐ ግብር ጋር ማመሳከር ያስፈልጋል።
        </p>
      </div>

      <button
        className="btn ghost block"
        onClick={() => {
          const next = addEthiopianDays(today, 0);
          setCursor({ year: next.year, month: next.month });
          setSelected(`${next.year}-${next.month}-${next.day}`);
        }}
      >
        ወደ ዛሬ ተመለስ ({toAmharicNumeral(today.year)} ዓ.ም)
      </button>

      <Modal
        open={open}
        title="የግል ክስተት"
        subtitle={formatEthiopian(selectedEth)}
        onClose={() => setOpen(false)}
        actions={
          <>
            <button className="btn ghost grow" onClick={() => setOpen(false)}>ተወፍር</button>
            <button className="btn primary grow" onClick={() => void addEvent()} disabled={!form.title.trim()}>አስቀምጥ</button>
          </>
        }
      >
        <div className="stack">
          <Field label="ርዕስ">
            <input className="input" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
          </Field>
          <Field label="ዓይነት">
            <select className="select" value={form.kind} onChange={(event) => setForm({ ...form, kind: event.target.value as CalendarEvent['kind'] })}>
              <option value="personal">የግል</option>
              <option value="church">የቤተክርስቲያን</option>
            </select>
          </Field>
        </div>
      </Modal>
    </div>
  );
}
