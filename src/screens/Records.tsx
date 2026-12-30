import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { EmptyState, Field, Modal, Notice, Progress, Segmented, Toggle } from '../components/ui';
import { useRecords, newId } from '../hooks/useRecords';
import { useApp } from '../state/appStore';
import { deleteRecord, getRecord, putRecord } from '../lib/vault';
import type { ExamSession } from '../engine/session';
import { analyzeSession } from '../engine/analysis';
import { REPORT_SECTION_TITLES, buildReport, reportToText, type ConfessionReport, type ReportSections } from '../engine/report';
import { downloadText } from '../lib/download';
import { relativeAmharic, todayISO } from '../lib/datetime';
import { formatEthiopian } from '../lib/ethiopianCalendar';
import { todayEthiopian } from '../lib/ethiopianCalendar';
import type {
  AfterConfessionEntry,
  ChecklistState,
  PriestNote,
  ReconciliationStep,
} from '../types/planner';

type Tab = 'sessions' | 'reports' | 'priest' | 'checklist' | 'after' | 'reconcile';

const TABS: Array<{ value: Tab; label: string }> = [
  { value: 'sessions', label: 'ምርመራዎች' },
  { value: 'reports', label: 'ሪፖርቶች' },
  { value: 'priest', label: 'ለካህን' },
  { value: 'checklist', label: 'ማረጋገጫ' },
  { value: 'after', label: 'ከንስሐ በኋላ' },
  { value: 'reconcile', label: 'ማስታረቅ' },
];

const CHECKLIST_DEFAULTS = [
  'የምርመራ ማስታወሻዎቼን ገምግሜያለሁ።',
  'ለካህን ማቅረብ የምፈልጋቸውን ጉዳዮች አደራጅቻለሁ።',
  'ዓላማዬንና ሁኔታዬን አስተውያለሁ።',
  'ይቅርታ መጠየቅ ያለብኝን ሰዎች ለይቻለሁ።',
  'ለካህን የምጠይቃቸውን ጥያቄዎች ጽፌያለሁ።',
  'ከንስሐ በፊት ጸሎት አድርጌያለሁ።',
];

export function RecordsScreen() {
  const [params, setParams] = useSearchParams();
  const initial = (params.get('tab') as Tab) || 'sessions';
  const [tab, setTab] = useState<Tab>(TABS.some((t) => t.value === initial) ? initial : 'sessions');

  function changeTab(next: Tab) {
    setTab(next);
    setParams({ tab: next }, { replace: true });
  }

  return (
    <div className="page">
      <div className="page-head">
        <h1>መዝገቦቼ</h1>
        <p>ሁሉም መዝገቦች በመሣሪያህ ላይ ተመስጥረው ይቀመጣሉ። ማንም አያያቸውም።</p>
        <p className="en-sub">My records · reports, priest notes, checklists and reconciliation</p>
      </div>

      <Segmented options={TABS} value={tab} onChange={changeTab} />

      {tab === 'sessions' ? <SessionsTab /> : null}
      {tab === 'reports' ? <ReportsTab /> : null}
      {tab === 'priest' ? <PriestTab /> : null}
      {tab === 'checklist' ? <ChecklistTab /> : null}
      {tab === 'after' ? <AfterTab /> : null}
      {tab === 'reconcile' ? <ReconcileTab /> : null}
    </div>
  );
}

/* ------------------------------- Sessions ------------------------------- */

function SessionsTab() {
  const navigate = useNavigate();
  const sessions = useRecords<ExamSession & { id: string }>('sessions');
  const showToast = useApp((state) => state.showToast);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  if (sessions.items.length === 0) {
    return (
      <EmptyState
        icon="searchHeart"
        title="እስካሁን ምርመራ የለም"
        body="ሕሊናን መመርመር በትንሽ ጊዜ መጀመር ይቻላል።"
        action={<button className="btn primary" onClick={() => navigate('/exam')}>ምርመራ ጀምር</button>}
      />
    );
  }

  return (
    <div className="stack">
      {sessions.items.map((session) => {
        const answered = Object.keys(session.answers ?? {}).length;
        return (
          <div key={session.id} className="card">
            <div className="row-between" style={{ alignItems: 'flex-start' }}>
              <div className="grow">
                <strong style={{ fontSize: '0.92rem' }}>{session.title}</strong>
                <p className="tiny" style={{ marginTop: 2 }}>
                  {relativeAmharic(session.updatedAt ?? session.createdAt ?? new Date().toISOString())} · {answered} / {session.questionIds?.length ?? 0} ጥያቄ
                </p>
              </div>
              <span className={`tag ${session.status === 'completed' ? 'forest' : 'gold'}`}>
                {session.status === 'completed' ? 'ተጠናቅቋል' : 'በሂደት'}
              </span>
            </div>
            <div style={{ marginTop: 8 }}>
              <Progress value={session.questionIds?.length ? (answered / session.questionIds.length) * 100 : 0} />
            </div>
            <div className="row" style={{ gap: 8, marginTop: 12 }}>
              <button
                className="btn small primary grow"
                onClick={() => navigate(session.status === 'completed' ? `/exam/result/${session.id}` : `/exam/session/${session.id}`)}
              >
                {session.status === 'completed' ? 'ትንተና ተመልከት' : 'ቀጥል'}
              </button>
              <button className="btn small ghost" onClick={() => setConfirmId(session.id)} aria-label="አጥፋ">
                <Icon name="trash" size={16} />
              </button>
            </div>
          </div>
        );
      })}

      <Modal
        open={Boolean(confirmId)}
        title="ምርመራውን ማጥፋት?"
        subtitle="ይህ እርምጃ አይመለስም።"
        onClose={() => setConfirmId(null)}
        actions={
          <>
            <button className="btn ghost grow" onClick={() => setConfirmId(null)}>ተወፍር</button>
            <button
              className="btn danger grow"
              onClick={async () => {
                if (confirmId) {
                  await deleteRecord('sessions', confirmId);
                  useApp.getState().bumpData();
                  showToast('ተጠፍቷል');
                }
                setConfirmId(null);
              }}
            >
              አጥፋ
            </button>
          </>
        }
      />
    </div>
  );
}

/* -------------------------------- Reports ------------------------------- */

function ReportsTab() {
  const reports = useRecords<ConfessionReport & { id: string }>('reports');
  const sessions = useRecords<ExamSession & { id: string }>('sessions');
  const showToast = useApp((state) => state.showToast);
  const [editing, setEditing] = useState<(ConfessionReport & { id: string }) | null>(null);
  const [busy, setBusy] = useState(false);

  async function createFromSession(sessionId: string) {
    const session = await getRecord<ExamSession>('sessions', sessionId);
    if (!session) return;
    const analysis = analyzeSession(session);
    const report = buildReport(analysis) as ConfessionReport & { id: string };
    await putRecord('reports', report);
    useApp.getState().bumpData();
    setEditing(report);
  }

  async function exportPdf(report: ConfessionReport & { id: string }) {
    setBusy(true);
    try {
      const { downloadPdf } = await import('../lib/pdf');
      await downloadPdf(
        {
          title: report.title,
          subtitle: 'የንስሐ ዝግጅት ሪፖርት — በካህን ፊት ለመቅረብ የተዘጋጀ',
          meta: [`ቀን፦ ${report.ethiopianDate}`, 'ይህ ሰነድ የግል ዝግጅት መሣሪያ ነው። የመጨረሻ ፍርድ አይሰጥም።'],
          sections: (Object.keys(REPORT_SECTION_TITLES) as Array<keyof ReportSections>).map((key) => ({
            heading: REPORT_SECTION_TITLES[key],
            paragraphs: report.sections[key].split('\n').filter((line) => line.trim().length > 0),
          })),
          footerNote:
            'በካህንህ ፊት የምታካፍለው ነገር በራስህ ፍቃድ ብቻ ነው። ኑዛዜ የንስሐ ሥርዓትን አይተካም።',
          confidential: true,
        },
        `nuzaze-confession-${report.id}`,
      );
      showToast('PDF ተዘጋጅቷል');
    } catch {
      showToast('PDF መፍጠር አልተቻለም');
    } finally {
      setBusy(false);
    }
  }

  const completedSessions = sessions.items.filter((session) => session.status === 'completed');

  return (
    <div className="stack">
      {completedSessions.length > 0 ? (
        <div className="card">
          <div className="card-title"><Icon name="plus" size={18} className="icon" /> ከተጠናቀቀ ምርመራ ሪፖርት ፍጠር</div>
          <div className="gold-rule" />
          <div className="stack" style={{ gap: 6 }}>
            {completedSessions.slice(0, 4).map((session) => (
              <button key={session.id} className="widget-row" style={{ textAlign: 'left' }} onClick={() => void createFromSession(session.id)}>
                <Icon name="records" size={16} />
                <span className="grow" style={{ fontSize: '0.84rem' }}>{session.title}</span>
                <span className="tiny">{relativeAmharic(session.completedAt ?? session.updatedAt ?? '')}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {reports.items.length === 0 ? (
        <EmptyState icon="records" title="ሪፖርት የለም" body="ከተጠናቀቀ ምርመራ የንስሐ ዝግጅት ሪፖርት መፍጠር ትችላለህ።" />
      ) : (
        reports.items.map((report) => (
          <div key={report.id} className="card">
            <strong style={{ fontSize: '0.92rem' }}>{report.title}</strong>
            <p className="tiny" style={{ marginTop: 2 }}>{report.ethiopianDate} · {report.status === 'ready' ? 'ዝግጁ' : 'ረቂቅ'}</p>
            <div className="row" style={{ gap: 8, marginTop: 10 }}>
              <button className="btn small primary grow" onClick={() => setEditing(report)}>ክፈት / አርትዕ</button>
              <button className="btn small ghost" onClick={() => void exportPdf(report)} disabled={busy} aria-label="PDF አውጣ">
                <Icon name="download" size={16} />
              </button>
            </div>
          </div>
        ))
      )}

      <Notice tone="warn" icon="shield">
        ሪፖርቶች በመሣሪያህ ላይ ብቻ ይቀመጣሉ። ወደ PDF ስታወጣ የመረጥከው ክፍል ብቻ ይካተታል።
      </Notice>

      {editing ? (
        <ReportEditor
          report={editing}
          onClose={() => setEditing(null)}
          onExport={() => void exportPdf(editing)}
        />
      ) : null}
    </div>
  );
}

function ReportEditor({
  report,
  onClose,
  onExport,
}: {
  report: ConfessionReport & { id: string };
  onClose: () => void;
  onExport: () => void;
}) {
  const [draft, setDraft] = useState(report);
  const [busy, setBusy] = useState(false);
  const showToast = useApp((state) => state.showToast);
  const keys = Object.keys(REPORT_SECTION_TITLES) as Array<keyof ReportSections>;

  function updateSection(key: keyof ReportSections, value: string) {
    setDraft((prev) => ({ ...prev, sections: { ...prev.sections, [key]: value } }));
  }

  async function save() {
    setBusy(true);
    await putRecord('reports', { ...draft, updatedAt: new Date().toISOString(), status: 'ready' });
    useApp.getState().bumpData();
    setBusy(false);
    showToast('ሪፖርቱ ተቀምጧል');
  }

  return (
    <Modal
      open
      title="የንስሐ ዝግጅት ሪፖርት"
      subtitle="ማንኛውንም ክፍል ማርትዕ ትችላለህ። የማትፈልገውን ክፍል ማጥፋት ትችላለህ።"
      onClose={onClose}
      actions={
        <>
          <button className="btn ghost grow" onClick={onClose}>ዝጋ</button>
          <button className="btn primary grow" onClick={() => void save()} disabled={busy}>አስቀምጥ</button>
        </>
      }
    >
      <div className="stack">
        <Field label="አርዕስት">
          <input
            className="input"
            value={draft.title}
            onChange={(event) => setDraft((prev) => ({ ...prev, title: event.target.value }))}
          />
        </Field>

        <div className="card flat" style={{ background: 'var(--surface-2)' }}>
          <Toggle
            checked={draft.includeContext}
            onChange={(next) => setDraft((prev) => ({ ...prev, includeContext: next }))}
            label="ተጨማሪ ሁኔታዎችን አካትት"
            description="የመለስካቸውን ተከታይ ጥያቄዎች ያካትታል።"
          />
          <Toggle
            checked={draft.includeNotes}
            onChange={(next) => setDraft((prev) => ({ ...prev, includeNotes: next }))}
            label="የግል ማብራሪያዎችን አካትት"
            description="ያልተመረጠ በሆነ ጊዜ የግል ማስታወሻዎች አይታተሙም።"
          />
        </div>

        {keys.map((key) => (
          <Field key={key} label={REPORT_SECTION_TITLES[key]}>
            <textarea
              className="textarea"
              value={draft.sections[key]}
              onChange={(event) => updateSection(key, event.target.value)}
              rows={key === 'matters' ? 8 : 4}
            />
          </Field>
        ))}

        <div className="row" style={{ gap: 8 }}>
          <button className="btn gold grow" onClick={onExport}>
            <Icon name="download" size={16} /> PDF አውጣ
          </button>
          <button
            className="btn ghost grow"
            onClick={() => downloadText(reportToText(draft), `nuzaze-report-${draft.id}.txt`)}
          >
            <Icon name="note" size={16} /> ጽሑፍ
          </button>
        </div>
      </div>
    </Modal>
  );
}

/* -------------------------------- Priest -------------------------------- */

function PriestTab() {
  const notes = useRecords<PriestNote>('priestNotes');
  const [question, setQuestion] = useState('');
  const [context, setContext] = useState('');
  const showToast = useApp((state) => state.showToast);

  async function add() {
    if (!question.trim()) return;
    const now = new Date().toISOString();
    await putRecord('priestNotes', {
      id: newId('priest'),
      question: question.trim(),
      context: context.trim(),
      status: 'open',
      createdAt: now,
      updatedAt: now,
    } satisfies PriestNote);
    setQuestion('');
    setContext('');
    useApp.getState().bumpData();
    showToast('ጥያቄው ተቀምጧል');
  }

  return (
    <div className="stack">
      <div className="card">
        <div className="card-title"><Icon name="assistant" size={18} className="icon" /> ለካህን የሚቀርቡ ጥያቄዎች</div>
        <div className="gold-rule" />
        <Field label="ጥያቄ">
          <textarea className="textarea" value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="ለምሳሌ፦ ይህ ልማድ እንዴት ሊስተካከል ይችላል?" />
        </Field>
        <Field label="አውድ (አማራጭ)">
          <input className="input" value={context} onChange={(event) => setContext(event.target.value)} placeholder="አጭር ማብራሪያ" />
        </Field>
        <button className="btn primary block" style={{ marginTop: 10 }} onClick={() => void add()} disabled={!question.trim()}>
          <Icon name="plus" size={16} /> ጨምር
        </button>
      </div>

      {notes.items.length === 0 ? (
        <EmptyState icon="note" title="ጥያቄ አልተመዘገበም" body="ለመንፈሳዊ አባትህ መጠየቅ የምትፈልገውን እዚህ መጻፍ ትችላለህ።" />
      ) : (
        notes.items.map((note) => (
          <div key={note.id} className="card">
            <div className="row-between" style={{ alignItems: 'flex-start' }}>
              <p style={{ fontSize: '0.9rem', fontWeight: 600 }}>{note.question}</p>
              <span className={`tag ${note.status === 'asked' ? 'forest' : 'gold'}`}>
                {note.status === 'asked' ? 'ተጠይቋል' : 'ያልተጠየቀ'}
              </span>
            </div>
            {note.context ? <p className="tiny" style={{ marginTop: 4 }}>{note.context}</p> : null}
            <div className="row" style={{ gap: 8, marginTop: 10 }}>
              <button
                className="btn small ghost grow"
                onClick={async () => {
                  await putRecord('priestNotes', { ...note, status: note.status === 'asked' ? 'open' : 'asked', updatedAt: new Date().toISOString() });
                  useApp.getState().bumpData();
                }}
              >
                {note.status === 'asked' ? 'ወደ ያልተጠየቀ' : 'ተጠይቋል'}
              </button>
              <button
                className="btn small ghost"
                onClick={async () => {
                  await deleteRecord('priestNotes', note.id);
                  useApp.getState().bumpData();
                }}
                aria-label="አጥፋ"
              >
                <Icon name="trash" size={16} />
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

/* ------------------------------- Checklist ------------------------------ */

function ChecklistTab() {
  const [state, setState] = useState<ChecklistState | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async () => {
      const existing = await getRecord<ChecklistState>('checklists', 'before-confession');
      if (existing) {
        // Merge in any new default items added in later versions.
        const labels = new Set(existing.items.map((item) => item.label));
        const merged = {
          ...existing,
          items: [...existing.items, ...CHECKLIST_DEFAULTS.filter((label) => !labels.has(label)).map((label, index) => ({
            id: `item-${existing.items.length + index}`,
            label,
            done: false,
          }))],
        };
        setState(merged);
      } else {
        const now = new Date().toISOString();
        setState({
          id: 'before-confession',
          items: CHECKLIST_DEFAULTS.map((label, index) => ({ id: `item-${index}`, label, done: false })),
          createdAt: now,
          updatedAt: now,
        });
      }
      setLoading(false);
    })();
  }, []);

  const done = state?.items.filter((item) => item.done).length ?? 0;

  async function toggle(id: string) {
    if (!state) return;
    const next: ChecklistState = {
      ...state,
      items: state.items.map((item) => (item.id === id ? { ...item, done: !item.done } : item)),
      updatedAt: new Date().toISOString(),
    };
    setState(next);
    await putRecord('checklists', next);
    useApp.getState().bumpData();
  }

  if (loading || !state) return <p className="muted">በመጫን ላይ…</p>;

  return (
    <div className="stack">
      <div className="card">
        <div className="card-title"><Icon name="checkCircle" size={18} className="icon" /> ከንስሐ በፊት ማረጋገጫ</div>
        <div className="gold-rule" />
        <div className="row-between" style={{ marginBottom: 6 }}>
          <span className="tiny">{done} / {state.items.length} ተጠናቅቋል</span>
        </div>
        <Progress value={(done / state.items.length) * 100} />
        <div className="list" style={{ marginTop: 10 }}>
          {state.items.map((item) => (
            <button key={item.id} className="list-item" onClick={() => void toggle(item.id)}>
              <Icon name={item.done ? 'checkCircle' : 'play'} size={19} className="icon" />
              <span className="grow" style={{ fontSize: '0.86rem', textDecoration: item.done ? 'line-through' : 'none' }}>
                {item.label}
              </span>
            </button>
          ))}
        </div>
      </div>
      <Notice tone="info" icon="clock">
        ይህ ዝርዝር ማስታወሻ ነው፤ የግዴታ ሁኔታ አይደለም። የማትፈልገውን እርምጃ መዝለል ትችላለህ።
      </Notice>
    </div>
  );
}

/* --------------------------------- After -------------------------------- */

function AfterTab() {
  const entries = useRecords<AfterConfessionEntry>('afterConfession');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ date: todayISO(), reflection: '', guidance: '', commitments: '', followUp: '' });
  const showToast = useApp((state) => state.showToast);

  async function save() {
    const now = new Date().toISOString();
    await putRecord('afterConfession', {
      id: newId('after'),
      ...form,
      createdAt: now,
      updatedAt: now,
    } satisfies AfterConfessionEntry);
    setOpen(false);
    setForm({ date: todayISO(), reflection: '', guidance: '', commitments: '', followUp: '' });
    useApp.getState().bumpData();
    showToast('ማስታወሻው ተቀምጧል');
  }

  return (
    <div className="stack">
      <button className="btn primary block" onClick={() => setOpen(true)}>
        <Icon name="plus" size={16} /> ከንስሐ በኋላ ማስታወሻ ጨምር
      </button>

      {entries.items.length === 0 ? (
        <EmptyState icon="sparkle" title="ማስታወሻ የለም" body="ከካህን ጋር ከተነጋገርክ በኋላ የተሰጠህን መመሪያና ቃልህን መመዝገብ ይጠቅማል።" />
      ) : (
        entries.items.map((entry) => (
          <div key={entry.id} className="card">
            <div className="row-between">
              <strong style={{ fontSize: '0.9rem' }}>{formatEthiopian(todayEthiopian(new Date(entry.date)))}</strong>
              <button
                className="btn quiet"
                aria-label="አጥፋ"
                onClick={async () => {
                  await deleteRecord('afterConfession', entry.id);
                  useApp.getState().bumpData();
                }}
              >
                <Icon name="trash" size={16} />
              </button>
            </div>
            {[
              ['አንጸባራቂ', entry.reflection],
              ['የተቀበልኩት መመሪያ', entry.guidance],
              ['ቃል', entry.commitments],
              ['በቀጣይ ለመነጋገር', entry.followUp],
            ].map(([label, value]) =>
              value ? (
                <div key={label} style={{ marginTop: 8 }}>
                  <span className="tiny" style={{ fontWeight: 600 }}>{label}</span>
                  <p className="muted" style={{ fontSize: '0.84rem' }}>{value}</p>
                </div>
              ) : null,
            )}
          </div>
        ))
      )}

      <Modal
        open={open}
        title="ከንስሐ በኋላ"
        subtitle="የተሰጠህን መመሪያና የራስህን ቃል መመዝገብ።"
        onClose={() => setOpen(false)}
        actions={
          <>
            <button className="btn ghost grow" onClick={() => setOpen(false)}>ተወፍር</button>
            <button className="btn primary grow" onClick={() => void save()}>አስቀምጥ</button>
          </>
        }
      >
        <div className="stack">
          <Field label="ቀን">
            <input className="input" type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} />
          </Field>
          {[
            ['reflection', 'የግል አንጸባራቂ'],
            ['guidance', 'የተቀበልኩት መመሪያ'],
            ['commitments', 'ቃል / ቁርጠኝነት'],
            ['followUp', 'በቀጣይ መነጋገር ያለብኝ'],
          ].map(([key, label]) => (
            <Field key={key} label={label}>
              <textarea
                className="textarea"
                value={form[key as keyof typeof form] as string}
                onChange={(event) => setForm({ ...form, [key]: event.target.value })}
                rows={3}
              />
            </Field>
          ))}
        </div>
      </Modal>
    </div>
  );
}

/* ------------------------------- Reconcile ------------------------------ */

function ReconcileTab() {
  const steps = useRecords<ReconciliationStep>('reconciliations');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ person: '', situation: '', step: '', safetyChecked: false });
  const showToast = useApp((state) => state.showToast);

  async function save() {
    const now = new Date().toISOString();
    await putRecord('reconciliations', {
      id: newId('recon'),
      person: form.person,
      situation: form.situation,
      step: form.step,
      status: 'todo',
      safetyChecked: form.safetyChecked,
      createdAt: now,
      updatedAt: now,
    } satisfies ReconciliationStep);
    setOpen(false);
    setForm({ person: '', situation: '', step: '', safetyChecked: false });
    useApp.getState().bumpData();
    showToast('ተቀምጧል');
  }

  const grouped = useMemo(() => {
    return {
      todo: steps.items.filter((step) => step.status === 'todo'),
      doing: steps.items.filter((step) => step.status === 'doing'),
      done: steps.items.filter((step) => step.status === 'done'),
    };
  }, [steps.items]);

  const labels: Record<ReconciliationStep['status'], string> = {
    todo: 'ለማድረግ',
    doing: 'በሂደት',
    done: 'ተጠናቅቋል',
  };

  return (
    <div className="stack">
      <Notice tone="danger" icon="warning">
        መገናኘት ለራስህ ወይም ለሌላው አደጋ የሚያመጣ ከሆነ አትገናኝ። በዚህ ጊዜ ካህን ወይም የሚታመን ሰው አማክር።
      </Notice>

      <button className="btn primary block" onClick={() => setOpen(true)}>
        <Icon name="plus" size={16} /> የማስታረቅ እርምጃ ጨምር
      </button>

      {steps.items.length === 0 ? (
        <EmptyState icon="users" title="እቅድ የለም" body="ይቅርታ መጠየቅ፣ ንብረት መመለስ ወይም ግንኙነት መጠገን — አንድ ትንሽ እርምጃ መጀመር ትችላለህ።" />
      ) : (
        grouped.todo.concat(grouped.doing, grouped.done).map((step) => (
          <div key={step.id} className="card">
            <div className="row-between" style={{ alignItems: 'flex-start' }}>
              <div className="grow">
                <strong style={{ fontSize: '0.9rem' }}>{step.step}</strong>
                {step.person ? <p className="tiny" style={{ marginTop: 2 }}>የሚመለከተው፦ {step.person}</p> : null}
                {step.situation ? <p className="muted" style={{ fontSize: '0.82rem', marginTop: 4 }}>{step.situation}</p> : null}
              </div>
              <span className={`tag ${step.status === 'done' ? 'forest' : step.status === 'doing' ? 'gold' : ''}`}>{labels[step.status]}</span>
            </div>
            <div className="row" style={{ gap: 8, marginTop: 10 }}>
              <button
                className="btn small ghost grow"
                onClick={async () => {
                  const order: Array<ReconciliationStep['status']> = ['todo', 'doing', 'done'];
                  const next = order[(order.indexOf(step.status) + 1) % order.length];
                  await putRecord('reconciliations', { ...step, status: next, updatedAt: new Date().toISOString() });
                  useApp.getState().bumpData();
                }}
              >
                ሁኔታ ቀይር
              </button>
              <button
                className="btn small ghost"
                onClick={async () => {
                  await deleteRecord('reconciliations', step.id);
                  useApp.getState().bumpData();
                }}
                aria-label="አጥፋ"
              >
                <Icon name="trash" size={16} />
              </button>
            </div>
          </div>
        ))
      )}

      <Modal
        open={open}
        title="የማስታረቅ እርምጃ"
        onClose={() => setOpen(false)}
        actions={
          <>
            <button className="btn ghost grow" onClick={() => setOpen(false)}>ተወፍር</button>
            <button className="btn primary grow" onClick={() => void save()} disabled={!form.step.trim()}>አስቀምጥ</button>
          </>
        }
      >
        <div className="stack">
          <Field label="የሚመለከተው ሰው (አማራጭ)">
            <input className="input" value={form.person} onChange={(event) => setForm({ ...form, person: event.target.value })} />
          </Field>
          <Field label="እርምጃ">
            <textarea className="textarea" value={form.step} onChange={(event) => setForm({ ...form, step: event.target.value })} rows={3} placeholder="ለምሳሌ፦ ይቅርታ መጠየቅ" />
          </Field>
          <Field label="ሁኔታ">
            <textarea className="textarea" value={form.situation} onChange={(event) => setForm({ ...form, situation: event.target.value })} rows={2} />
          </Field>
          <Toggle
            checked={form.safetyChecked}
            onChange={(next) => setForm({ ...form, safetyChecked: next })}
            label="ደህንነቱን አረጋግጫለሁ"
            description="መገናኘቱ ለራሴም ለሌላውም አደጋ አያመጣም።"
          />
        </div>
      </Modal>
    </div>
  );
}
