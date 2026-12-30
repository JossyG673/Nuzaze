import { useMemo, useState } from 'react';
import { Icon } from '../../components/Icon';
import { Notice } from '../../components/ui';
import { newId } from '../../hooks/useRecords';
import { putRecord } from '../../lib/vault';
import { useApp } from '../../state/appStore';
import { todayISO } from '../../lib/datetime';
import type { Activity, ActivityKind, Reminder } from '../../types/planner';
import { generateRoutine, type RoutineBlock, type RoutineFocus, type RoutinePlan } from '../../ai/engines/routine';
import { runAI } from '../../ai/routing';
import type { AIOutcome } from '../../ai/types';
import { AIStatusChip, CitationList, ConsentGate } from '../../components/ai';
import { useAI } from '../../ai/useAI';

const FOCUS_OPTIONS: Array<{ id: RoutineFocus; label: string }> = [
  { id: 'prayer', label: 'ጸሎት' },
  { id: 'scripture', label: 'ንባብ' },
  { id: 'fasting', label: 'ጾም' },
  { id: 'charity', label: 'ምጽዋት' },
  { id: 'family', label: 'ቤተሰብ' },
  { id: 'rest', label: 'እረፍት' },
];

const KIND_MAP: Record<RoutineBlock['kind'], ActivityKind> = {
  prayer: 'prayer',
  scripture: 'reading',
  fasting: 'other',
  charity: 'kindness',
  family: 'other',
  rest: 'other',
  review: 'reflection',
};

export function RoutineScreen() {
  const { ai } = useAI();
  const showToast = useApp((state) => state.showToast);
  const [minutes, setMinutes] = useState(10);
  const [days, setDays] = useState(5);
  const [focus, setFocus] = useState<RoutineFocus[]>(['prayer', 'scripture']);
  const [outcome, setOutcome] = useState<AIOutcome<RoutinePlan> | null>(null);
  const [blocks, setBlocks] = useState<RoutineBlock[]>([]);
  const [paused, setPaused] = useState(false);
  const [withReminder, setWithReminder] = useState(false);
  const [reminderTime, setReminderTime] = useState('07:00');
  const [busy, setBusy] = useState(false);

  const totalMinutes = useMemo(() => blocks.reduce((sum, block) => sum + block.minutes, 0), [blocks]);

  function toggleFocus(value: RoutineFocus) {
    setFocus((current) => (current.includes(value) ? current.filter((item) => item !== value) : [...current, value]));
  }

  async function build() {
    setBusy(true);
    const result = await runAI<RoutinePlan>({
      feature: 'routine',
      settings: ai,
      language: ai.language,
      local: () => generateRoutine({ minutesPerDay: minutes, daysPerWeek: days, focus, language: ai.language }),
    });
    setOutcome(result);
    setBlocks(result.data?.blocks ?? []);
    setPaused(false);
    setBusy(false);
  }

  async function savePlan() {
    if (blocks.length === 0) return;
    const now = new Date().toISOString();
    const start = new Date();
    for (const block of blocks) {
      const date = new Date(start);
      date.setDate(start.getDate() + (block.day - 1));
      const activity: Activity = {
        id: newId('routine'),
        title: paused ? `${block.title} (ቆሟል)` : block.title,
        kind: KIND_MAP[block.kind],
        date: todayISO(date),
        time: block.slot === 'ጠዋት' ? '07:00' : block.slot === 'ማታ' ? '19:00' : undefined,
        done: false,
        notes: block.detail,
        createdAt: now,
        updatedAt: now,
      };
      await putRecord('activities', activity);
    }
    if (withReminder) {
      const reminder: Reminder = {
        id: newId('routine-reminder'),
        title: 'የNUZAZE መንፈሳዊ እቅድ',
        time: reminderTime,
        frequency: 'daily',
        enabled: !paused,
        createdAt: now,
        updatedAt: now,
      };
      await putRecord('reminders', reminder);
    }
    useApp.getState().bumpData();
    showToast(`ወደ «የሕይወት እቅድ» ${blocks.length} ተግባራት ተጨመሩ`);
  }

  return (
    <div className="page">
      <div className="page-head">
        <h1>መንፈሳዊ የሕይወት እቅድ</h1>
        <p>ካለህ ጊዜና ፍላጎት አንሶ ቀላል፣ የሚታረም የሳምንት ልማድ።</p>
        <p className="en-sub">Routine generator · editable · no streaks or rankings</p>
      </div>

      <div className="row wrap" style={{ gap: 6 }}>
        <AIStatusChip status="offline-local" />
        <span className="tag gold">ደረጃ የለም</span>
      </div>

      <ConsentGate feature="routine" />

      <Notice tone="info" icon="leaf">
        እቅዱ ማስገደጃ አይደለም። የተሳካ/ያልተሳካ ነጥብ የለም፤ ቀን ካለፈ ራስን መውቀቅ አያስፈልግም።
      </Notice>

      <div className="card">
        <div className="row" style={{ gap: 10 }}>
          <label className="field grow">
            <span className="tiny">በቀን ደቂቃ</span>
            <input className="input" type="number" min={5} max={120} value={minutes} onChange={(event) => setMinutes(Number(event.target.value))} />
          </label>
          <label className="field grow">
            <span className="tiny">በሳምንት ቀን</span>
            <input className="input" type="number" min={2} max={7} value={days} onChange={(event) => setDays(Number(event.target.value))} />
          </label>
        </div>
        <p className="card-sub" style={{ marginTop: 8 }}>ትኩረት</p>
        <div className="chips">
          {FOCUS_OPTIONS.map((option) => (
            <button key={option.id} className={`chip${focus.includes(option.id) ? ' active' : ''}`} onClick={() => toggleFocus(option.id)}>
              {option.label}
            </button>
          ))}
        </div>
        <button className="btn primary" style={{ marginTop: 12 }} onClick={() => void build()} disabled={busy || focus.length === 0 || !ai.consents.routine}>
          <Icon name="calendar" size={16} /> {busy ? 'በማዘጋጀት ላይ…' : 'እቅድ አዘጋጅ'}
        </button>
      </div>

      {outcome?.data && blocks.length > 0 ? (
        <div className="card accent">
          <div className="row-between">
            <div className="card-title"><Icon name="calendar" size={17} className="icon" /> ረቂቅ እቅድ</div>
            <AIStatusChip status={outcome.status} />
          </div>
          <div className="gold-rule" />
          <p style={{ fontSize: '0.86rem' }}>{outcome.data.weeklySummary.replace(/\d+ ደቂቃ።$/, `${totalMinutes} ደቂቃ።`)}</p>

          <div className="stack" style={{ gap: 8 }}>
            {blocks.map((block) => (
              <div key={block.id} className="routine-row">
                <div className="row-between">
                  <input
                    className="input grow"
                    value={block.title}
                    onChange={(event) =>
                      setBlocks((current) =>
                        current.map((item) => (item.id === block.id ? { ...item, title: event.target.value } : item)),
                      )
                    }
                    aria-label="የተግባር ርዕስ"
                  />
                  <button
                    className="btn quiet"
                    aria-label="ተግባር አጥፋ"
                    onClick={() => setBlocks((current) => current.filter((item) => item.id !== block.id))}
                  >
                    <Icon name="trash" size={14} />
                  </button>
                </div>
                <div className="row" style={{ gap: 8, alignItems: 'center', marginTop: 4 }}>
                  <span className="tag info">ቀን {block.day}</span>
                  <span className="tag gold">{block.slot}</span>
                  <label className="row tiny" style={{ gap: 4 }}>
                    <input
                      className="input"
                      style={{ width: 72, padding: '4px 8px' }}
                      type="number"
                      min={1}
                      max={60}
                      value={block.minutes}
                      onChange={(event) =>
                        setBlocks((current) =>
                          current.map((item) => (item.id === block.id ? { ...item, minutes: Number(event.target.value) } : item)),
                        )
                      }
                    />
                    ደቂቃ
                  </label>
                </div>
                <p className="tiny">{block.detail}</p>
              </div>
            ))}
          </div>

          <div className="row wrap" style={{ gap: 10, marginTop: 10 }}>
            <label className="row tiny" style={{ gap: 6 }}>
              <input type="checkbox" checked={paused} onChange={(event) => setPaused(event.target.checked)} />
              እቅዱን አቁም (ለጊዜው)
            </label>
            <label className="row tiny" style={{ gap: 6 }}>
              <input type="checkbox" checked={withReminder} onChange={(event) => setWithReminder(event.target.checked)} />
              ዕለታዊ ማስታወሻ ጨምር
            </label>
            {withReminder ? (
              <input className="input" style={{ width: 110 }} type="time" value={reminderTime} onChange={(event) => setReminderTime(event.target.value)} aria-label="የማስታወሻ ሰዓት" />
            ) : null}
          </div>

          <div className="row wrap" style={{ gap: 8, marginTop: 10 }}>
            <button className="btn small primary" onClick={() => void savePlan()}>
              <Icon name="plus" size={14} /> ወደ እቅድ ጨምር
            </button>
            <button className="btn small ghost" onClick={() => { setBlocks([]); setOutcome(null); }}>
              <Icon name="trash" size={14} /> ረቂቁን አጥፋ
            </button>
          </div>

          <ul className="ai-limits" style={{ marginTop: 10 }}>
            {outcome.data.guardrails.map((guardrail) => <li key={guardrail}>{guardrail}</li>)}
          </ul>
          {outcome.notice ? <p className="tiny">{outcome.notice}</p> : null}
          <CitationList citations={outcome.citations} />
        </div>
      ) : null}
    </div>
  );
}
