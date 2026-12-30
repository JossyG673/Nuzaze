import { useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { EmptyState, Field, Modal, Notice, Segmented } from '../components/ui';
import {
  APPROVAL_LABEL,
  BIBLE_BOOKS,
  GLOSSARY,
  PRAYERS,
  READING_PLANS,
  TEACHINGS,
  type PrayerEntry,
  type Teaching,
} from '../data/library';
import { useRecords, newId } from '../hooks/useRecords';
import { useApp } from '../state/appStore';
import { putRecord } from '../lib/vault';
import { todayISO } from '../lib/datetime';
import type { Activity, BibleImport, BibleNote, Bookmark, Goal } from '../types/planner';

type Tab = 'bible' | 'prayers' | 'teachings' | 'glossary' | 'plans' | 'saved';

const TABS: Array<{ value: Tab; label: string }> = [
  { value: 'bible', label: 'መጽሐፍ ቅዱስ' },
  { value: 'prayers', label: 'ጸሎቶች' },
  { value: 'teachings', label: 'ትምህርቶች' },
  { value: 'glossary', label: 'ቃላት' },
  { value: 'plans', label: 'የንባብ እቅዶች' },
  { value: 'saved', label: 'የተቀመጡ' },
];

export function LibraryScreen() {
  const [params, setParams] = useSearchParams();
  const initial = (params.get('tab') as Tab) || 'prayers';
  const [tab, setTab] = useState<Tab>(TABS.some((t) => t.value === initial) ? initial : 'prayers');
  const [query, setQuery] = useState('');

  function changeTab(next: Tab) {
    setTab(next);
    setParams({ tab: next }, { replace: true });
  }

  return (
    <div className="page">
      <div className="page-head">
        <h1>መንፈሳዊ ቤተ-መጻሕፍት</h1>
        <p>ጸሎት፣ ትምህርት፣ የቃላት ትርጉምና የመጽሐፍ ቅዱስ ንባብ።</p>
        <p className="en-sub">Spiritual library · prayers, teachings, glossary and Bible reading</p>
      </div>

      <Segmented options={TABS} value={tab} onChange={changeTab} />

      {tab !== 'plans' && tab !== 'saved' ? (
        <div className="field">
          <input
            className="input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="ፈልግ…"
            aria-label="በቤተ-መጻሕፍት ውስጥ ፈልግ"
          />
        </div>
      ) : null}

      {tab === 'bible' ? <BibleTab query={query} /> : null}
      {tab === 'prayers' ? <PrayersTab query={query} /> : null}
      {tab === 'teachings' ? <TeachingsTab query={query} /> : null}
      {tab === 'glossary' ? <GlossaryTab query={query} /> : null}
      {tab === 'plans' ? <PlansTab /> : null}
      {tab === 'saved' ? <SavedTab /> : null}
    </div>
  );
}

/* --------------------------------- Bible -------------------------------- */

function BibleTab({ query }: { query: string }) {
  const imports = useRecords<BibleImport>('bibleImports');
  const bookmarks = useRecords<Bookmark>('bookmarks');
  const notes = useRecords<BibleNote>('bibleNotes');
  const showToast = useApp((state) => state.showToast);
  const fileRef = useRef<HTMLInputElement>(null);
  const [selectedBook, setSelectedBook] = useState<string | null>(null);
  const [reading, setReading] = useState<{ book: string; chapter: number } | null>(null);
  const [bookmarkModal, setBookmarkModal] = useState(false);
  const [noteModal, setNoteModal] = useState(false);
  const [form, setForm] = useState({ book: BIBLE_BOOKS[0].name, chapter: 1, verse: 1, note: '', text: '' });

  const filteredBooks = useMemo(() => {
    const q = query.trim();
    if (!q) return BIBLE_BOOKS;
    return BIBLE_BOOKS.filter((book) => book.name.includes(q) || book.section.includes(q));
  }, [query]);

  async function handleImport(file: File) {
    try {
      const text = await file.text();
      let bookCount = 0;
      let payload = text;
      try {
        const parsed = JSON.parse(text) as { name?: string; books?: unknown[] };
        bookCount = Array.isArray(parsed.books) ? parsed.books.length : 0;
      } catch {
        bookCount = 0;
        payload = text;
      }
      const record: BibleImport = {
        id: newId('bible'),
        name: file.name.replace(/\.(json|txt)$/i, ''),
        source: 'በተጠቃሚ የገባ — በመሣሪያው ላይ ብቻ',
        bookCount,
        charCount: payload.length,
        content: payload,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await putRecord('bibleImports', record);
      useApp.getState().bumpData();
      showToast('ጽሑፉ ተጨምሯል');
    } catch {
      showToast('ፋይሉን ማንበብ አልተቻለም');
    }
  }

  const noteEntries = notes.items.filter((note) => note.chapter > 0);

  return (
    <div className="stack">
      <Notice tone="warn" icon="info">
        የተፈቀደ የአማርኛ መጽሐፍ ቅዱስ ጽሑፍ አልተካተተም — ፈቃድ ያስፈልገዋል። የመጻሕፍት ዝርዝር፣ ምዕራፍ መመልከቻ፣ ቁጥር ማመልከቻና ማስታወሻ ይሠራሉ፤ የተፈቀደ ጽሑፍ ካለህ እዚህ ማስገባት ትችላለህ።
      </Notice>

      <div className="row" style={{ gap: 8 }}>
        <button className="btn ghost grow" onClick={() => fileRef.current?.click()}>
          <Icon name="upload" size={16} /> ጽሑፍ አስገባ
        </button>
        <button className="btn ghost grow" onClick={() => setBookmarkModal(true)}>
          <Icon name="bookmark" size={16} /> ቁጥር አስቀምጥ
        </button>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept=".json,.txt"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void handleImport(file);
          event.target.value = '';
        }}
      />

      {imports.items.length > 0 ? (
        <div className="card">
          <div className="card-title"><Icon name="book" size={18} className="icon" /> የገቡ ጽሑፎች</div>
          <div className="list" style={{ marginTop: 6 }}>
            {imports.items.map((item) => (
              <div key={item.id} className="list-item">
                <Icon name="book" size={17} className="icon" />
                <span className="grow">
                  <span style={{ display: 'block', fontSize: '0.86rem', fontWeight: 600 }}>{item.name}</span>
                  <span className="tiny">
                    {item.bookCount > 0 ? `${item.bookCount} መጻሕፍት · ` : ''}
                    {(item.charCount / 1000).toFixed(1)}ሺ ፊደላት
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {query.trim() ? <BibleSearchResults imports={imports.items} query={query} /> : null}

      <div className="card">
        <div className="card-title"><Icon name="book" size={18} className="icon" /> የመጻሕፍት ዝርዝር</div>
        <div className="gold-rule" />
        <div className="list">
          {filteredBooks.slice(0, 40).map((book) => (
            <button key={book.id} className="list-item" onClick={() => setSelectedBook(book.name)}>
              <Icon name="book" size={16} className="icon" />
              <span className="grow" style={{ fontSize: '0.86rem' }}>{book.name}</span>
              <span className="tiny">{book.chapters} ምዕ.</span>
            </button>
          ))}
        </div>
        {filteredBooks.length > 40 ? (
          <p className="tiny" style={{ marginTop: 8 }}>… ከ40 በላይ መጻሕፍት አሉ። ለማጥበብ ፈልግ።</p>
        ) : null}
      </div>

      {bookmarks.items.length > 0 ? (
        <div className="card">
          <div className="card-title"><Icon name="bookmark" size={18} className="icon" /> የቁጥር ምልክቶች</div>
          <div className="list" style={{ marginTop: 6 }}>
            {bookmarks.items.map((bookmark) => (
              <div key={bookmark.id} className="list-item">
                <Icon name="bookmark" size={16} className="icon" />
                <span className="grow" style={{ fontSize: '0.85rem' }}>
                  {bookmark.book} {bookmark.chapter}
                  {bookmark.verse ? `፥${bookmark.verse}` : ''}
                  {bookmark.note ? <span className="tiny" style={{ display: 'block' }}>{bookmark.note}</span> : null}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {noteEntries.length > 0 ? (
        <div className="card">
          <div className="card-title"><Icon name="note" size={18} className="icon" /> የግል ማስታወሻዎች</div>
          <div className="list" style={{ marginTop: 6 }}>
            {noteEntries.slice(0, 8).map((note) => (
              <div key={note.id} className="list-item">
                <span className="grow">
                  <span style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600 }}>
                    {note.book} {note.chapter}{note.verse ? `፥${note.verse}` : ''}
                  </span>
                  <span className="tiny">{note.text.slice(0, 90)}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <Modal
        open={Boolean(selectedBook)}
        title={selectedBook ?? ''}
        subtitle="ምዕራፍ ምረጥ። የተፈቀደ ጽሑፍ ካለህ ንባቡ እዚህ ይታያል።"
        onClose={() => setSelectedBook(null)}
        actions={<button className="btn primary block" onClick={() => setSelectedBook(null)}>ዝጋ</button>}
      >
        <div className="chips">
          {Array.from({ length: 30 }, (_, index) => index + 1).map((chapter) => (
            <button
              key={chapter}
              className="chip"
              onClick={() => {
                const book = selectedBook ?? form.book;
                setForm((prev) => ({ ...prev, book, chapter, verse: 1 }));
                setReading({ book, chapter });
                setSelectedBook(null);
              }}
            >
              {chapter}
            </button>
          ))}
        </div>
        <p className="tiny" style={{ marginTop: 10 }}>
          የተጨማሪ ምዕራፎች ቁጥር ከመጽሐፉ ርዝመት ጋር ይስተካከላል። ማስታወሻ መጻፍ ወይም ቁጥር ማስቀመጥ ትችላለህ።
        </p>
      </Modal>

      <Modal
        open={Boolean(reading)}
        title={reading ? `${reading.book} ${reading.chapter}` : ''}
        subtitle="የተገባ ጽሑፍ ካለ እዚህ ይነበባል።"
        onClose={() => setReading(null)}
        actions={
          <>
            <button className="btn ghost grow" onClick={() => setReading(null)}>ዝጋ</button>
            <button
              className="btn ghost grow"
              onClick={() => {
                setReading(null);
                setBookmarkModal(true);
              }}
            >
              <Icon name="bookmark" size={15} /> አስቀምጥ
            </button>
            <button
              className="btn primary grow"
              onClick={() => {
                setReading(null);
                setNoteModal(true);
              }}
            >
              <Icon name="note" size={15} /> ማስታወሻ
            </button>
          </>
        }
      >
        {reading ? (
          <ChapterReader imports={imports.items} book={reading.book} chapter={reading.chapter} />
        ) : null}
      </Modal>

      <Modal
        open={bookmarkModal}
        title="ቁጥር አስቀምጥ"
        onClose={() => setBookmarkModal(false)}
        actions={
          <>
            <button className="btn ghost grow" onClick={() => setBookmarkModal(false)}>ተወፍር</button>
            <button
              className="btn primary grow"
              onClick={async () => {
                const now = new Date().toISOString();
                await putRecord('bookmarks', {
                  id: newId('bm'),
                  book: form.book,
                  chapter: form.chapter,
                  verse: form.verse,
                  note: form.note,
                  createdAt: now,
                  updatedAt: now,
                } satisfies Bookmark);
                setBookmarkModal(false);
                useApp.getState().bumpData();
                showToast('ተቀምጧል');
              }}
            >
              አስቀምጥ
            </button>
          </>
        }
      >
        <div className="stack">
          <Field label="መጽሐፍ">
            <select className="select" value={form.book} onChange={(event) => setForm({ ...form, book: event.target.value })}>
              {BIBLE_BOOKS.map((book) => (
                <option key={book.id} value={book.name}>{book.name}</option>
              ))}
            </select>
          </Field>
          <div className="grid-2">
            <Field label="ምዕራፍ">
              <input className="input" type="number" min={1} value={form.chapter} onChange={(event) => setForm({ ...form, chapter: Number(event.target.value) })} />
            </Field>
            <Field label="ቁጥር">
              <input className="input" type="number" min={1} value={form.verse} onChange={(event) => setForm({ ...form, verse: Number(event.target.value) })} />
            </Field>
          </div>
          <Field label="ማስታወሻ">
            <textarea className="textarea" value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} rows={2} />
          </Field>
        </div>
      </Modal>

      <Modal
        open={noteModal}
        title={`${form.book} ${form.chapter}`}
        subtitle="የግል ማስታወሻ ጻፍ።"
        onClose={() => setNoteModal(false)}
        actions={
          <>
            <button className="btn ghost grow" onClick={() => setNoteModal(false)}>ተወፍር</button>
            <button
              className="btn primary grow"
              onClick={async () => {
                if (!form.text.trim()) return;
                const now = new Date().toISOString();
                await putRecord('bibleNotes', {
                  id: newId('bn'),
                  book: form.book,
                  chapter: form.chapter,
                  verse: form.verse,
                  text: form.text,
                  createdAt: now,
                  updatedAt: now,
                } satisfies BibleNote);
                setForm({ ...form, text: '' });
                setNoteModal(false);
                useApp.getState().bumpData();
                showToast('ማስታወሻው ተቀምጧል');
              }}
            >
              አስቀምጥ
            </button>
          </>
        }
      >
        <div className="stack">
          <Notice tone="warn" icon="info">
            የተፈቀደ ጽሑፍ ካልገባ የመጽሐፉ ጽሑፍ አይታይም፤ ማስታወሻህ ግን ይቀመጣል።
          </Notice>
          <textarea className="textarea" value={form.text} onChange={(event) => setForm({ ...form, text: event.target.value })} rows={5} placeholder="ማስታወሻ…" />
        </div>
      </Modal>
    </div>
  );
}

/* -------------------------------- Prayers ------------------------------- */

function PrayersTab({ query }: { query: string }) {
  const [selected, setSelected] = useState<PrayerEntry | null>(null);
  const showToast = useApp((state) => state.showToast);
  const filtered = PRAYERS.filter((prayer) => !query.trim() || prayer.title.includes(query) || prayer.summary.includes(query));

  async function addToToday(prayer: PrayerEntry) {
    const now = new Date().toISOString();
    await putRecord('activities', {
      id: newId('act'),
      title: prayer.title,
      kind: 'prayer',
      date: todayISO(),
      done: false,
      notes: prayer.summary,
      createdAt: now,
      updatedAt: now,
    } satisfies Activity);
    useApp.getState().bumpData();
    showToast('ወደ ዛሬ እቅድ ተጨምሯል');
  }

  if (filtered.length === 0) return <EmptyState icon="book" title="የጸሎት ማዕቀፍ አልተገኘም" />;

  return (
    <div className="stack">
      {filtered.map((prayer) => (
        <button key={prayer.id} className="card" style={{ textAlign: 'left' }} onClick={() => setSelected(prayer)}>
          <div className="row-between" style={{ alignItems: 'flex-start' }}>
            <span className="grow">
              <span style={{ display: 'block', fontWeight: 600, fontSize: '0.92rem' }}>{prayer.title}</span>
              <span className="muted" style={{ fontSize: '0.83rem' }}>{prayer.summary}</span>
            </span>
            <span className="tag gold">{prayer.categoryLabel}</span>
          </div>
          <div className="row wrap" style={{ gap: 6, marginTop: 8 }}>
            <span className="tag">{prayer.durationMinutes} ደቂቃ</span>
            <span className={`tag ${prayer.approval === 'approved' ? 'forest' : 'info'}`}>{APPROVAL_LABEL[prayer.approval]}</span>
          </div>
        </button>
      ))}

      <Modal
        open={Boolean(selected)}
        title={selected?.title ?? ''}
        subtitle={selected?.summary}
        onClose={() => setSelected(null)}
        actions={
          <>
            <button className="btn ghost grow" onClick={() => setSelected(null)}>ዝጋ</button>
            {selected ? (
              <button className="btn primary grow" onClick={() => void addToToday(selected)}>
                <Icon name="plus" size={16} /> ለዛሬ ጨምር
              </button>
            ) : null}
          </>
        }
      >
        {selected ? (
          <div className="stack">
            {selected.body ? <div className="quote">{selected.body}</div> : null}
            {selected.structure ? (
              <ol className="stack" style={{ paddingLeft: 18, margin: 0, fontSize: '0.86rem', color: 'var(--ink-soft)' }}>
                {selected.structure.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            ) : null}
            <div className="divider" />
            <p className="tiny">ምንጭ፦ {selected.source}</p>
            <p className="tiny">የማረጋገጫ ሁኔታ፦ {APPROVAL_LABEL[selected.approval]}</p>
            <Notice tone="warn" icon="info">
              የጸሎት ጽሑፎች በተፈቀደ ምንጭ ካልተረጋገጡ በራስህ ቃላት መጸለይ ይመረጣል። የተረጋገጠ የጸሎት መጽሐፍ ካለህ በ«መዝገቦቼ» ውስጥ ማስቀመጥ ትችላለህ።
            </Notice>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

/* ------------------------------- Teachings ------------------------------ */

function TeachingsTab({ query }: { query: string }) {
  const [selected, setSelected] = useState<Teaching | null>(null);
  const filtered = TEACHINGS.filter((teaching) => !query.trim() || teaching.title.includes(query) || teaching.summary.includes(query));

  return (
    <div className="stack">
      {filtered.map((teaching) => (
        <button key={teaching.id} className="card" style={{ textAlign: 'left' }} onClick={() => setSelected(teaching)}>
          <div className="card-title">{teaching.title}</div>
          <p className="muted" style={{ fontSize: '0.83rem', marginTop: 4 }}>{teaching.summary}</p>
          <div className="row wrap" style={{ gap: 6, marginTop: 8 }}>
            <span className="tag">{teaching.minutes} ደቂቃ ንባብ</span>
            <span className={`tag ${teaching.approval === 'approved' ? 'forest' : 'info'}`}>{APPROVAL_LABEL[teaching.approval]}</span>
          </div>
        </button>
      ))}
      <Modal open={Boolean(selected)} title={selected?.title ?? ''} onClose={() => setSelected(null)} actions={<button className="btn primary block" onClick={() => setSelected(null)}>ዝጋ</button>}>
        {selected ? (
          <div className="stack">
            {selected.body.map((paragraph) => (
              <p key={paragraph} className="muted" style={{ fontSize: '0.88rem', lineHeight: 1.9 }}>{paragraph}</p>
            ))}
            {selected.reference ? <p className="tiny">ማጣቀሻ፦ {selected.reference}</p> : null}
            <p className="tiny">የማረጋገጫ ሁኔታ፦ {APPROVAL_LABEL[selected.approval]}</p>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

/* -------------------------------- Glossary ------------------------------ */

function GlossaryTab({ query }: { query: string }) {
  const filtered = GLOSSARY.filter(
    (term) => !query.trim() || term.term.includes(query) || term.definition.includes(query) || term.translit.toLowerCase().includes(query.toLowerCase()),
  );

  if (filtered.length === 0) return <EmptyState icon="search" title="ቃል አልተገኘም" />;

  return (
    <div className="stack">
      {filtered.map((term) => (
        <div key={term.term} className="card">
          <div className="row-between">
            <strong style={{ fontSize: '0.94rem' }}>{term.term}</strong>
            <span className="tiny">{term.translit}</span>
          </div>
          <p className="muted" style={{ fontSize: '0.84rem', marginTop: 4 }}>{term.definition}</p>
          <div className="row wrap" style={{ gap: 6, marginTop: 6 }}>
            {term.tags.map((tag) => (
              <span key={tag} className="tag">{tag}</span>
            ))}
          </div>
        </div>
      ))}
      <p className="tiny">ትርጉሞቹ በኑዛዜ የተዘጋጁ ሲሆኑ የካህን ማረጋገጫ ይጠብቃሉ።</p>
    </div>
  );
}

/* --------------------------------- Plans -------------------------------- */

function PlansTab() {
  const goals = useRecords<Goal>('goals');
  const showToast = useApp((state) => state.showToast);

  async function startPlan(planId: string) {
    const plan = READING_PLANS.find((item) => item.id === planId);
    if (!plan) return;
    const now = new Date().toISOString();
    await putRecord('goals', {
      id: newId('goal'),
      title: plan.title,
      virtue: 'ትምህርት',
      target: plan.days,
      progress: 0,
      unit: 'days',
      active: true,
      note: plan.description,
      createdAt: now,
      updatedAt: now,
    } satisfies Goal);
    useApp.getState().bumpData();
    showToast('የንባብ እቅድ ተጀምሯል');
  }

  return (
    <div className="stack">
      <Notice tone="info" icon="book">
        የንባብ እቅዶቹ መዋቅር ብቻ ናቸው፤ ጽሑፉ ከተፈቀደ ምንጭ መግባት አለበት።
      </Notice>
      {READING_PLANS.map((plan) => {
        const goal = goals.items.find((item) => item.title === plan.title);
        return (
          <div key={plan.id} className="card">
            <div className="card-title">{plan.title}</div>
            <p className="muted" style={{ fontSize: '0.84rem', marginTop: 4 }}>{plan.description}</p>
            <div className="row wrap" style={{ gap: 6, marginTop: 8 }}>
              <span className="tag">{plan.days} ቀን</span>
              <span className="tag">{plan.dailyMinutes} ደቂቃ / ቀን</span>
              <span className="tag gold">{plan.scope}</span>
            </div>
            <button className="btn small primary" style={{ marginTop: 10 }} onClick={() => void startPlan(plan.id)} disabled={Boolean(goal)}>
              {goal ? `ተጀምሯል · ${goal.progress}/${goal.target}` : 'እቅድ ጀምር'}
            </button>
          </div>
        );
      })}
    </div>
  );
}

/* --------------------------------- Saved -------------------------------- */

function SavedTab() {
  const bookmarks = useRecords<Bookmark>('bookmarks');
  const notes = useRecords<BibleNote>('bibleNotes');
  const items = notes.items.filter((note) => note.chapter > 0);

  if (bookmarks.items.length === 0 && items.length === 0) {
    return <EmptyState icon="bookmark" title="የተቀመጠ ነገር የለም" body="የመጽሐፍ ቅዱስ ቁጥር ምልክቶችና ማስታወሻዎች እዚህ ይታያሉ።" />;
  }

  return (
    <div className="stack">
      {bookmarks.items.map((bookmark) => (
        <div key={bookmark.id} className="card">
          <div className="row-between">
            <strong style={{ fontSize: '0.88rem' }}>
              {bookmark.book} {bookmark.chapter}{bookmark.verse ? `፥${bookmark.verse}` : ''}
            </strong>
            <span className="tag gold">ቁጥር</span>
          </div>
          {bookmark.note ? <p className="muted" style={{ fontSize: '0.84rem', marginTop: 4 }}>{bookmark.note}</p> : null}
        </div>
      ))}
      {items.map((note) => (
        <div key={note.id} className="card">
          <div className="row-between">
            <strong style={{ fontSize: '0.88rem' }}>{note.book} {note.chapter}{note.verse ? `፥${note.verse}` : ''}</strong>
            <span className="tag">ማስታወሻ</span>
          </div>
          <p className="muted" style={{ fontSize: '0.84rem', marginTop: 4 }}>{note.text}</p>
        </div>
      ))}
    </div>
  );
}

/* --------------------------- Imported text tools -------------------------- */

interface ParsedChapter {
  number?: number;
  verses?: Array<string | { text?: string }>;
  text?: string;
}

interface ParsedBible {
  books?: Array<{ name?: string; chapters?: ParsedChapter[] }>;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function chapterFromContent(content: string | undefined, book: string, chapter: number): string | null {
  if (!content) return null;
  try {
    const parsed = JSON.parse(content) as ParsedBible;
    if (Array.isArray(parsed.books)) {
      const target = parsed.books.find(
        (candidate) => candidate.name && (candidate.name === book || candidate.name.includes(book) || book.includes(candidate.name)),
      );
      const found = target?.chapters?.find((item) => item.number === chapter);
      if (found) {
        if (typeof found.text === 'string' && found.text.trim()) return found.text.trim();
        const verses = (found.verses ?? [])
          .map((verse) => (typeof verse === 'string' ? verse : verse?.text ?? ''))
          .filter(Boolean);
        if (verses.length > 0) return verses.map((verse, index) => `${index + 1}. ${verse}`).join('\n');
      }
    }
  } catch {
    /* not JSON — fall through to plain text below */
  }
  const pattern = new RegExp(`^(?:${escapeRegExp(book)}\\s*)?${chapter}\\s*[:፥]`);
  const lines = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && pattern.test(line));
  return lines.length > 0 ? lines.join('\n') : null;
}

function ChapterReader({ imports, book, chapter }: { imports: BibleImport[]; book: string; chapter: number }) {
  const text = imports.map((item) => chapterFromContent(item.content, book, chapter)).find(Boolean) ?? null;
  if (!text) {
    return (
      <div className="stack">
        <Notice tone="warn" icon="book">
          የተፈቀደ ጽሑፍ ስለሌለ የ{book} {chapter} ጽሑፍ አይታያል። ፈቃድ ያለውን ጽሑፍ በ«ጽሑፍ አስገባ» ማስገባት ትችላለህ፤ ካልሆነ የራስህን ማስታወሻና ማጣቀሻ መጻፍ ትችላለህ።
        </Notice>
        <p className="tiny">የተገባ ፋይል ቅርጸት፦ JSON {`{"books":[{"name":"ዘጸአት","chapters":[{"number":20,"verses":["…"]}]}]}`} ወይም እያንዳንዱ ቁጥር በ«20፥1 …» የሚጀምር ጽሑፍ።</p>
      </div>
    );
  }
  return (
    <div className="stack">
      <div className="quote" style={{ whiteSpace: 'pre-wrap', lineHeight: 2 }}>{text}</div>
      <p className="tiny">ይህ ጽሑፍ ከተጠቃሚው የገባ ነው፤ በመሣሪያው ላይ ብቻ ተቀምጧል።</p>
    </div>
  );
}

function BibleSearchResults({ imports, query }: { imports: BibleImport[]; query: string }) {
  const q = query.trim();
  const results = useMemo(() => {
    const out: Array<{ source: string; line: string }> = [];
    for (const item of imports) {
      if (!item.content) continue;
      const lines = item.content.split(/\r?\n/);
      for (const line of lines) {
        if (out.length >= 20) break;
        if (line.includes(q) && line.trim().length <= 400) out.push({ source: item.name, line: line.trim() });
      }
    }
    return out;
  }, [imports, q]);

  if (results.length === 0) return null;
  return (
    <div className="card">
      <div className="card-title"><Icon name="search" size={18} className="icon" /> በገቡ ጽሑፎች ውስጥ</div>
      <div className="gold-rule" />
      <div className="list">
        {results.map((result, index) => (
          <div key={`${result.source}-${index}`} className="list-item" style={{ alignItems: 'flex-start' }}>
            <span className="grow" style={{ fontSize: '0.84rem' }}>{result.line}</span>
            <span className="tag">{result.source}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
