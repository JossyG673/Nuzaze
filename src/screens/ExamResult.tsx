import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Notice, Progress } from '../components/ui';
import { LEVEL_HINT, LEVEL_LABEL, analyzeSession, type ConcernItem } from '../engine/analysis';
import { buildReport } from '../engine/report';
import { getRecord, putRecord } from '../lib/vault';
import { formatEthiopian } from '../lib/ethiopianCalendar';
import { todayEthiopian } from '../lib/ethiopianCalendar';
import type { ExamSession } from '../engine/session';
import { useApp } from '../state/appStore';
import { newId } from '../hooks/useRecords';
import type { PriestNote, ReconciliationStep } from '../types/planner';

export function ExamResultScreen() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const showToast = useApp((state) => state.showToast);
  const bumpData = useApp((state) => state.bumpData);
  const [session, setSession] = useState<ExamSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'concern' | 'attention' | 'reflection' | 'open'>('all');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (!id) return;
      const record = await getRecord<ExamSession>('sessions', id);
      if (cancelled) return;
      setSession(record ?? null);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const analysis = useMemo(() => (session ? analyzeSession(session) : null), [session]);
  const items = analysis?.items ?? [];
  const filtered = filter === 'all' ? items : items.filter((item) => item.level === filter);

  async function createReport() {
    if (!session || !analysis) return;
    setBusy(true);
    try {
      const report = buildReport(analysis, { includeContext: true, includeNotes: false });
      await putRecord('reports', report);
      bumpData();
      showToast('የንስሐ ዝግጅት ሪፖርት ተፈጥሯል');
      navigate('/records?tab=reports');
    } finally {
      setBusy(false);
    }
  }

  async function addPriestQuestions() {
    if (!analysis) return;
    setBusy(true);
    const now = new Date().toISOString();
    for (const question of analysis.questionsForPriest.slice(0, 6)) {
      const note: PriestNote = {
        id: newId('priest'),
        question,
        context: `ከ«${analysis.title}» ምርመራ (${formatEthiopian(todayEthiopian())})`,
        status: 'open',
        createdAt: now,
        updatedAt: now,
      };
      await putRecord('priestNotes', note);
    }
    bumpData();
    setBusy(false);
    showToast('ለካህን ጥያቄዎች ተቀምጠዋል');
  }

  async function addReconciliation() {
    if (!analysis) return;
    setBusy(true);
    const now = new Date().toISOString();
    for (const step of analysis.reconciliation.slice(0, 5)) {
      const record: ReconciliationStep = {
        id: newId('recon'),
        person: '',
        situation: step,
        step,
        status: 'todo',
        safetyChecked: false,
        createdAt: now,
        updatedAt: now,
      };
      await putRecord('reconciliations', record);
    }
    bumpData();
    setBusy(false);
    showToast('የማስታረቅ እቅድ ተፈጥሯል');
  }

  if (loading) return <div className="page"><p className="muted">በመጫን ላይ…</p></div>;
  if (!session || !analysis) {
    return (
      <div className="page">
        <Notice tone="warn" icon="warning">ምርመራው አልተገኘም።</Notice>
        <button className="btn primary" onClick={() => navigate('/exam')}>ተመለስ</button>
      </div>
    );
  }

  const actionable = items.filter((item) => item.level === 'concern' || item.level === 'attention');

  return (
    <div className="page">
      <div className="row" style={{ gap: 8 }}>
        <button className="header-action" onClick={() => navigate('/records')} aria-label="ተመለስ">
          <Icon name="arrowLeft" size={19} />
        </button>
        <div className="grow">
          <h1 style={{ fontSize: '1.22rem' }}>የምርመራ ትንተና</h1>
          <p className="tiny">{analysis.title} · {formatEthiopian(todayEthiopian(), { numerals: false })}</p>
        </div>
      </div>

      <div className="grid-3">
        <div className="stat">
          <span className="value">{analysis.overview.answered}</span>
          <span className="label">የተመለሱ ጥያቄዎች</span>
        </div>
        <div className="stat">
          <span className="value">{actionable.length}</span>
          <span className="label">የታዩ ጉዳዮች</span>
        </div>
        <div className="stat">
          <span className="value">{analysis.questionsForPriest.length}</span>
          <span className="label">ለካህን ጥያቄዎች</span>
        </div>
      </div>

      <Notice tone="warn" icon="shield">{analysis.disclaimer}</Notice>

      <div className="card">
        <div className="card-title"><Icon name="chart" size={18} className="icon" /> በክፍል የተከፋፈለ እይታ</div>
        <div className="gold-rule" />
        <div className="stack">
          {analysis.byCategory
            .filter((stat) => stat.answered > 0)
            .map((stat) => (
              <div key={stat.id}>
                <div className="row-between" style={{ marginBottom: 4 }}>
                  <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>{stat.name}</span>
                  <span className="tiny">
                    {stat.answered}/{stat.total}
                    {stat.attention > 0 ? ` · ${stat.attention} ትኩረት` : ''}
                  </span>
                </div>
                <Progress value={stat.total ? (stat.answered / stat.total) * 100 : 0} />
              </div>
            ))}
        </div>
        <p className="tiny" style={{ marginTop: 10 }}>
          እነዚህ ቁጥሮች የተመለሱ ጥያቄዎችንና የታዩ ጉዳዮችን ብቻ ያሳያሉ፤ የኃጢአት ወይም የቅድስና ውጤት አይደሉም።
        </p>
      </div>

      {analysis.patterns.length > 0 ? (
        <div className="card accent">
          <div className="card-title"><Icon name="refresh" size={18} className="icon" /> ተደጋጋሚ አቅጣጫዎች</div>
          <div className="gold-rule" />
          <div className="stack">
            {analysis.patterns.map((pattern) => (
              <p key={pattern.areaLabel} className="muted" style={{ fontSize: '0.84rem' }}>{pattern.note}</p>
            ))}
          </div>
        </div>
      ) : null}

      <div className="section-title">
        <h2>የታዩ ጉዳዮች</h2>
        <span className="muted">{filtered.length}</span>
      </div>

      <div className="segmented">
        {([
          ['all', 'ሁሉም'],
          ['concern', 'ሊታይ የሚገባ'],
          ['attention', 'ትኩረት'],
          ['reflection', 'ለአንጸባራቂ'],
          ['open', 'ግልጽ ያልሆነ'],
        ] as const).map(([value, label]) => (
          <button key={value} className={filter === value ? 'active' : ''} onClick={() => setFilter(value)}>
            {label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <p className="muted" style={{ fontSize: '0.86rem' }}>
            በዚህ ምድብ የተመዘገበ ጉዳይ አልተገኘም። ይህ ማለት ምንም ነገር የለም ማለት አይደለም፤ ማንኛውንም ጉዳይ በራስህ ማከል ትችላለህ።
          </p>
        </div>
      ) : null}

      <div className="stack">
        {filtered.map((item) => (
          <ConcernCard
            key={item.id}
            item={item}
            expanded={expanded === item.id}
            onToggle={() => setExpanded(expanded === item.id ? null : item.id)}
          />
        ))}
      </div>

      {analysis.reflections.length > 0 ? (
        <div className="card">
          <div className="card-title"><Icon name="sparkle" size={18} className="icon" /> የግል አንጸባራቂ</div>
          <div className="gold-rule" />
          <ul className="stack" style={{ paddingLeft: 18, margin: 0, fontSize: '0.85rem', color: 'var(--ink-soft)' }}>
            {analysis.reflections.map((reflection) => (
              <li key={reflection}>{reflection}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {analysis.questionsForPriest.length > 0 ? (
        <div className="card">
          <div className="row-between">
            <div className="card-title"><Icon name="assistant" size={18} className="icon" /> ለካህን መጠየቅ የሚገቡ</div>
            <button className="btn small ghost" onClick={() => void addPriestQuestions()} disabled={busy}>
              አክል
            </button>
          </div>
          <div className="gold-rule" />
          <ul className="stack" style={{ paddingLeft: 18, margin: 0, fontSize: '0.84rem', color: 'var(--ink-soft)' }}>
            {analysis.questionsForPriest.slice(0, 6).map((question) => (
              <li key={question}>{question}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {analysis.reconciliation.length > 0 ? (
        <div className="card">
          <div className="row-between">
            <div className="card-title"><Icon name="users" size={18} className="icon" /> የማስታረቅ እድሎች</div>
            <button className="btn small ghost" onClick={() => void addReconciliation()} disabled={busy}>
              እቅድ ፍጠር
            </button>
          </div>
          <div className="gold-rule" />
          <ul className="stack" style={{ paddingLeft: 18, margin: 0, fontSize: '0.84rem', color: 'var(--ink-soft)' }}>
            {analysis.reconciliation.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ul>
          <p className="tiny" style={{ marginTop: 8 }}>
            መገናኘት ለራስህ ወይም ለሌላው አደጋ የሚያመጣ ከሆነ አትገናኝ፤ ካህን አማክር።
          </p>
        </div>
      ) : null}

      {analysis.forgottenMatters.length > 0 ? (
        <div className="card">
          <div className="card-title"><Icon name="note" size={18} className="icon" /> የጨመርካቸው ጉዳዮች</div>
          <div className="gold-rule" />
          <ul className="stack" style={{ paddingLeft: 18, margin: 0, fontSize: '0.85rem' }}>
            {analysis.forgottenMatters.map((matter, index) => (
              <li key={`${matter}-${index}`}>{matter}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="stack" style={{ marginTop: 4 }}>
        <button className="btn primary block" onClick={() => void createReport()} disabled={busy}>
          <Icon name="records" size={17} /> የንስሐ ዝግጅት ሪፖርት ፍጠር
        </button>
        <button className="btn ghost block" onClick={() => navigate('/records?tab=journal')}>
          <Icon name="journal" size={17} /> በጆርናል አንጸባርቅ
        </button>
      </div>
    </div>
  );
}

function ConcernCard({
  item,
  expanded,
  onToggle,
}: {
  item: ConcernItem;
  expanded: boolean;
  onToggle: () => void;
}) {
  const tone =
    item.level === 'concern' ? 'brand' : item.level === 'attention' ? 'gold' : item.level === 'open' ? 'info' : 'forest';
  return (
    <button className="card" style={{ textAlign: 'left' }} onClick={onToggle}>
      <div className="row-between" style={{ alignItems: 'flex-start', gap: 8 }}>
        <span className="grow">
          <span className="row wrap" style={{ gap: 6, marginBottom: 6 }}>
            <span className={`tag ${tone}`}>{LEVEL_LABEL[item.level]}</span>
            <span className="tag">{item.areaLabel}</span>
            {item.priest ? <span className="tag danger">የካህን መመሪያ ይመከራል</span> : null}
          </span>
          <span style={{ display: 'block', fontWeight: 600, fontSize: '0.9rem', lineHeight: 1.6 }}>{item.questionText}</span>
        </span>
        <Icon name={expanded ? 'chevronDown' : 'chevronRight'} size={17} className="chev" />
      </div>
      <p className="tiny" style={{ marginTop: 6 }}>ምላሽ፦ {item.answerLabel} · {item.possibleConcern}</p>

      {expanded ? (
        <div className="stack" style={{ marginTop: 12, gap: 10, cursor: 'default' }}>
          <div>
            <strong style={{ fontSize: '0.8rem' }}>ማብራሪያ</strong>
            <p className="muted" style={{ fontSize: '0.83rem', marginTop: 2 }}>{item.explanation}</p>
          </div>
          {item.note ? (
            <div>
              <strong style={{ fontSize: '0.8rem' }}>የግል ማብራሪያህ</strong>
              <p className="muted" style={{ fontSize: '0.83rem', marginTop: 2 }}>{item.note}</p>
            </div>
          ) : null}
          {item.context.length > 0 ? (
            <div>
              <strong style={{ fontSize: '0.8rem' }}>ተጨማሪ ሁኔታ</strong>
              <div className="stack" style={{ gap: 4, marginTop: 4 }}>
                {item.context.map((context, index) => (
                  <p key={index} className="tiny">• {context.question} — {context.answer}</p>
                ))}
              </div>
            </div>
          ) : null}
          <div>
            <strong style={{ fontSize: '0.8rem' }}>የግል አንጸባራቂ</strong>
            <p className="muted" style={{ fontSize: '0.83rem', marginTop: 2 }}>{item.reflection}</p>
          </div>
          <div>
            <strong style={{ fontSize: '0.8rem' }}>የሚቻል እርምጃ</strong>
            <p className="muted" style={{ fontSize: '0.83rem', marginTop: 2 }}>{item.action}</p>
          </div>
          {item.guidance ? <p className="tiny" style={{ fontStyle: 'italic' }}>{item.guidance}</p> : null}
          <p className="tiny">{LEVEL_HINT[item.level]}</p>
        </div>
      ) : null}
    </button>
  );
}
