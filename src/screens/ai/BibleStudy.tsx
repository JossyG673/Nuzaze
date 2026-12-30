import { useMemo, useState } from 'react';
import { Icon } from '../../components/Icon';
import { Notice } from '../../components/ui';
import { useRecords } from '../../hooks/useRecords';
import { BIBLE_BOOKS } from '../../data/library';
import type { BibleImport } from '../../types/planner';
import { buildBibleStudy, type BibleStudy } from '../../ai/engines/bible';
import { runAI } from '../../ai/routing';
import type { AIOutcome } from '../../ai/types';
import { AIStatusChip, CitationList, ConsentGate, ReviewBadge } from '../../components/ai';
import { useAI } from '../../ai/useAI';

export function BibleStudyScreen() {
  const imports = useRecords<BibleImport>('bibleImports');
  const { ai } = useAI();
  const [bookId, setBookId] = useState(BIBLE_BOOKS[18]?.id ?? BIBLE_BOOKS[0].id);
  const [chapter, setChapter] = useState(1);
  const [verse, setVerse] = useState<number | ''>('');
  const [pastedText, setPastedText] = useState('');
  const [outcome, setOutcome] = useState<AIOutcome<BibleStudy> | null>(null);
  const [busy, setBusy] = useState(false);

  const book = useMemo(() => BIBLE_BOOKS.find((candidate) => candidate.id === bookId) ?? BIBLE_BOOKS[0], [bookId]);

  async function study() {
    setBusy(true);
    const result = await runAI<BibleStudy>({
      feature: 'bible',
      settings: ai,
      language: ai.language,
      local: () =>
        buildBibleStudy({
          bookId,
          chapter,
          verse: typeof verse === 'number' ? verse : undefined,
          language: ai.language,
          imports: imports.items.map((item) => ({ id: item.id, name: item.name, content: item.content })),
          pastedText,
        }),
    });
    setOutcome(result);
    setBusy(false);
  }

  return (
    <div className="page">
      <div className="page-head">
        <h1>የመጽሐፍ ቅዱስ ጥናት</h1>
        <p>የተመረጠውን ምዕራፍ ዙሪያ የተመዘገበ መረጃ፣ የአውድ ማስታወሻና የአንጸባራቂ ጥያቄዎች።</p>
        <p className="en-sub">Bible study · metadata + your imported text only · no invented verses</p>
      </div>

      <div className="row wrap" style={{ gap: 6 }}>
        <AIStatusChip status="offline-local" />
        <ReviewBadge review="pending" />
      </div>

      <ConsentGate feature="bible" />

      <Notice tone="warn" icon="book">
        የተፈቀደ የመጽሐፍ ቅዱስ ጽሑፍ በመተግበሪያው ውስጥ አልተካተተም። ጥቅስ ወይም የቁጥር ማጣቀሻ አንፈጥርም። የተገባህን ጽሑፍ ብቻ እናሳያለን።
      </Notice>

      <div className="card">
        <div className="row" style={{ gap: 8 }}>
          <label className="field grow">
            <span className="tiny">መጽሐፍ</span>
            <select
              className="input"
              value={bookId}
              onChange={(event) => {
                setBookId(event.target.value);
                setChapter(1);
                setOutcome(null);
              }}
            >
              {BIBLE_BOOKS.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>
          </label>
          <label className="field" style={{ width: 96 }}>
            <span className="tiny">ምዕራፍ</span>
            <input
              className="input"
              type="number"
              min={1}
              max={book.chapters}
              value={chapter}
              onChange={(event) => {
                setChapter(Number(event.target.value));
                setOutcome(null);
              }}
            />
          </label>
          <label className="field" style={{ width: 96 }}>
            <span className="tiny">ቁጥር (አማራጭ)</span>
            <input
              className="input"
              type="number"
              min={1}
              value={verse}
              onChange={(event) => {
                setVerse(event.target.value ? Number(event.target.value) : '');
                setOutcome(null);
              }}
            />
          </label>
        </div>
        <p className="tiny">{book.section} · {book.chapters} ምዕራፍ · {book.testament === 'new' ? 'አዲስ ኪዳን' : book.testament === 'old' ? 'ብሉይ ኪዳን' : 'ዲዮትሮካኖኒካል'}</p>

        <details style={{ marginTop: 10 }}>
          <summary className="tiny" style={{ cursor: 'pointer' }}>የገባህ ጽሑፍ ካለ በራስህ ቅዳ (አማራጭ)</summary>
          <textarea
            className="textarea"
            rows={5}
            value={pastedText}
            onChange={(event) => setPastedText(event.target.value)}
            placeholder="የተፈቀደ ጽሑፍን እዚህ ለጥፍ…"
            aria-label="የተገባ ጽሑፍ"
          />
          <p className="tiny">በመሣሪያህ ላይ ብቻ ይታያል፤ ወደ ውጭ አይላክም።</p>
        </details>

        <button className="btn primary" style={{ marginTop: 12 }} onClick={() => void study()} disabled={busy || !ai.consents.bible}>
          <Icon name="book" size={16} /> {busy ? 'በማዘጋጀት ላይ…' : 'ጥናት አዘጋጅ'}
        </button>
      </div>

      {outcome?.data ? (
        <div className="card accent">
          <div className="row-between">
            <div className="card-title">{outcome.data.bookName} {outcome.data.chapter}{outcome.data.verse ? `፥${outcome.data.verse}` : ''}</div>
            <AIStatusChip status={outcome.status} />
          </div>
          <div className="gold-rule" />
          <ul className="ai-limits">
            {outcome.data.facts.map((fact) => <li key={fact}>{fact}</li>)}
          </ul>

          <div className="section-box">
            <strong className="tiny">የተገባ ጽሑፍ / ምንጭ</strong>
            {outcome.data.passage ? (
              <>
                <div className="quote" style={{ whiteSpace: 'pre-wrap', marginTop: 6 }}>{outcome.data.passage}</div>
                <p className="tiny">ምንጭ፦ {outcome.data.edition} · {outcome.data.passageSource === 'imported' ? 'በአንተ የገባ' : 'አልተገኘም'}</p>
              </>
            ) : (
              <p className="tiny" style={{ marginTop: 6 }}>የተፈቀደ ጽሑፍ አልተገኘም። ጥቅስ አልተፈጠረም።</p>
            )}
          </div>

          <p style={{ fontSize: '0.88rem', lineHeight: 1.8 }}>{outcome.data.context}</p>

          {outcome.data.words.length > 0 ? (
            <div className="section-box">
              <strong className="tiny">በጽሑፉ የሚገኙ ቃላት</strong>
              <ul className="ai-limits">
                {outcome.data.words.map((word) => <li key={word.term}><strong>{word.term}</strong> — {word.definition}</li>)}
              </ul>
            </div>
          ) : null}

          <div className="section-box">
            <strong className="tiny">የአንጸባራቂ ጥያቄዎች</strong>
            <ul className="ai-limits">
              {outcome.data.questions.map((question) => <li key={question}>{question}</li>)}
            </ul>
          </div>

          {outcome.data.relatedPlans.length > 0 ? (
            <p className="tiny">የንባብ እቅድ፦ {outcome.data.relatedPlans.join(' · ')}</p>
          ) : null}
          <Notice tone="info" icon="users">{outcome.data.priestNote}</Notice>
          {outcome.data.limitations.map((limitation) => <p key={limitation} className="tiny">{limitation}</p>)}
          {outcome.reviewNote ? <p className="tiny">{outcome.reviewNote}</p> : null}
          <CitationList citations={outcome.citations} />
        </div>
      ) : null}
    </div>
  );
}
