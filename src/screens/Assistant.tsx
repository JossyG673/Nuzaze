import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Notice } from '../components/ui';
import { useRecords, newId } from '../hooks/useRecords';
import { useApp, useSettings } from '../state/appStore';
import { putRecord, deleteRecord } from '../lib/vault';
import { SUGGESTED_QUESTIONS } from '../engine/assistant';
import { ASSISTANT_DISCLAIMER } from '../data/knowledge';
import { CATEGORY_BY_ID } from '../data/categories';
import type { ExamSession } from '../engine/session';
import { AI_FEATURE_META, type AICitation, type AIStatus } from '../ai/types';
import { runAI, httpRemoteProvider, configuredEndpoint, isBrowserOnline, isSecureEndpoint } from '../ai/routing';
import { composeCompanion, type CompanionAnswer } from '../ai/engines/companion';
import { AIStatusChip, CitationList, ConsentGate } from '../components/ai';
import { useAI } from '../ai/useAI';

interface StoredMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  kind?: 'knowledge' | 'safety' | 'unknown' | 'feature';
  citations?: AICitation[];
  suggestions?: string[];
  reviewNote?: string;
  status?: AIStatus;
  source?: 'chat' | 'voice';
  createdAt: string;
  updatedAt: string;
}

export function AssistantScreen() {
  const messages = useRecords<StoredMessage>('assistantMessages');
  const sessions = useRecords<ExamSession>('sessions');
  const settings = useSettings();
  const { ai } = useAI();
  const showToast = useApp((state) => state.showToast);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [consentNeeded, setConsentNeeded] = useState(!ai.consents.chat);
  const endRef = useRef<HTMLDivElement>(null);
  const remoteReady =
    ai.mode !== 'offline' &&
    ai.externalProcessing &&
    isBrowserOnline() &&
    Boolean(configuredEndpoint(ai)) &&
    isSecureEndpoint(configuredEndpoint(ai));

  const history = useMemo(
    () =>
      [...messages.items]
        .filter((message) => message.source !== 'voice')
        .sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0)),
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
    setNotice(null);

    const outcome = await runAI<CompanionAnswer>({
      feature: 'chat',
      settings: ai,
      language: ai.language,
      local: () => composeCompanion(text, ai.language),
      remote: httpRemoteProvider,
      text,
      payload: { task: 'companion', question: text },
    });

    if (!outcome.ok) {
      setConsentNeeded(outcome.status === 'consent-required');
      setNotice(outcome.notice ?? 'አገልግሎቱ አልተገኘም።');
      setInput(text);
      setBusy(false);
      return;
    }

    const now = new Date().toISOString();
    const userMessage: StoredMessage = {
      id: newId('msg'),
      role: 'user',
      text,
      source: 'chat',
      createdAt: now,
      updatedAt: now,
    };
    const local = outcome.data;
    const assistantMessage: StoredMessage = {
      id: newId('msg'),
      role: 'assistant',
      text: outcome.provider === 'remote' ? outcome.text ?? '' : local?.text ?? outcome.text ?? '',
      kind: local?.kind,
      citations: outcome.citations,
      suggestions: outcome.provider === 'remote' ? ['ስለዚህ ጉዳይ ካህንን ልጠይቅ እንዴት?'] : local?.suggestions,
      reviewNote: outcome.notice ?? outcome.reviewNote ?? local?.reviewNote,
      status: outcome.status,
      source: 'chat',
      createdAt: new Date(Date.now() + 1).toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await putRecord('assistantMessages', userMessage);
    await putRecord('assistantMessages', assistantMessage);
    useApp.getState().bumpData();
    setConsentNeeded(false);
    setBusy(false);
  }

  return (
    <div className="page">
      <div className="row-between" style={{ alignItems: 'flex-start' }}>
        <div className="page-head grow">
          <h1>መንፈሳዊ ውይይት</h1>
          <p>በተመረጠ የትምህርት መዝገብ ላይ የተመሠረተ፣ በመሣሪያህ ላይ የሚሠራ አማራጭ አጋዥ።</p>
          <p className="en-sub">NUZAZE AI · grounded answers · never absolution</p>
        </div>
        <Link to="/ai" className="btn small ghost" aria-label="የAI ማዕከል">
          <Icon name="sparkle" size={15} /> AI
        </Link>
      </div>

      <div className="row wrap" style={{ gap: 6 }}>
        <AIStatusChip status={remoteReady ? 'online' : 'offline-local'} />
        <span className="tag info">{AI_FEATURE_META.chat.nameEn}</span>
      </div>

      <Notice tone="warn" icon="info">
        {ASSISTANT_DISCLAIMER}
      </Notice>

      {consentNeeded ? <ConsentGate feature="chat" /> : null}
      {notice ? <Notice tone="warn" icon="warning">{notice}</Notice> : null}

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
            {message.role === 'assistant' && message.citations ? <CitationList citations={message.citations} /> : null}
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
            <div className="row-between" style={{ marginTop: 6 }}>
              {message.status ? <AIStatusChip status={message.status} /> : <span />}
              <button
                className="btn quiet"
                style={{ padding: 4 }}
                aria-label="መልእክት አጥፋ"
                onClick={async () => {
                  await deleteRecord('assistantMessages', message.id);
                  useApp.getState().bumpData();
                }}
              >
                <Icon name="trash" size={13} />
              </button>
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <form
        className="row"
        style={{ gap: 8, marginTop: 12 }}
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
        <button className="btn primary" type="submit" disabled={!input.trim() || busy || !ai.consents.chat} aria-label="ላክ">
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
        <span className="tiny">{remoteReady ? 'የመስመር ላይ አገልጋይ ተዘጋጅቷል · በፈቃድህ ብቻ' : 'በመሣሪያ ላይ · ኢንተርኔት አያስፈልግም'}</span>
      </div>
    </div>
  );
}
