import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../../components/Icon';
import { Notice } from '../../components/ui';
import { useRecords, newId } from '../../hooks/useRecords';
import { putRecord, deleteRecord } from '../../lib/vault';
import { useApp } from '../../state/appStore';
import { createRecognition, detectVoiceCapability, pauseSpeaking, resumeSpeaking, speak, stopSpeaking, type SpeechRecognitionLike } from '../../ai/voice';
import { composeCompanion, type CompanionAnswer } from '../../ai/engines/companion';
import { runAI } from '../../ai/routing';
import type { AIOutcome, AICitation, AIStatus } from '../../ai/types';
import { AIStatusChip, CitationList, ConsentGate } from '../../components/ai';
import { useAI } from '../../ai/useAI';

interface VoiceMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  citations?: AICitation[];
  status?: AIStatus;
  source: 'voice';
  createdAt: string;
  updatedAt: string;
}

export function VoiceScreen() {
  const messages = useRecords<VoiceMessage>('assistantMessages');
  const { ai } = useAI();
  const showToast = useApp((state) => state.showToast);
  const capability = useMemo(detectVoiceCapability, []);
  const [transcript, setTranscript] = useState('');
  const [interim, setInterim] = useState('');
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [voiceWarning, setVoiceWarning] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<AIOutcome<CompanionAnswer> | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const history = useMemo(
    () =>
      [...messages.items]
        .filter((message) => message.source === 'voice')
        .sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1)),
    [messages.items],
  );

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      stopSpeaking();
    };
  }, []);

  function startListening() {
    if (!capability.recognition || listening) return;
    const recognition = createRecognition(ai.language);
    if (!recognition) {
      showToast('በዚህ መሣሪያ ላይ የድምፅ መለያ አልተገኘም');
      return;
    }
    recognitionRef.current = recognition;
    setInterim('');
    recognition.onstart = () => setListening(true);
    recognition.onresult = (event) => {
      let finalText = '';
      let interimText = '';
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const value = result[0]?.transcript ?? '';
        if (result.isFinal) finalText += value;
        else interimText += value;
      }
      if (finalText) setTranscript((current) => `${current}${current ? ' ' : ''}${finalText.trim()}`);
      setInterim(interimText);
    };
    recognition.onerror = (event) => {
      setListening(false);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        showToast('የማይክሮፎን ፈቃድ አልተሰጠም');
      } else if (event.error === 'no-speech') {
        showToast('ድምፅ አልተሰማም');
      }
    };
    recognition.onend = () => {
      setListening(false);
      setInterim('');
    };
    try {
      recognition.start();
    } catch {
      showToast('ድምፅ መለያ መጀመር አልተቻለም');
      setListening(false);
    }
  }

  function stopListening() {
    recognitionRef.current?.stop();
    setListening(false);
  }

  function play(text: string) {
    const result = speak(text, ai.language, () => {
      setSpeaking(false);
      setPaused(false);
    });
    if (!result.ok) {
      showToast('በዚህ መሣሪያ ላይ የድምፅ ንባብ አልተገኘም');
      return;
    }
    setVoiceWarning(result.warning ?? null);
    setSpeaking(true);
    setPaused(false);
  }

  async function submit() {
    const text = transcript.trim();
    if (!text || busy) return;
    setBusy(true);
    const result = await runAI<CompanionAnswer>({
      feature: 'voice',
      settings: ai,
      language: ai.language,
      local: () => composeCompanion(text, ai.language),
      text,
      payload: { task: 'voice-companion', question: text },
    });
    setOutcome(result);
    if (result.ok) {
      const now = new Date().toISOString();
      const userMessage: VoiceMessage = {
        id: newId('voice'),
        role: 'user',
        text,
        source: 'voice',
        createdAt: now,
        updatedAt: now,
      };
      const answerText = result.provider === 'remote' ? result.text ?? '' : result.data?.text ?? '';
      const assistantMessage: VoiceMessage = {
        id: newId('voice'),
        role: 'assistant',
        text: answerText,
        citations: result.citations,
        status: result.status,
        source: 'voice',
        createdAt: new Date(Date.now() + 1).toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await putRecord('assistantMessages', userMessage);
      await putRecord('assistantMessages', assistantMessage);
      useApp.getState().bumpData();
      setTranscript('');
      if (answerText) play(answerText);
    }
    setBusy(false);
  }

  const canUseMic = capability.recognition && ai.consents.voice && !listening;
  const unsupported = !capability.recognition && !capability.synthesis;

  return (
    <div className="page">
      <div className="page-head">
        <h1>በድምፅ ውይይት</h1>
        <p>ተናገር፤ የተለየው ጽሑፍ ከመላኩ በፊት ይታያል። ድምፅህ አይመዘገብም።</p>
        <p className="en-sub">Voice assistant · transcript before submit · no audio stored</p>
      </div>

      <div className="row wrap" style={{ gap: 6 }}>
        <span className="tag info">የመሣሪያ ድምፅ አገልግሎት</span>
        <span className="tag gold">አማርኛ · English</span>
      </div>

      <ConsentGate feature="voice" />

      {unsupported ? (
        <Notice tone="warn" icon="mic">
          በዚህ መሣሪያ ወይም አሳሽ ላይ የድምፅ አገልግሎት አልተገኘም። የጽሑፍ አማራጩን ተጠቀም።
        </Notice>
      ) : null}

      {!capability.recognition ? null : (
        <Notice tone="info" icon="info">
          የድምፅ መለያው በመሣሪያህ የሚሠራ አገልግሎት ነው፤ አንዳንድ መሣሪያዎች ለመለያ ኢንተርኔት ይፈልጋሉ። እኛ ድምፅ አንመዘግብም፤ አንሰቅልም። ጽሑፉን ከማረጋገጥህ በኋላ ብቻ ነው የሚላከው።
        </Notice>
      )}

      <div className="card">
        <div className="row" style={{ gap: 10 }}>
          <button
            className={`btn ${listening ? 'danger' : 'primary'} grow`}
            onClick={() => (listening ? stopListening() : startListening())}
            disabled={!canUseMic && !listening}
          >
            <Icon name="mic" size={18} /> {listening ? 'ቆም አድርግ' : 'ተናገር'}
          </button>
          <span className="tag info">{ai.language === 'am' ? 'አማርኛ' : 'English'}</span>
        </div>
        {listening ? <p className="tiny" style={{ marginTop: 6 }}>በመስማማት ላይ… {interim ? `«${interim}»` : ''}</p> : null}

        <label className="field" style={{ marginTop: 10 }}>
          <span className="tiny">የተለየ ጽሑፍ (ማርትዕ ይቻላል)</span>
          <textarea
            className="textarea"
            rows={4}
            value={transcript}
            onChange={(event) => setTranscript(event.target.value)}
            placeholder="ተናገር ወይም ጻፍ…"
            aria-label="የተለየ ጽሑፍ"
          />
        </label>
        <div className="row wrap" style={{ gap: 8 }}>
          <button className="btn small primary" onClick={() => void submit()} disabled={!transcript.trim() || busy || !ai.consents.voice}>
            <Icon name="send" size={14} /> {busy ? 'በመላክ ላይ…' : 'የተረጋገጠውን ላክ'}
          </button>
          <button className="btn small ghost" onClick={() => setTranscript('')} disabled={!transcript}>
            አጽዳ
          </button>
          <span className="tiny">የጽሑፍ አማራጭ ሁልጊዜ ክፍት ነው።</span>
        </div>
      </div>

      {outcome && !outcome.ok ? <Notice tone="warn" icon="lock">{outcome.notice}</Notice> : null}

      {history.length > 0 ? (
        <div className="card flat">
          <div className="row-between">
            <span className="card-title"><Icon name="mic" size={16} className="icon" /> የድምፅ ውይይት</span>
            <button
              className="btn small quiet"
              onClick={async () => {
                for (const message of history) await deleteRecord('assistantMessages', message.id);
                useApp.getState().bumpData();
                showToast('የድምፅ ውይይቱ ተጠርጓል');
              }}
            >
              <Icon name="trash" size={14} /> አጥፋ
            </button>
          </div>
          <div className="stack" style={{ gap: 10, marginTop: 8 }}>
            {history.map((message) => (
              <div key={message.id} className={message.role === 'user' ? 'voice-row user' : 'voice-row'}>
                <p style={{ whiteSpace: 'pre-wrap', fontSize: '0.86rem' }}>{message.text}</p>
                {message.role === 'assistant' ? (
                  <>
                    <CitationList citations={message.citations ?? []} />
                    <div className="row" style={{ gap: 8, marginTop: 6 }}>
                      {message.status ? <AIStatusChip status={message.status} /> : null}
                      <button className="btn small quiet" onClick={() => play(message.text)}>
                        <Icon name="play" size={13} /> ድጋሚ አጫውት
                      </button>
                    </div>
                  </>
                ) : null}
              </div>
            ))}
          </div>
          {capability.synthesis ? (
            <div className="row wrap" style={{ gap: 8, marginTop: 10 }}>
              <button
                className="btn small ghost"
                onClick={() => {
                  if (!speaking) return;
                  if (paused) { resumeSpeaking(); setPaused(false); }
                  else { pauseSpeaking(); setPaused(true); }
                }}
                disabled={!speaking}
              >
                <Icon name="pause" size={13} /> {paused ? 'ቀጥል' : 'አቁም'}
              </button>
              <button className="btn small ghost" onClick={() => { stopSpeaking(); setSpeaking(false); setPaused(false); }} disabled={!speaking}>
                <Icon name="close" size={13} /> ድምፅ አቁም
              </button>
            </div>
          ) : (
            <p className="tiny">የድምፅ ንባብ በዚህ መሣሪያ ላይ አልተገኘም፤ ጽሑፉን ማንበብ ትችላለህ።</p>
          )}
          {voiceWarning ? <p className="tiny">{voiceWarning}</p> : null}
        </div>
      ) : null}

      <Notice tone="warn" icon="shield">
        ድምፅ በመዝገብ አይቀመጥም፤ የጽሑፍ ግልባጭ ብቻ ነው የሚቀመጠው። ወደ ውጭ የሚላከው የመስመር ላይ AI ካፈቀድክና ካዘጋጀኸው ብቻ ነው።
      </Notice>
    </div>
  );
}
