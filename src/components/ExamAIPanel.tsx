/**
 * Optional AI reflection inside the existing examination flow.
 *
 * It never selects an answer, never records a follow-up, never changes the
 * question bank and never blocks the exam. Prompts are only copied into the
 * note when the user presses the button themselves.
 */

import { useState } from 'react';
import { Icon } from './Icon';
import { AIStatusChip, ConsentGate, CitationList } from './ai';
import type { AnswerKey, Question } from '../data/types';
import type { FollowUpAnswer } from '../engine/session';
import { suggestExamFollowUps, type AdaptiveResult } from '../ai/engines/adaptiveExam';
import { runAI } from '../ai/routing';
import type { AIOutcome } from '../ai/types';
import { useAI } from '../ai/useAI';

export function ExamAIPanel({
  question,
  answer,
  followUps,
  onAppendNote,
}: {
  question: Question;
  answer: AnswerKey | null;
  followUps: Record<string, FollowUpAnswer>;
  onAppendNote: (text: string) => void;
}) {
  const { ai } = useAI();
  const [open, setOpen] = useState(false);
  const [outcome, setOutcome] = useState<AIOutcome<AdaptiveResult> | null>(null);
  const [busy, setBusy] = useState(false);

  if (!answer || answer === 'no') return null;

  async function request() {
    if (!answer || busy) return;
    setBusy(true);
    const result = await runAI<AdaptiveResult>({
      feature: 'exam',
      settings: ai,
      language: ai.language,
      local: () =>
        suggestExamFollowUps({
          question,
          answer,
          answeredFollowUps: followUps,
          existingFollowUps: question.followUps,
          language: ai.language,
        }),
    });
    setOutcome(result);
    setBusy(false);
  }

  return (
    <div className="card flat" style={{ background: 'var(--surface-2)' }}>
      <button className="row-between" style={{ background: 'none', border: 0, width: '100%', padding: 0 }} onClick={() => setOpen((value) => !value)}>
        <span className="card-title"><Icon name="sparkle" size={16} className="icon" /> አማራጭ የAI አንጸባራቂ</span>
        <Icon name={open ? 'chevronDown' : 'chevronRight'} size={16} />
      </button>
      <p className="tiny" style={{ marginTop: 4 }}>
        የምርመራውን ደንብ አይለውጥም። «አዎ» ማለት በራሱ ኃጢአት አይደለም።
      </p>

      {open ? (
        <div className="stack" style={{ gap: 8, marginTop: 10 }}>
          {!ai.consents.exam ? <ConsentGate feature="exam" /> : null}
          <button className="btn small ghost" onClick={() => void request()} disabled={busy || !ai.consents.exam}>
            <Icon name="sparkle" size={14} /> {busy ? 'በማዘጋጀት ላይ…' : 'የማብራሪያ ጥያቄ አግኝ'}
          </button>
          {outcome?.ok && outcome.data ? (
            <>
              <div className="row-between">
                <AIStatusChip status={outcome.status} />
                <span className="tiny">{outcome.data.note}</span>
              </div>
              <p style={{ fontSize: '0.86rem', lineHeight: 1.75 }}>{outcome.data.guidance}</p>
              {outcome.data.prompts.map((prompt) => (
                <div key={prompt.id} className="section-box">
                  <p style={{ fontSize: '0.86rem' }}>{prompt.prompt}</p>
                  <div className="row" style={{ gap: 8, marginTop: 6 }}>
                    <button
                      className="btn small ghost"
                      onClick={() => {
                        onAppendNote(`AI አንጸባራቂ፦ ${prompt.prompt}`);
                        setOpen(false);
                      }}
                    >
                      <Icon name="edit" size={13} /> ወደ ማስታወሻ ጨምር
                    </button>
                    <span className="tiny">አማራጭ · መመለስ ግዴታ አይደለም</span>
                  </div>
                </div>
              ))}
              {outcome.data.prompts.length === 0 ? (
                <p className="tiny">ተጨማሪ ጥያቄ አልተገኘም፤ ያለው መረጃ በቂ ነው።</p>
              ) : null}
              {outcome.notice ? <p className="tiny">{outcome.notice}</p> : null}
              <CitationList citations={outcome.citations} />
            </>
          ) : null}
          {outcome && !outcome.ok ? <p className="tiny">{outcome.notice}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
