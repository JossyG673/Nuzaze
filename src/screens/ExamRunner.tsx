import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Modal, Notice, Progress } from '../components/ui';
import { ANSWER_OPTIONS, type AnswerKey, type FollowUp } from '../data/types';
import { CATEGORY_BY_ID } from '../data/categories';
import {
  answerLabel,
  completeSession,
  currentQuestion,
  followUpsForAnswer,
  goTo,
  recordAnswer,
  sessionQuestions,
  skipQuestion,
  type ExamSession,
  type FollowUpAnswer,
} from '../engine/session';
import { FORGOTTEN_MATTER_PROMPTS } from '../engine/analysis';
import { groupMeta } from '../engine/session';
import { getRecord, putRecord } from '../lib/vault';
import { useApp } from '../state/appStore';
import { ExamAIPanel } from '../components/ExamAIPanel';


export function ExamRunnerScreen() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const showToast = useApp((state) => state.showToast);
  const bumpData = useApp((state) => state.bumpData);
  const [session, setSession] = useState<ExamSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<AnswerKey | null>(null);
  const [followUps, setFollowUps] = useState<Record<string, FollowUpAnswer>>({});
  const [note, setNote] = useState('');
  const [noteOpen, setNoteOpen] = useState(false);
  const [navigatorOpen, setNavigatorOpen] = useState(false);
  const [phase, setPhase] = useState<'question' | 'forgotten'>('question');
  const [forgottenInput, setForgottenInput] = useState('');
  const [savedAt, setSavedAt] = useState<string | null>(null);

  const persist = useCallback(
    async (next: ExamSession) => {
      await putRecord('sessions', next);
      setSavedAt(new Date().toISOString());
      bumpData();
    },
    [bumpData],
  );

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

  const question = session ? currentQuestion(session) : undefined;
  const total = session?.questionIds.length ?? 0;
  const answered = session ? Object.keys(session.answers ?? {}).length : 0;
  const progress = total ? Math.round((answered / total) * 100) : 0;
  const followUpsNeeded: FollowUp[] = useMemo(
    () => (question && selected ? followUpsForAnswer(question, selected) : []),
    [question, selected],
  );
  const meta = question ? groupMeta(question.group) : undefined;
  const category = question ? CATEGORY_BY_ID.get(question.category) : undefined;
  const questionList = session ? sessionQuestions(session) : [];

  // Reset inputs when the question changes
  useEffect(() => {
    if (!session || !question) return;
    const stored = session.answers[question.id];
    setSelected(stored && !stored.skipped ? stored.answer : null);
    setFollowUps(stored?.followUps ?? {});
    setNote(stored?.note ?? '');
    setNoteOpen(Boolean(stored?.note));
  }, [question?.id, session?.id]);

  async function applyAnswer(answer: AnswerKey) {
    if (!session || !question) return;
    setSelected(answer);
    const triggered = followUpsForAnswer(question, answer);
    if (triggered.length === 0) {
      const next = recordAnswer({ session: structuredClone(session), question, answer, note, followUps });
      setSession(next);
      await persist(next);
      resetForNext();
    }
  }

  async function submitAndContinue() {
    if (!session || !question || !selected) return;
    const next = recordAnswer({
      session: structuredClone(session),
      question,
      answer: selected,
      note,
      followUps,
    });
    setSession(next);
    await persist(next);
    resetForNext();
  }

  function resetForNext() {
    setSelected(null);
    setFollowUps({});
    setNote('');
    setNoteOpen(false);
  }

  async function handleSkip() {
    if (!session) return;
    const next = skipQuestion(structuredClone(session));
    setSession(next);
    await persist(next);
    resetForNext();
  }

  async function handleBack() {
    if (!session) return;
    const next = goTo(structuredClone(session), session.currentIndex - 1);
    setSession(next);
    await persist(next);
  }

  async function finishExamination() {
    if (!session) return;
    const next = completeSession(structuredClone(session));
    setSession(next);
    await persist(next);
    bumpData();
    navigate(`/exam/result/${next.id}`);
  }

  async function saveForgotten() {
    if (!session) return;
    const next = structuredClone(session);
    if (forgottenInput.trim()) {
      next.forgottenMatters = [...(next.forgottenMatters ?? []), forgottenInput.trim()];
      setForgottenInput('');
      setSession(next);
      await persist(next);
      showToast('ተጨምሯል');
    }
  }

  if (loading) {
    return <div className="page"><p className="muted">በመጫን ላይ…</p></div>;
  }

  if (!session) {
    return (
      <div className="page">
        <Notice tone="warn" icon="warning">ምርመራው አልተገኘም።</Notice>
        <button className="btn primary" onClick={() => navigate('/exam')}>ወደ ምርመራ ገጽ</button>
      </div>
    );
  }

  if (phase === 'forgotten') {
    return (
      <div className="page">
        <div className="page-head">
          <h1>የተረሱ ጉዳዮች</h1>
          <p>ከመጨረስህ በፊት ይህ የአንጸባራቂ ዝርዝር ይረዳሃል። ሁሉንም መመለስ ግዴታ አይደለም።</p>
        </div>

        <div className="card">
          <div className="card-title"><Icon name="search" size={18} className="icon" /> የአንጸባራቂ ጥያቄዎች</div>
          <div className="gold-rule" />
          <div className="stack">
            {FORGOTTEN_MATTER_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                className="widget-row"
                style={{ textAlign: 'left' }}
                onClick={() => setForgottenInput((prev) => (prev ? `${prev}\n${prompt}` : prompt))}
              >
                <Icon name="plus" size={16} />
                <span className="grow" style={{ fontSize: '0.85rem' }}>{prompt}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-title"><Icon name="edit" size={18} className="icon" /> የራስህን ጉዳይ ጨምር</div>
          <div className="gold-rule" />
          <textarea
            className="textarea"
            value={forgottenInput}
            onChange={(event) => setForgottenInput(event.target.value)}
            placeholder="ለምሳሌ፦ ለወንድሜ ይቅርታ መጠየቅ አለብኝ…"
          />
          <button className="btn ghost small" style={{ marginTop: 8 }} onClick={() => void saveForgotten()} disabled={!forgottenInput.trim()}>
            <Icon name="plus" size={15} /> ወደ ዝርዝር ጨምር
          </button>

          {session.forgottenMatters.length > 0 ? (
            <div className="stack" style={{ marginTop: 12 }}>
              {session.forgottenMatters.map((matter, index) => (
                <div key={`${matter}-${index}`} className="widget-row" style={{ textAlign: 'left' }}>
                  <Icon name="note" size={16} />
                  <span className="grow" style={{ fontSize: '0.84rem' }}>{matter}</span>
                  <button
                    className="btn quiet"
                    aria-label="አጥፋ"
                    onClick={() => {
                      const next = structuredClone(session);
                      next.forgottenMatters.splice(index, 1);
                      setSession(next);
                      void persist(next);
                    }}
                  >
                    <Icon name="trash" size={16} />
                  </button>
                </div>
              ))}
            </div>
          ) : null}
        </div>

        <Notice tone="info" icon="info">
          በኋላም መመለስ ትችላለህ። አሁን መጨረስ ከፈለግህ ትንተናው ይዘጋጃል።
        </Notice>

        <div className="row" style={{ gap: 10 }}>
          <button className="btn ghost grow" onClick={() => setPhase('question')}>ተመለስ</button>
          <button className="btn primary grow" onClick={() => void finishExamination()}>
            ምርመራውን ጨርስ
          </button>
        </div>
      </div>
    );
  }

  if (!question) {
    return (
      <div className="page">
        <div className="card">
          <h2>ሁሉም ጥያቄዎች ተመልሰዋል</h2>
          <p className="muted" style={{ marginTop: 6 }}>ወደ የተረሱ ጉዳዮች አንጸባራቂ እንሂድ።</p>
        </div>
        <button className="btn primary block" onClick={() => setPhase('forgotten')}>ቀጥል</button>
      </div>
    );
  }

  const stored = session.answers[question.id];
  const isLast = session.currentIndex >= session.questionIds.length - 1;

  return (
    <div className="page">
      <div className="row-between">
        <button className="btn quiet" onClick={() => navigate('/exam')}>
          <Icon name="arrowLeft" size={18} /> ውጣ
        </button>
        <div className="row" style={{ gap: 8 }}>
          <button className="btn quiet" onClick={() => setNavigatorOpen(true)}>
            <Icon name="list" size={16} /> {session.currentIndex + 1}/{total}
          </button>
        </div>
      </div>

      <div>
        <Progress value={progress} />
        <div className="row-between" style={{ marginTop: 6 }}>
          <span className="tiny">የተመለሱ፦ {answered} / {total}</span>
          <span className="tiny">{savedAt ? 'ተቀምጧል' : 'በራስ-ሰር ይቀመጣል'} · {progress}%</span>
        </div>
      </div>

      {meta && 'title' in meta ? (
        <div className="card flat" style={{ background: 'var(--surface-2)' }}>
          <div className="row-between">
            <strong style={{ fontSize: '0.88rem' }}>
              {'number' in meta ? `${meta.number}. ` : ''}
              {(meta as { title?: string; label?: string }).title ?? (meta as { label?: string }).label}
            </strong>
            {'reference' in meta && (meta as { reference?: string }).reference ? (
              <span className="tag gold">{(meta as { reference?: string }).reference}</span>
            ) : null}
          </div>
          {'explanation' in meta ? (
            <p className="tiny" style={{ marginTop: 6 }}>{(meta as { explanation?: string }).explanation}</p>
          ) : null}
        </div>
      ) : category ? (
        <div className="row wrap" style={{ gap: 6 }}>
          <span className="tag brand">{category.name}</span>
          {question.sensitive ? <span className="tag info">ስሜታዊ ሊሆን ይችላል</span> : null}
        </div>
      ) : null}

      <div className="card">
        <h2 style={{ fontSize: '1.06rem', lineHeight: 1.7 }}>{question.text}</h2>
        {question.detail ? <p className="muted" style={{ marginTop: 6, fontSize: '0.84rem' }}>{question.detail}</p> : null}
        {question.sensitive ? (
          <p className="tiny" style={{ marginTop: 8 }}>
            ይህ ጉዳይ ስሜታዊ ሊሆን ይችላል። ማስታወስ ወይም መግለጽ ግዴታ አይደለም።
          </p>
        ) : null}

        <div className="gold-rule" />

        <div className="answer-grid">
          {ANSWER_OPTIONS.map((option) => (
            <button
              key={option.key}
              className={`answer-btn${selected === option.key ? ' selected' : ''}`}
              onClick={() => void applyAnswer(option.key)}
            >
              {option.label}
            </button>
          ))}
        </div>

        {stored && !stored.skipped && selected ? (
          <p className="tiny" style={{ marginTop: 8 }}>
            የቀድሞ ምላሽህ፦ {answerLabel(stored.answer)} — ማስተካከል ትችላለህ።
          </p>
        ) : null}

        <button className="btn quiet" style={{ marginTop: 8, paddingLeft: 0 }} onClick={() => setNoteOpen((prev) => !prev)}>
          <Icon name={noteOpen ? 'eyeOff' : 'edit'} size={15} /> {noteOpen ? 'ማብራሪያ ደብቅ' : 'የግል ማብራሪያ ጨምር'}
        </button>
        {noteOpen ? (
          <textarea
            className="textarea"
            style={{ marginTop: 6 }}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="ሁኔታውን በራስህ ቃላት ጻፍ (አማራጭ)።"
          />
        ) : null}
      </div>

      {followUpsNeeded.length > 0 ? (
        <div className="card accent">
          <div className="card-title"><Icon name="sparkle" size={18} className="icon" /> ተከታይ ጥያቄ</div>
          <p className="tiny" style={{ marginTop: 2 }}>ሁኔታንና ዓላማን ለመረዳት ይረዳል። መመለስ ግዴታ አይደለም።</p>
          <div className="gold-rule" />
          <div className="stack">
            {followUpsNeeded.map((followUp) => (
              <div key={followUp.id} className="stack" style={{ gap: 6 }}>
                <strong style={{ fontSize: '0.88rem' }}>{followUp.text}</strong>
                {followUp.hint ? <span className="tiny">{followUp.hint}</span> : null}
                {followUp.freeText ? (
                  <textarea
                    className="textarea"
                    value={followUps[followUp.id]?.text ?? ''}
                    onChange={(event) =>
                      setFollowUps((prev) => ({
                        ...prev,
                        [followUp.id]: { ...prev[followUp.id], text: event.target.value, answeredAt: new Date().toISOString() },
                      }))
                    }
                    placeholder="በራስህ ቃላት…"
                  />
                ) : (
                  <div className="chips">
                    {(followUp.options ?? []).map((option) => {
                      const active = followUps[followUp.id]?.choice === option;
                      return (
                        <button
                          key={option}
                          className={`chip${active ? ' active' : ''}`}
                          onClick={() =>
                            setFollowUps((prev) => ({
                              ...prev,
                              [followUp.id]: { choice: active ? undefined : option, answeredAt: new Date().toISOString() },
                            }))
                          }
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
          <button className="btn primary block" style={{ marginTop: 12 }} onClick={() => void submitAndContinue()}>
            {isLast ? 'ቀጥል' : 'ቀጥል'} <Icon name="chevronRight" size={16} />
          </button>
        </div>
      ) : null}

      <ExamAIPanel
        question={question}
        answer={selected}
        followUps={followUps}
        onAppendNote={(text) => {
          setNote((current) => (current ? `${current}\n${text}` : text));
          setNoteOpen(true);
        }}
      />

      <div className="row" style={{ gap: 8 }}>
        <button className="btn ghost grow" onClick={() => void handleBack()} disabled={session.currentIndex === 0}>
          <Icon name="chevronLeft" size={16} /> ቀዳሚ
        </button>
        <button className="btn ghost grow" onClick={() => void handleSkip()}>እለፍ</button>
        {isLast ? (
          <button className="btn gold grow" onClick={() => setPhase('forgotten')}>
            ጨርስ <Icon name="check" size={16} />
          </button>
        ) : (
          <button className="btn primary grow" onClick={() => void submitAndContinue()} disabled={!selected}>
            ቀጥል <Icon name="chevronRight" size={16} />
          </button>
        )}
      </div>

      <p className="tiny center">ሁሉም መልሶች በመሣሪያህ ላይ ተመስጥረው ይቀመጣሉ።</p>

      <Modal open={navigatorOpen} title="የጥያቄዎች ዝርዝር" subtitle="ወደ ማንኛውም ጥያቄ በቀጥታ መሄድ ትችላለህ።" onClose={() => setNavigatorOpen(false)}>
        <div className="stack" style={{ gap: 4, maxHeight: '56vh', overflowY: 'auto' }}>
          {questionList.map((item, index) => {
            const answer = session.answers[item.id];
            const status = answer?.skipped ? 'skipped' : answer ? 'answered' : 'todo';
            return (
              <button
                key={item.id}
                className="widget-row"
                style={{
                  borderColor: index === session.currentIndex ? 'var(--gold)' : 'var(--line)',
                  textAlign: 'left',
                }}
                onClick={() => {
                  const next = goTo(structuredClone(session), index);
                  setSession(next);
                  void persist(next);
                  setNavigatorOpen(false);
                  resetForNext();
                }}
              >
                <span className="tag">{index + 1}</span>
                <span className="grow" style={{ fontSize: '0.82rem' }}>{item.text}</span>
                <Icon
                  name={status === 'answered' ? 'checkCircle' : status === 'skipped' ? 'chevronRight' : 'info'}
                  size={16}
                />
              </button>
            );
          })}
        </div>
      </Modal>
    </div>
  );
}
