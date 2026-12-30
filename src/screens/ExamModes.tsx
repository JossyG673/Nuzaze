import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon, type IconName } from '../components/Icon';
import { Modal, Notice } from '../components/ui';
import { CATEGORIES } from '../data/categories';
import { EXAM_MODES, LIFE_PERIODS, MODE_QUESTIONS, COMMANDMENTS, BEATITUDES } from '../data/modeQuestions';
import { GENERAL_QUESTIONS } from '../data/questions';
import type { CategoryId, ExamMode } from '../data/types';
import { createSession, type ExamSession } from '../engine/session';
import { useRecords } from '../hooks/useRecords';
import { useApp } from '../state/appStore';
import { putRecord } from '../lib/vault';
import { relativeAmharic } from '../lib/datetime';

const MODE_ICONS: Record<ExamMode, IconName> = {
  general: 'list',
  adaptive: 'sparkle',
  commandments: 'cross',
  beatitudes: 'heart',
  omission: 'leaf',
  timeline: 'clock',
};

export function ExamModesScreen() {
  const navigate = useNavigate();
  const bumpData = useApp((state) => state.bumpData);
  const showToast = useApp((state) => state.showToast);
  const sessions = useRecords<ExamSession & { id: string }>('sessions');
  const [categoryModal, setCategoryModal] = useState<ExamMode | null>(null);
  const [selectedCategories, setSelectedCategories] = useState<CategoryId[]>(CATEGORIES.map((c) => c.id));
  const [periodModal, setPeriodModal] = useState(false);
  const [selectedPeriods, setSelectedPeriods] = useState<string[]>(LIFE_PERIODS.map((p) => p.id));
  const [busy, setBusy] = useState(false);

  const totals = useMemo(
    () => ({
      general: GENERAL_QUESTIONS.length,
      commandments: MODE_QUESTIONS.commandments.length,
      beatitudes: MODE_QUESTIONS.beatitudes.length,
      omission: MODE_QUESTIONS.omission.length,
      timeline: MODE_QUESTIONS.timeline.length,
    }),
    [],
  );

  const activeSessions = sessions.items.filter((session) => session.status === 'active');

  async function start(mode: ExamMode, options: { categories?: CategoryId[]; lifePeriods?: string[] } = {}) {
    setBusy(true);
    try {
      const session = createSession({ mode, ...options });
      await putRecord('sessions', session);
      bumpData();
      navigate(`/exam/session/${session.id}`);
    } catch {
      showToast('ምርመራ መጀመር አልተቻለም');
    } finally {
      setBusy(false);
    }
  }

  function handleMode(mode: ExamMode) {
    if (mode === 'general' || mode === 'adaptive') {
      setSelectedCategories(CATEGORIES.map((c) => c.id));
      setCategoryModal(mode);
      return;
    }
    if (mode === 'timeline') {
      setSelectedPeriods(LIFE_PERIODS.map((p) => p.id));
      setPeriodModal(true);
      return;
    }
    void start(mode);
  }

  return (
    <div className="page">
      <div className="page-head">
        <h1>ሕሊናዬን መመርመር</h1>
        <p>
          ምርመራ ራስን ለመውቀስ ሳይሆን ራስን በእውነት ማየት ነው። «አዎ» የሚል መልስ በራሱ ኃጢአት ተብሎ አይተረጎምም።
        </p>
        <p className="en-sub">Examination · six modes, no scores, no verdicts</p>
      </div>

      <Notice tone="info" icon="lock">
        ሁሉም መልሶች በመሣሪያህ ላይ ተመስጥረው ይቀመጣሉ። ማንም አያያቸውም፤ ወደ ሰርቨር አይላኩም።
      </Notice>

      {activeSessions.length > 0 ? (
        <div className="card accent">
          <div className="card-title"><Icon name="refresh" size={18} className="icon" /> ያልተጠናቀቀ ምርመራ</div>
          <div className="gold-rule" />
          <div className="list">
            {activeSessions.slice(0, 3).map((session) => {
              const answered = Object.keys(session.answers ?? {}).length;
              return (
                <button key={session.id} className="list-item" onClick={() => navigate(`/exam/session/${session.id}`)}>
                  <Icon name="play" size={18} className="icon" />
                  <span className="grow">
                    <span style={{ display: 'block', fontWeight: 600, fontSize: '0.88rem' }}>{session.title}</span>
                    <span className="tiny">
                      {answered} / {session.questionIds?.length ?? 0} ጥያቄ · {relativeAmharic(session.updatedAt)}
                    </span>
                  </span>
                  <span className="tag gold">ቀጥል</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <div className="stack">
        {EXAM_MODES.map((mode) => (
          <button
            key={mode.id}
            className="card"
            style={{ textAlign: 'left' }}
            onClick={() => handleMode(mode.id)}
            disabled={busy}
          >
            <div className="row" style={{ alignItems: 'flex-start', gap: 12 }}>
              <span
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 13,
                  display: 'grid',
                  placeItems: 'center',
                  background: 'var(--gold-soft)',
                  color: 'var(--gold)',
                  flex: 'none',
                }}
              >
                <Icon name={MODE_ICONS[mode.id]} size={21} />
              </span>
              <span className="grow">
                <span className="row-between">
                  <span style={{ fontWeight: 700, fontSize: '0.98rem' }}>{mode.name}</span>
                  <Icon name="chevronRight" size={17} className="chev" />
                </span>
                <span className="muted" style={{ display: 'block', fontSize: '0.83rem', marginTop: 3 }}>{mode.description}</span>
                <span className="row wrap" style={{ gap: 6, marginTop: 8 }}>
                  <span className="tag">{mode.estimated}</span>
                  <span className="tag forest">
                    {mode.id === 'general'
                      ? `${totals.general} ጥያቄ`
                      : mode.id === 'commandments'
                        ? `${totals.commandments} ጥያቄ · ${COMMANDMENTS.length} ትእዛዛት`
                        : mode.id === 'beatitudes'
                          ? `${totals.beatitudes} ጥያቄ · ${BEATITUDES.length} ርዕሶች`
                          : mode.id === 'omission'
                            ? `${totals.omission} ጥያቄ`
                            : mode.id === 'timeline'
                              ? `${totals.timeline} ጥያቄ · ${LIFE_PERIODS.length} ወቅቶች`
                              : 'ተስማሚ ተከታይ ጥያቄዎች'}
                  </span>
                  <span className="tag">ኦፍላይን</span>
                </span>
              </span>
            </div>
          </button>
        ))}
      </div>

      <div className="card flat" style={{ background: 'transparent' }}>
        <p className="tiny">
          የጥያቄዎቹ ይዘት በኑዛዜ የተዘጋጀ ሲሆን የኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ቤተክርስቲያን የካህን ማረጋገጫ ይጠብቃል። አስቸጋሪ ወይም ስሜታዊ ጉዳዮች ላይ «መልስ መስጠት አልፈልግም» በማለት መተው ይቻላል።
        </p>
      </div>

      <Modal
        open={categoryModal !== null}
        title={categoryModal === 'adaptive' ? 'ተስማሚ ምርመራ — ክፍሎች' : 'አጠቃላይ ምርመራ — ክፍሎች'}
        subtitle="ማንኛውንም ክፍል መርጠህ መጀመር ትችላለህ።"
        onClose={() => setCategoryModal(null)}
        actions={
          <>
            <button className="btn ghost grow" onClick={() => setCategoryModal(null)}>ተወፍር</button>
            <button
              className="btn primary grow"
              onClick={() => {
                const mode = categoryModal;
                setCategoryModal(null);
                if (mode) void start(mode, { categories: selectedCategories });
              }}
              disabled={selectedCategories.length === 0}
            >
              ጀምር ({selectedCategories.length} ክፍሎች)
            </button>
          </>
        }
      >
        <div className="row" style={{ marginBottom: 10, gap: 8 }}>
          <button className="btn small ghost" onClick={() => setSelectedCategories(CATEGORIES.map((c) => c.id))}>ሁሉንም ምረጥ</button>
          <button className="btn small ghost" onClick={() => setSelectedCategories([])}>ሁሉንም አጥፋ</button>
        </div>
        <div className="stack" style={{ gap: 6 }}>
          {CATEGORIES.map((category) => {
            const active = selectedCategories.includes(category.id);
            return (
              <button
                key={category.id}
                className="widget-row"
                style={{ borderColor: active ? 'var(--gold)' : 'var(--line)', textAlign: 'left' }}
                onClick={() =>
                  setSelectedCategories((prev) =>
                    prev.includes(category.id) ? prev.filter((id) => id !== category.id) : [...prev, category.id],
                  )
                }
              >
                <span className="tag">{category.order}</span>
                <span className="grow">
                  <span style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem' }}>{category.name}</span>
                  <span className="tiny">{category.description}</span>
                </span>
                <Icon name={active ? 'checkCircle' : 'info'} size={18} />
              </button>
            );
          })}
        </div>
      </Modal>

      <Modal
        open={periodModal}
        title="የሕይወት ጉዞ — ወቅቶች"
        subtitle="የምትፈልገውን ወቅት ብቻ ምረጥ። ማስታወስ የማትፈልገው ወቅት መተው ትችላለህ።"
        onClose={() => setPeriodModal(false)}
        actions={
          <>
            <button className="btn ghost grow" onClick={() => setPeriodModal(false)}>ተወፍር</button>
            <button
              className="btn primary grow"
              onClick={() => {
                setPeriodModal(false);
                void start('timeline', { lifePeriods: selectedPeriods });
              }}
              disabled={selectedPeriods.length === 0}
            >
              ጀምር
            </button>
          </>
        }
      >
        <div className="stack" style={{ gap: 6 }}>
          {LIFE_PERIODS.map((period) => {
            const active = selectedPeriods.includes(period.id);
            return (
              <button
                key={period.id}
                className="widget-row"
                style={{ borderColor: active ? 'var(--gold)' : 'var(--line)', textAlign: 'left' }}
                onClick={() =>
                  setSelectedPeriods((prev) =>
                    prev.includes(period.id) ? prev.filter((id) => id !== period.id) : [...prev, period.id],
                  )
                }
              >
                <span className="grow">
                  <span style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem' }}>{period.label}</span>
                  <span className="tiny">{period.guidance}</span>
                </span>
                <Icon name={active ? 'checkCircle' : 'info'} size={18} />
              </button>
            );
          })}
        </div>
      </Modal>
    </div>
  );
}
