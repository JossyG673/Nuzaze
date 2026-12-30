import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../components/Icon';
import { Notice } from '../components/ui';
import { useRecords, newId } from '../hooks/useRecords';
import { useApp, useSettings } from '../state/appStore';
import { putRecord, deleteRecord } from '../lib/vault';
import { askAssistant, SUGGESTED_QUESTIONS, type AssistantReply } from '../engine/assistant';
import { ASSISTANT_DISCLAIMER } from '../data/knowledge';
import { CATEGORY_BY_ID } from '../data/categories';
import type { ExamSession } from '../engine/session';

interface StoredMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  kind?: AssistantReply['kind'];
  citations?: Array<{ label: string; kind: string }>;
  suggestions?: string[];
  reviewNote?: string;
  createdAt: string;
  updatedAt: string;
}

export function AssistantScreen() {
  const messages = useRecords<StoredMessage>('assistantMessages');
  const sessions = useRecords<ExamSession>('sessions');
  const settings = useSettings();
  const showToast = useApp((state) => state.showToast);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const history = useMemo(
    () => [...messages.items].sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0)),
    [messages.items],
  );

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [history.length]);

  const contextSuggestions = useMemo(() => {
    if (!settings.assistantRecordConsent) return [] as string[];
    const latest = [...sessions.items]
      .filter((session) => session.status === 'completed')
      .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))[0];
    if (!latest) return [];
    const categories = new Set<string>();
    for (const answer of Object.values(latest.answers)) {
      if (answer.skipped) continue;
      const match = /^(c\d{2})/.exec(answer.questionId);
      if (!match) continue;
      const category = CATEGORY_BY_ID.get(match[1] as Parameters<typeof CATEGORY_BY_ID.get>[0]);
      if (category) categories.add(category.name);
    }
    return [...categories].slice(0, 3).map((name) => `${name} ጉዳይ እንዴት ላስተካክል?`);
  }, [settings.assistantRecordConsent, sessions.items]);

  async function send(question: string) {
    const text = question.trim();
    if (!text || busy) return;
    setBusy(true);
    setInput('');
    const now = new Date().toISOString();
    const userMessage: StoredMessage = {
      id: newId('msg'),
      role: 'user',
      text,
      createdAt: now,
      updatedAt: now,
    };
    await putRecord('assistantMessages', userMessage);
    const reply = askAssistant(text);
    const assistantMessage: StoredMessage = {
      id: newId('msg'),
      role: 'assistant',
      text: reply.answer,
      kind: reply.kind,
      citations: reply.citations,
      suggestions: reply.suggestions,
      reviewNote: reply.reviewNote,
      createdAt: new Date(Date.now() + 1).toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await putRecord('assistantMessages', assistantMessage);
    useApp.getState().bumpData();
    setBusy(false);
  }

  return (
    <div className="page">
      <div className="page-head">
        <h1>የመንፈሳዊ አጋዥ</h1>
        <p>ከተመረጠ የትምህርት መዝገብ የሚመልስ፣ በመሣሪያህ ላይ የሚሠራ አጋዥ።</p>
        <p className="en-sub">On-device guide · cites sources, never gives absolution</p>
      </div>

      <Notice tone="warn" icon="info">
        {ASSISTANT_DISCLAIMER}
      </Notice>

      {!settings.assistantRecordConsent ? (
        <Notice tone="info" icon="lock">
          አጋዥው የግል መዝገቦችህን አያነብም። «ቅንብር» ውስጥ «የመዝገብ አጋዥ» ካበራህ ብቻ የምርመራ ምድቦችን ብቻ (መልሶችን ሳይሆን) ለጥቆማ ይጠቀማል። ሁሉም በመሣሪያው ላይ ይቆያል።
        </Notice>
      ) : null}

      {history.length === 0 ? (
        <div className="card">
          <div className="card-title"><Icon name="sparkle" size={18} className="icon" /> ከየት እንጀምር?</div>
          <div className="gold-rule" />
          <div className="chips">
            {[...contextSuggestions, ...SUGGESTED_QUESTIONS].slice(0, 8).map((question) => (
              <button key={question} className="chip" onClick={() => void send(question)}>{question}</button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="chat">
        {history.map((message) => (
          <div key={message.id} className={`chat-bubble ${message.role === 'user' ? 'user' : 'bot'}`}>
            <p style={{ whiteSpace: 'pre-wrap' }}>{message.text}</p>
            {message.citations && message.citations.length > 0 ? (
              <div className="row wrap" style={{ gap: 4, marginTop: 8 }}>
                {message.citations.map((citation, index) => (
                  <span key={`${citation.label}-${index}`} className="tag info">{citation.label}</span>
                ))}
              </div>
            ) : null}
            {message.reviewNote ? <p className="tiny" style={{ marginTop: 6 }}>{message.reviewNote}</p> : null}
            {message.kind === 'safety' ? (
              <p className="tiny" style={{ marginTop: 6 }}>ይህ መልስ የአደጋ ጊዜ አገልግሎት አይደለም።</p>
            ) : null}
            {message.role === 'assistant' && message.suggestions && message.suggestions.length > 0 ? (
              <div className="chips" style={{ marginTop: 8 }}>
                {message.suggestions.map((suggestion) => (
                  <button key={suggestion} className="chip" onClick={() => void send(suggestion)}>{suggestion}</button>
                ))}
              </div>
            ) : null}
            <button
              className="btn quiet"
              style={{ position: 'absolute', top: 4, right: 4, padding: 4 }}
              aria-label="መልእክት አጥፋ"
              onClick={async () => {
                await deleteRecord('assistantMessages', message.id);
                useApp.getState().bumpData();
              }}
            >
              <Icon name="trash" size={13} />
            </button>
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <form
        className="row"        style={{ gap: 8, marginTop: 12 }}
        onSubmit={(event) => {
          event.preventDefault();
          void send(input);
        }}
      >
        <input
          className="input grow"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="ጥያቄህን ጻፍ…"
          aria-label="ጥያቄ"
        />
        <button className="btn primary" type="submit" disabled={!input.trim() || busy} aria-label="ላክ">
          <Icon name="send" size={18} />
        </button>
      </form>

      <div className="row-between" style={{ marginTop: 10 }}>
        <button
          className="btn small ghost"
          onClick={async () => {
            if (!window.confirm('ሁሉንም የውይይት መልእክቶች ማጥፋት?')) return;
            for (const message of history) await deleteRecord('assistantMessages', message.id);
            useApp.getState().bumpData();
            showToast('ተጠርጓል');
          }}
          disabled={history.length === 0}
        >
          <Icon name="trash" size={14} /> ውይይቱን አጥፋ
        </button>
        <span className="tiny">በመሣሪያ ላይ · ኢንተርኔት አያስፈልግም</span>
      </div>
    </div>
  );
}
