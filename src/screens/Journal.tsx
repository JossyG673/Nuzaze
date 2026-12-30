import { useMemo, useState } from 'react';
import { Icon } from '../components/Icon';
import { EmptyState, Field, Modal, Notice, Segmented } from '../components/ui';
import { useRecords, newId } from '../hooks/useRecords';
import { useApp } from '../state/appStore';
import { deleteRecord, putRecord } from '../lib/vault';
import { downloadText } from '../lib/download';
import { todayISO } from '../lib/datetime';
import { formatEthiopian, gregorianToEthiopian, todayEthiopian } from '../lib/ethiopianCalendar';
import type { JournalEntry } from '../types/planner';

const PROMPTS = [
  'ዛሬ ለምስጋና የሚያበቃ ነገር ምን ነበር?',
  'ዛሬ የተረዳሁት ትምህርት ምን ነበር?',
  'የጸለይኩበት ጊዜ ምን ይመስል ነበር?',
  'ዛሬ ሊረዳኝ የሚችል ሰው ማን ነበር?',
  'ነገ የምፈልገው አንድ ትንሽ መሻሻል ምን ይሁን?',
];

const MOODS = ['ሰላም', 'ደስታ', 'ድካም', 'ጭንቀት', 'ምስጋና'];

export function JournalScreen() {
  const entries = useRecords<JournalEntry>('journal');
  const [tab, setTab] = useState<'write' | 'browse'>('write');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<JournalEntry | null>(null);

  const sorted = useMemo(
    () => [...entries.items].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)),
    [entries.items],
  );

  const filtered = useMemo(() => {
    const q = query.trim();
    if (!q) return sorted;
    return sorted.filter((entry) => entry.text.includes(q) || (entry.gratitude ?? '').includes(q) || entry.date.includes(q));
  }, [sorted, query]);

  return (
    <div className="page">
      <div className="page-head">
        <h1>የግል ማስታወሻ</h1>
        <p>የተመሰጠረ፣ በመሣሪያህ ላይ ብቻ የሚቀመጥ የልብ ማስታወሻ።</p>
        <p className="en-sub">Private journal — encrypted on this device</p>
      </div>

      <Segmented options={[{ value: 'write', label: 'ጻፍ' }, { value: 'browse', label: 'ማስታወሻዎቼ' }]} value={tab} onChange={setTab} />

      {tab === 'write' ? (
        <JournalEditor
          entry={null}
          onDone={() => setTab('browse')}
        />
      ) : (
        <div className="stack">
          <div className="field">
            <input className="input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="በማስታወሻዎች ፈልግ…" aria-label="ማስታወሻ ፈልግ" />
          </div>

          {sorted.length > 0 ? (
            <div className="row" style={{ gap: 8 }}>
              <button
                className="btn small ghost grow"
                onClick={() => {
                  const text = sorted
                    .map((entry) => `=== ${formatEthiopian(gregorianToEthiopian(isoParts(entry.date)))}\n${entry.text}${entry.gratitude ? `\n\nምስጋና፦ ${entry.gratitude}` : ''}`)
                    .join('\n\n');
                  downloadText(text, `nuzaze-journal-${todayISO()}.txt`);
                }}
              >
                <Icon name="download" size={15} /> ጽሑፍ አውርድ
              </button>
            </div>
          ) : null}

          {filtered.length === 0 ? (
            <EmptyState icon="note" title="ማስታወሻ አልተጻፈም" body="በየቀኑ አንድ አንቀጽ መጻፍ በቂ ነው።" />
          ) : (
            filtered.map((entry) => (
              <div key={entry.id} className="card">
                <div className="row-between">
                  <div>
                    <strong style={{ fontSize: '0.88rem' }}>{formatEthiopian(gregorianToEthiopian(isoParts(entry.date)))}</strong>
                    <p className="tiny" style={{ marginTop: 2 }}>{entry.date}{entry.mood ? ` · ${entry.mood}` : ''}</p>
                  </div>
                  <div className="row" style={{ gap: 4 }}>
                    <button className="btn quiet" aria-label="አርትዕ" onClick={() => setEditing(entry)}>
                      <Icon name="edit" size={16} />
                    </button>
                    <button
                      className="btn quiet"
                      aria-label="አጥፋ"
                      onClick={async () => {
                        if (!window.confirm('ይህ ማስታወሻ ይሰረዝ? መመለስ አይቻልም።')) return;
                        await deleteRecord('journal', entry.id);
                        useApp.getState().bumpData();
                      }}
                    >
                      <Icon name="trash" size={16} />
                    </button>
                  </div>
                </div>
                <div className="gold-rule" />
                <p className="muted" style={{ fontSize: '0.88rem', lineHeight: 1.9, whiteSpace: 'pre-wrap' }}>{entry.text}</p>
                {entry.gratitude ? (
                  <p className="tiny" style={{ marginTop: 8 }}>ምስጋና፦ {entry.gratitude}</p>
                ) : null}
              </div>
            ))
          )}
        </div>
      )}

      <Modal open={Boolean(editing)} title="ማስታወሻ አርትዕ" onClose={() => setEditing(null)} actions={null}>
        {editing ? (
          <JournalEditor
            entry={editing}
            onDone={() => {
              setEditing(null);
              setTab('browse');
            }}
          />
        ) : null}
      </Modal>
    </div>
  );
}

function isoParts(iso: string) {
  return { year: Number(iso.slice(0, 4)), month: Number(iso.slice(5, 7)), day: Number(iso.slice(8, 10)) };
}

function JournalEditor({ entry, onDone }: { entry: JournalEntry | null; onDone: () => void }) {
  const showToast = useApp((state) => state.showToast);
  const [date, setDate] = useState(entry?.date ?? todayISO());
  const [text, setText] = useState(entry?.text ?? '');
  const [gratitude, setGratitude] = useState(entry?.gratitude ?? '');
  const [mood, setMood] = useState(entry?.mood ?? '');
  const [saving, setSaving] = useState(false);

  async function save() {
    if (!text.trim()) return;
    setSaving(true);
    const now = new Date().toISOString();
    await putRecord('journal', {
      id: entry?.id ?? newId('jrn'),
      date,
      text: text.trim(),
      gratitude: gratitude.trim() || undefined,
      mood: mood || undefined,
      createdAt: entry?.createdAt ?? now,
      updatedAt: now,
    } satisfies JournalEntry);
    setSaving(false);
    useApp.getState().bumpData();
    showToast('ማስታወሻው ተቀምጧል');
    if (!entry) {
      setText('');
      setGratitude('');
      setMood('');
      onDone();
    } else {
      onDone();
    }
  }

  return (
    <div className="stack">
      <Notice tone="info" icon="lock">
        ማስታወሻዎች በAES-GCM ተመስጥረው በመሣሪያህ ላይ ብቻ ይቀመጣሉ። ወደ ደመና አይላኩም።
      </Notice>

      <div className="card">
        <div className="stack">
          <Field label="ቀን" hint={`${formatEthiopian(gregorianToEthiopian(isoParts(date)), { numerals: true })}`}>
            <input className="input" type="date" value={date} onChange={(event) => setDate(event.target.value)} max={todayISO()} />
          </Field>
          <Field label="ስሜት (አማራጭ)">
            <div className="chips">
              {MOODS.map((option) => (
                <button key={option} className={`chip${mood === option ? ' active' : ''}`} onClick={() => setMood(mood === option ? '' : option)}>
                  {option}
                </button>
              ))}
            </div>
          </Field>
          <Field label="ማስታወሻ">
            <textarea
              className="textarea"
              rows={8}
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="ዛሬ ልቤ ምን ይላል?"
            />
          </Field>
          <div className="chips">
            {PROMPTS.map((prompt) => (
              <button
                key={prompt}
                className="chip"
                onClick={() => setText((prev) => (prev ? `${prev}\n\n${prompt}\n` : `${prompt}\n`))}
              >
                {prompt}
              </button>
            ))}
          </div>
          <Field label="ምስጋና (አማራጭ)">
            <input className="input" value={gratitude} onChange={(event) => setGratitude(event.target.value)} placeholder="ዛሬ ያመሰገንኩት…" />
          </Field>
          <button className="btn primary block" onClick={() => void save()} disabled={!text.trim() || saving}>
            {entry ? 'አዘምን' : 'አስቀምጥ'}
          </button>
          <p className="tiny">የዛሬ ቀን በኢትዮጵያ አቆጣጠር፦ {formatEthiopian(todayEthiopian(), { numerals: true })}</p>
        </div>
      </div>
    </div>
  );
}
