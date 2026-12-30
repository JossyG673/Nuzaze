import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { Notice } from '../../components/ui';
import { useRecords, newId } from '../../hooks/useRecords';
import { deleteRecord, putRecord } from '../../lib/vault';
import { useApp } from '../../state/appStore';
import type { JournalEntry } from '../../types/planner';
import { analyzeJournal, type JournalAnalysis } from '../../ai/engines/journal';
import { runAI } from '../../ai/routing';
import type { AIOutcome } from '../../ai/types';
import { AIStatusChip, CitationList, ConsentGate } from '../../components/ai';
import { useAI } from '../../ai/useAI';

interface StoredAnalysis {
  id: string;
  entryIds: string[];
  entryCount: number;
  analysis: JournalAnalysis;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export function JournalAnalyzerScreen() {
  const entries = useRecords<JournalEntry>('journal');
  const saved = useRecords<StoredAnalysis>('aiAnalyses');
  const { ai } = useAI();
  const showToast = useApp((state) => state.showToast);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [outcome, setOutcome] = useState<AIOutcome<JournalAnalysis> | null>(null);
  const [busy, setBusy] = useState(false);

  const sorted = useMemo(
    () => [...entries.items].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)),
    [entries.items],
  );

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    setOutcome(null);
  }

  async function analyze() {
    if (selected.size === 0 || busy) return;
    setBusy(true);
    const chosen = sorted.filter((entry) => selected.has(entry.id));
    const result = await runAI<JournalAnalysis>({
      feature: 'journal',
      settings: ai,
      language: ai.language,
      local: () =>
        analyzeJournal(
          chosen.map((entry) => ({
            id: entry.id,
            title: entry.prompt ?? entry.date,
            text: `${entry.text}${entry.gratitude ? `\n${entry.gratitude}` : ''}`,
            createdAt: entry.createdAt,
          })),
          ai.language,
        ),
    });
    setOutcome(result);
    setBusy(false);
  }

  async function saveAnalysis() {
    if (!outcome?.data) return;
    const now = new Date().toISOString();
    const record: StoredAnalysis = {
      id: newId('analysis'),
      entryIds: [...selected],
      entryCount: outcome.data.entryCount,
      analysis: outcome.data,
      status: outcome.status,
      createdAt: now,
      updatedAt: now,
    };
    await putRecord('aiAnalyses', record);
    useApp.getState().bumpData();
    showToast('ትንተናው ተቀምጧል');
  }

  return (
    <div className="page">
      <div className="row-between" style={{ alignItems: 'flex-start' }}>
        <div className="page-head grow">
          <h1>የማስታወሻ ትንተና</h1>
          <p>የመረጥካቸውን ማስታወሻዎች ብቻ ያነባል። በራሱ አይፈልግም፤ ወደ ውጭም አይልክም።</p>
          <p className="en-sub">Journal analyzer · selected entries only · no scores</p>
        </div>
        <Link className="btn small ghost" to="/ai"><Icon name="sparkle" size={15} /></Link>
      </div>

      <div className="row wrap" style={{ gap: 6 }}>
        <AIStatusChip status="offline-local" />
        <span className="tag gold">የተመረጡ {selected.size}</span>
      </div>

      <ConsentGate feature="journal" />

      <Notice tone="info" icon="lock">
        ማስታወሻዎችህ በራስህ ካልመረጥካቸው በስተቀር አይነበቡም። ትንተናው የቃላት ድግግሞሽ ምልከታ ብቻ ነው፤ ምርመራ፣ ነጥብ ወይም የእምነት መለኪያ አይደለም።
      </Notice>

      {sorted.length === 0 ? (
        <div className="card flat">
          <div className="card-title"><Icon name="journal" size={17} className="icon" /> ማስታወሻ የለም</div>
          <p className="tiny">መጀመሪያ በ«የግል ማስታወሻ» ገጽ ጻፍ።</p>
          <Link className="btn small ghost" to="/journal">ወደ ማስታወሻ</Link>
        </div>
      ) : (
        <div className="card">
          <div className="row-between">
            <span className="card-title"><Icon name="list" size={16} className="icon" /> የምመርጣቸው ማስታወሻዎች</span>
            <button
              className="btn small quiet"
              onClick={() => setSelected(selected.size === sorted.length ? new Set() : new Set(sorted.map((entry) => entry.id)))}
            >
              {selected.size === sorted.length ? 'ሁሉንም አስወግድ' : 'ሁሉንም ምረጥ'}
            </button>
          </div>
          <div className="stack" style={{ gap: 6, marginTop: 8 }}>
            {sorted.slice(0, 40).map((entry) => (
              <label key={entry.id} className="ai-select-row">
                <input type="checkbox" checked={selected.has(entry.id)} onChange={() => toggle(entry.id)} />
                <span className="grow">
                  <strong className="tiny">{entry.date}</strong>
                  <span className="ai-select-text">{entry.text.slice(0, 120)}{entry.text.length > 120 ? '…' : ''}</span>
                </span>
              </label>
            ))}
          </div>
          <button className="btn primary" style={{ marginTop: 12 }} disabled={selected.size === 0 || busy || !ai.consents.journal} onClick={() => void analyze()}>
            <Icon name="sparkle" size={16} /> {busy ? 'በመተንተን ላይ…' : 'የተመረጡትን ተንትን'}
          </button>
        </div>
      )}

      {outcome?.data ? (
        <div className="card accent">
          <div className="row-between">
            <div className="card-title"><Icon name="sparkle" size={17} className="icon" /> ውጤት</div>
            <AIStatusChip status={outcome.status} />
          </div>
          <div className="gold-rule" />
          <p style={{ fontSize: '0.88rem' }}>{outcome.data.summary}</p>
          {outcome.data.supportNote ? <Notice tone="danger" icon="heart">{outcome.data.supportNote}</Notice> : null}

          {outcome.data.themes.length > 0 ? (
            <div className="stack" style={{ gap: 8 }}>
              {outcome.data.themes.map((theme) => (
                <div key={theme.name} className="theme-row">
                  <div className="row-between">
                    <strong style={{ fontSize: '0.88rem' }}>{theme.name}</strong>
                    <span className="tag gold">በ{theme.count} ማስታወሻ ተደግሟል</span>
                  </div>
                  <p className="tiny" style={{ marginTop: 4 }}>ምሳሌ፦ {theme.example}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="tiny">ተደጋጋሚ ገጽታ አልተለየም። ይህ ማለት ምንም ነገር የለም ማለት አይደለም።</p>
          )}

          <div className="section-box">
            <strong className="tiny">የአንጸባራቂ ጥያቄዎች</strong>
            <ul className="ai-limits">
              {outcome.data.questions.map((question) => <li key={question}>{question}</li>)}
            </ul>
          </div>

          <p className="tiny">{outcome.data.disclaimer}</p>
          {outcome.notice ? <p className="tiny">{outcome.notice}</p> : null}
          <CitationList citations={outcome.citations} />
          <div className="row" style={{ gap: 8, marginTop: 10 }}>
            <button className="btn small primary" onClick={() => void saveAnalysis()}>
              <Icon name="download" size={14} /> ውጤቱን አስቀምጥ
            </button>
            <button className="btn small ghost" onClick={() => setOutcome(null)}>አጥፋ</button>
          </div>
        </div>
      ) : null}

      <div className="card flat">
        <div className="card-title"><Icon name="records" size={16} className="icon" /> የተቀመጡ ትንተናዎች</div>
        {saved.items.length === 0 ? (
          <p className="tiny">እስካሁን የተቀመጠ ትንተና የለም።</p>
        ) : (
          <div className="stack" style={{ gap: 8 }}>
            {[...saved.items]
              .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
              .map((record) => (
                <div key={record.id} className="row-between" style={{ alignItems: 'flex-start' }}>
                  <div className="grow">
                    <strong className="tiny">{new Date(record.createdAt).toLocaleDateString()}</strong>
                    <p className="tiny">{record.analysis.summary}</p>
                  </div>
                  <button
                    className="btn quiet"
                    aria-label="ትንተና አጥፋ"
                    onClick={async () => {
                      await deleteRecord('aiAnalyses', record.id);
                      useApp.getState().bumpData();
                    }}
                  >
                    <Icon name="trash" size={14} />
                  </button>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
