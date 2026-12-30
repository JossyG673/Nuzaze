import { useMemo, useState } from 'react';
import { Icon } from '../../components/Icon';
import { Notice } from '../../components/ui';
import { useRecords, newId } from '../../hooks/useRecords';
import { putRecord } from '../../lib/vault';
import { useApp } from '../../state/appStore';
import { analyzeSession } from '../../engine/analysis';
import type { ExamSession } from '../../engine/session';
import type { ConfessionReport, ReportSections } from '../../engine/report';
import { REPORT_SECTION_TITLES } from '../../engine/report';
import { formatEthiopian, todayEthiopian } from '../../lib/ethiopianCalendar';
import { buildConfessionDraft, type ConfessionDraft, type DraftSectionKey } from '../../ai/engines/reportDraft';
import { runAI } from '../../ai/routing';
import type { AIOutcome } from '../../ai/types';
import { AIStatusChip, CitationList, ConsentGate } from '../../components/ai';
import { useAI } from '../../ai/useAI';

export function ReportDraftScreen() {
  const sessions = useRecords<ExamSession>('sessions');
  const { ai } = useAI();
  const showToast = useApp((state) => state.showToast);
  const completed = useMemo(
    () =>
      [...sessions.items]
        .filter((session) => session.status === 'completed')
        .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1)),
    [sessions.items],
  );
  const [sessionId, setSessionId] = useState<string | null>(completed[0]?.id ?? null);
  const session = completed.find((candidate) => candidate.id === sessionId) ?? completed[0];
  const analysis = useMemo(() => (session ? analyzeSession(session) : null), [session]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [includeNotes, setIncludeNotes] = useState(false);
  const [includeContext, setIncludeContext] = useState(true);
  const [outcome, setOutcome] = useState<AIOutcome<ConfessionDraft> | null>(null);
  const [edited, setEdited] = useState<Record<DraftSectionKey, string> | null>(null);
  const [approved, setApproved] = useState(false);
  const [busy, setBusy] = useState(false);

  function chooseSession(id: string) {
    setSessionId(id);
    setSelected(new Set());
    setOutcome(null);
    setEdited(null);
    setApproved(false);
  }

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    setOutcome(null);
    setEdited(null);
    setApproved(false);
  }

  async function generate() {
    if (!analysis || selected.size === 0 || busy) return;
    setBusy(true);
    const result = await runAI<ConfessionDraft>({
      feature: 'report',
      settings: ai,
      language: ai.language,
      local: () =>
        buildConfessionDraft(analysis, {
          selectedIds: [...selected],
          includeNotes,
          includeContext,
          language: ai.language,
        }),
    });
    setOutcome(result);
    if (result.ok && result.data) {
      setEdited(
        Object.fromEntries(result.data.sections.map((section) => [section.key, section.body])) as Record<DraftSectionKey, string>,
      );
    }
    setBusy(false);
  }

  function buildReport(): { report: ConfessionReport; sections: ReportSections } | null {
    if (!analysis || !outcome?.data || !edited) return null;
    const base = outcome.data.reportSections;
    const sections: ReportSections = {
      ...base,
      overview: edited.overview,
      matters: edited.topics,
      context: edited.context,
      patterns: edited.patterns,
      reflections: edited.reflections,
      priestQuestions: edited.priestQuestions,
      reconciliation: edited.commitments,
    };
    const now = new Date().toISOString();
    return {
      sections,
      report: {
        id: newId('report'),
        sessionId: analysis.sessionId,
        createdAt: now,
        updatedAt: now,
        title: `የንስሐ ዝግጅት ረቂቅ — ${analysis.title}`,
        sections,
        selectedItemIds: [...selected],
        includeNotes,
        includeContext,
        status: 'ready',
        ethiopianDate: formatEthiopian(todayEthiopian(new Date())),
      },
    };
  }

  async function saveDraft() {
    const built = buildReport();
    if (!built) return;
    if (!approved) {
      showToast('መጀመሪያ ረቂቁን አንብበህ አጽድቅ');
      return;
    }
    await putRecord('reports', built.report);
    useApp.getState().bumpData();
    showToast('ረቂቁ በ«መዝገቦቼ» ተቀምጧል');
  }

  async function exportPdf() {
    const built = buildReport();
    if (!built) return;
    if (!approved) {
      showToast('መጀመሪያ ረቂቁን አንብበህ አጽድቅ');
      return;
    }
    setBusy(true);
    try {
      const { downloadPdf } = await import('../../lib/pdf');
      await downloadPdf(
        {
          title: built.report.title,
          subtitle: 'የንስሐ ዝግጅት — በአንተ የተመረጠና የተረጋገጠ ሰነድ',
          meta: [`ቀን፦ ${built.report.ethiopianDate}`, 'የግል ሰነድ። በራስህ ፈቃድ ብቻ አካፍል።'],
          sections: (Object.keys(REPORT_SECTION_TITLES) as Array<keyof ReportSections>).map((key) => ({
            heading: REPORT_SECTION_TITLES[key],
            paragraphs: built.sections[key].split('\n').filter((line) => line.trim().length > 0),
          })),
          footerNote: 'በካህንህ ፊት የምታካፍለው ነገር በራስህ ፍቃድ ብቻ ነው። ይህ ሰነድ የንስሐ ሥርዓትን አይተካም።',
          confidential: true,
        },
        `nuzaze-ai-confession-${built.report.id}`,
      );
      showToast('PDF ተዘጋጅቷል');
    } catch {
      showToast('PDF መፍጠር አልተቻለም');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <div className="page-head">
        <h1>የኑዛዜ ረቂቅ ዝግጅት</h1>
        <p>የመረጥካቸውን ምላሾች ብቻ ወደ ተደራጀ፣ በአንተ የሚታረም ሰነድ ይለውጣል።</p>
        <p className="en-sub">Confession preparation · editable draft · nothing sent automatically</p>
      </div>

      <div className="row wrap" style={{ gap: 6 }}>
        <AIStatusChip status="offline-local" />
        <span className="tag gold">የተመረጡ {selected.size}</span>
      </div>

      <ConsentGate feature="report" />

      <Notice tone="info" icon="shield">
        ረቂቁን ከማስቀመጥህ ወይም ከማውጣትህ በፊት ማንበብና ማርትዕ ይኖርብሃል። ወደ ካህን በራስ-ሰር አይላክም፤ «ወደ ካህን ላክ» የሚል ቁልፍም የለም።
      </Notice>

      {completed.length === 0 ? (
        <div className="card flat">
          <div className="card-title"><Icon name="records" size={16} className="icon" /> የተጠናቀቀ ምርመራ የለም</div>
          <p className="tiny">መጀመሪያ የሕሊና ምርመራ ጨርስ።</p>
        </div>
      ) : (
        <>
          <div className="card flat">
            <span className="card-sub">የምርመራ መዝገብ</span>
            <div className="chips" style={{ marginTop: 6 }}>
              {completed.map((candidate) => (
                <button
                  key={candidate.id}
                  className={`chip${session?.id === candidate.id ? ' active' : ''}`}
                  onClick={() => chooseSession(candidate.id)}
                >
                  {candidate.title} · {new Date(candidate.updatedAt).toLocaleDateString()}
                </button>
              ))}
            </div>
          </div>

          {analysis ? (
            <div className="card">
              <div className="row-between">
                <span className="card-title"><Icon name="list" size={16} className="icon" /> የምመርጣቸው ምላሾች</span>
                <button
                  className="btn small quiet"
                  onClick={() =>
                    setSelected(
                      selected.size === analysis.items.length ? new Set() : new Set(analysis.items.map((item) => item.id)),
                    )
                  }
                >
                  {selected.size === analysis.items.length ? 'ሁሉንም አስወግድ' : 'ሁሉንም ምረጥ'}
                </button>
              </div>
              <div className="stack" style={{ gap: 4, marginTop: 8 }}>
                {analysis.items.map((item) => (
                  <label key={item.id} className="ai-select-row">
                    <input type="checkbox" checked={selected.has(item.id)} onChange={() => toggle(item.id)} />
                    <span className="grow">
                      <span className="ai-select-text">{item.questionText}</span>
                      <span className="tiny">{item.areaLabel} · {item.answerLabel}</span>
                    </span>
                  </label>
                ))}
              </div>
              <div className="row wrap" style={{ gap: 8, marginTop: 10 }}>
                <label className="row tiny" style={{ gap: 6 }}>
                  <input type="checkbox" checked={includeContext} onChange={(event) => setIncludeContext(event.target.checked)} />
                  ሁኔታና ዓላማ አካትት
                </label>
                <label className="row tiny" style={{ gap: 6 }}>
                  <input type="checkbox" checked={includeNotes} onChange={(event) => setIncludeNotes(event.target.checked)} />
                  የግል ማብራሪያ አካትት
                </label>
              </div>
              <button
                className="btn primary"
                style={{ marginTop: 12 }}
                disabled={selected.size === 0 || busy || !ai.consents.report}
                onClick={() => void generate()}
              >
                <Icon name="note" size={16} /> {busy ? 'በማዘጋጀት ላይ…' : 'ረቂቅ አዘጋጅ'}
              </button>
            </div>
          ) : null}
        </>
      )}

      {outcome?.data && edited ? (
        <div className="card accent">
          <div className="row-between">
            <div className="card-title"><Icon name="edit" size={17} className="icon" /> የሚታረም ረቂቅ</div>
            <AIStatusChip status={outcome.status} />
          </div>
          <div className="gold-rule" />
          <p style={{ fontSize: '0.85rem' }}>{outcome.data.summary}</p>
          {outcome.data.sections.map((section) => (
            <div key={section.key} className="stack" style={{ gap: 4 }}>
              <strong className="tiny">{section.title}</strong>
              <textarea
                className="textarea"
                rows={Math.min(8, Math.max(3, edited[section.key].split('\n').length))}
                value={edited[section.key]}
                onChange={(event) => setEdited({ ...edited, [section.key]: event.target.value })}
                aria-label={section.title}
              />
            </div>
          ))}
          {outcome.notice ? <p className="tiny">{outcome.notice}</p> : null}
          <CitationList citations={outcome.citations} />
          <label className="row" style={{ gap: 8, marginTop: 6, alignItems: 'flex-start' }}>
            <input type="checkbox" checked={approved} onChange={(event) => setApproved(event.target.checked)} />
            <span className="tiny">
              ረቂቁን አንብቤዋለሁ፤ የሚገልጸው የእኔን ምላሾች ብቻ መሆኑን አረጋግጬያለሁ። ማስቀመጥ ወይም PDF ማውጣት እፈልጋለሁ።
            </span>
          </label>
          <div className="row wrap" style={{ gap: 8, marginTop: 8 }}>
            <button className="btn small primary" onClick={() => void saveDraft()} disabled={!approved}>
              <Icon name="check" size={14} /> አጽድቀህ አስቀምጥ
            </button>
            <button className="btn small gold" onClick={() => void exportPdf()} disabled={!approved || busy}>
              <Icon name="download" size={14} /> PDF አውጣ
            </button>
            <button className="btn small ghost" onClick={() => { setOutcome(null); setEdited(null); setApproved(false); }}>
              ረቂቁን አጥፋ
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
