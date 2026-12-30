import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { Notice, Toggle } from '../../components/ui';
import { AI_FEATURE_META, AI_FEATURES, type AILanguage, type AIMode } from '../../ai/types';
import { useAI } from '../../ai/useAI';
import { useApp } from '../../state/appStore';
import { deleteRecord, listRecords } from '../../lib/vault';
import { configuredEndpoint, isSecureEndpoint } from '../../ai/routing';
import { knowledgeStats } from '../../ai/knowledge';

const MODES: Array<{ id: AIMode; label: string; hint: string }> = [
  { id: 'offline', label: 'ኦፍላይን ብቻ', hint: 'ምንም ወደ ውጭ አይላክም።' },
  { id: 'hybrid', label: 'ሁለት ሁነታ', hint: 'የመስመር ላይ ካለና ካልፈቀድክ በመሣሪያ ላይ።' },
  { id: 'online', label: 'መስመር ላይ ቅድሚያ', hint: 'አገልግሎቱ ከተዘጋጀና ካልፈቀድክ ብቻ።' },
];

const AI_COLLECTIONS = ['aiChats', 'aiAnalyses', 'aiReports', 'assistantMessages'] as const;

export function AiPrivacyScreen() {
  const { ai, updateAI, setConsent } = useAI();
  const showToast = useApp((state) => state.showToast);
  const [clearing, setClearing] = useState(false);
  const [endpoint, setEndpoint] = useState(ai.remoteEndpoint);
  const stats = knowledgeStats();
  const endpointConfigured = Boolean(configuredEndpoint(ai));
  const endpointSecure = endpointConfigured && isSecureEndpoint(configuredEndpoint(ai));

  async function clearAIData() {
    if (!window.confirm('ሁሉንም የAI ውይይት፣ ትንተናና ረቂቅ መሰረዝ?')) return;
    setClearing(true);
    let removed = 0;
    for (const collection of AI_COLLECTIONS) {
      try {
        const records = await listRecords<{ id: string }>(collection);
        for (const record of records) {
          await deleteRecord(collection, record.id);
          removed += 1;
        }
      } catch {
        /* collection may be empty */
      }
    }
    useApp.getState().bumpData();
    setClearing(false);
    showToast(`${removed} መዝገቦች ተሰርዘዋል`);
  }

  return (
    <div className="page">
      <div className="page-head">
        <h1>የAI ግላዊነት ማዕከል</h1>
        <p>እያንዳንዱ አገልግሎት የራሱ ፈቃድ አለው። ያልፈቀድከው አገልግሎት አይሠራም።</p>
        <p className="en-sub">AI Privacy Centre · per-feature consent · local by default</p>
      </div>

      <div className="card">
        <Toggle
          checked={ai.enabled}
          onChange={(enabled) => void updateAI({ enabled })}
          label="NUZAZE AI በአጠቃላይ"
          description="ካጠፋህ መተግበሪያው ሙሉ በሙሉ ያለ AI ይሠራል።"
        />
        <div style={{ marginTop: 14 }}>
          <p className="card-sub" style={{ marginBottom: 6 }}>የአሠራር ሁነታ</p>
          <div className="chips">
            {MODES.map((mode) => (
              <button
                key={mode.id}
                className={`chip${ai.mode === mode.id ? ' active' : ''}`}
                onClick={() => void updateAI({ mode: mode.id })}
                title={mode.hint}
              >
                {mode.label}
              </button>
            ))}
          </div>
          <p className="tiny" style={{ marginTop: 6 }}>{MODES.find((mode) => mode.id === ai.mode)?.hint}</p>
        </div>
        <div style={{ marginTop: 14 }}>
          <p className="card-sub" style={{ marginBottom: 6 }}>የመልስ ቋንቋ</p>
          <div className="chips">
            {(['am', 'en'] as AILanguage[]).map((language) => (
              <button
                key={language}
                className={`chip${ai.language === language ? ' active' : ''}`}
                onClick={() => void updateAI({ language })}
              >
                {language === 'am' ? 'አማርኛ' : 'English (limited)'}
              </button>
            ))}
          </div>
          <p className="tiny" style={{ marginTop: 6 }}>
            የተረጋገጠው የትምህርት ይዘት በአማርኛ ነው። English AI prose is not enabled until reviewed English content exists.
          </p>
        </div>
      </div>

      <div className="card">
        <div className="card-title"><Icon name="lock" size={17} className="icon" /> የአገልግሎት ፈቃዶች</div>
        <div className="gold-rule" />
        {AI_FEATURES.map((feature) => (
          <Toggle
            key={feature}
            checked={ai.consents[feature]}
            onChange={(value) => void setConsent(feature, value)}
            label={AI_FEATURE_META[feature].name}
            description={AI_FEATURE_META[feature].description}
          />
        ))}
      </div>

      <div className="card">
        <div className="card-title"><Icon name="warning" size={17} className="icon" /> ውጫዊ ማቀነባበር</div>
        <div className="gold-rule" />
        <Toggle
          checked={ai.externalProcessing}
          onChange={(value) =>
            void updateAI({
              externalProcessing: value,
              externalAcknowledgedAt: value ? new Date().toISOString() : undefined,
            })
          }
          label="የመስመር ላይ AI ማቀነባበርን ፍቀድ"
          description="ካልነቃ ሁሉም መልሶች በመሣሪያህ ላይ ብቻ ይዘጋጃሉ።"
        />
        <Notice tone="warn" icon="info">
          ውጫዊ ማቀነባበርን ካፈቀድክ፣ የምትጠይቀው ጽሑፍ ወደ ተዘጋጀው አገልጋይ ይላካል። የካህን ምክር ወይም የግል ማንነት መረጃ አትላክ። አገልጋዩ ካልተዘጋጀ መተግበሪያው በመሣሪያ ላይ ብቻ ይሠራል።
        </Notice>
        <div className="field">
          <label htmlFor="ai-endpoint">የአገልጋይ አድራሻ (አማራጭ)</label>
          <input
            id="ai-endpoint"
            className="input"
            value={endpoint}
            onChange={(event) => setEndpoint(event.target.value)}
            placeholder="https://your-backend.example"
            inputMode="url"
            autoComplete="off"
          />
          <span className="hint">
            የAPI ቁልፍ በመተግበሪያው ውስጥ አይቀመጥም። ቁልፉ በአገልጋዩ ላይ ብቻ ይቀመጣል። አሁን፦ {endpointConfigured ? (endpointSecure ? 'ተዘጋጅቷል' : 'https ያስፈልጋል') : 'አልተዘጋጀም'}
          </span>
        </div>
        <button className="btn small" onClick={() => void updateAI({ remoteEndpoint: endpoint.trim() })}>
          <Icon name="check" size={14} /> አድራሻውን አስቀምጥ
        </button>
      </div>

      <div className="card flat">
        <div className="card-title"><Icon name="shield" size={17} className="icon" /> ምን በመሣሪያው ላይ ይቀመጣል?</div>
        <div className="gold-rule" />
        <ul className="ai-limits">
          <li>ውይይቶችና የAI ትንተናዎች በምስጢራዊ የመሣሪያ ማከማቻ ውስጥ ብቻ ይቀመጣሉ።</li>
          <li>በአንተ ፈቃድ ሳይሆን ወደ ካህን፣ ወደ አገልጋይ ወይም ወደ ማንኛውም ሰው አይላክም።</li>
          <li>ለስልጠና (training) አይጠቀምም፤ የአጠቃቀም መዝገብ (analytics) የለም።</li>
          <li>የድምፅ ቅጂ በነባሪ አይቀመጥም፤ የተቀየረ ጽሑፍ ብቻ።</li>
          <li>የመረጃ መዝገብ በማንኛውም ጊዜ ማጥፋት ትችላለህ።</li>
        </ul>
        <button className="btn small danger" onClick={() => void clearAIData()} disabled={clearing}>
          <Icon name="trash" size={14} /> {clearing ? 'በመሰረዝ ላይ…' : 'ሁሉንም የAI መረጃ አጥፋ'}
        </button>
      </div>

      <div className="card flat">
        <div className="card-title"><Icon name="book" size={17} className="icon" /> የእውቀት መዝገብ</div>
        <div className="gold-rule" />
        <p className="tiny">
          {stats.total} መዝገቦች · የተረጋገጡ {stats.approved} · ማረጋገጫ የሚጠብቁ {stats.pending}
          {stats.lastReview ? ` · የመጨረሻ ግምገማ ${stats.lastReview}` : ' · እስካሁን የEOTC ግምገማ አልተመዘገበም።'}
        </p>
        <Link className="btn small ghost" to="/ai/knowledge">
          የእውቀት አስተዳደር ክፈት <Icon name="chevronRight" size={14} />
        </Link>
      </div>
    </div>
  );
}
