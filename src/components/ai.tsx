import { Link } from 'react-router-dom';
import { Icon, type IconName } from './Icon';
import { Notice } from './ui';
import { AI_STATUS_LABEL, AI_STATUS_LABEL_EN, type AICitation, type AIFeature, type AIOutcome, type AIStatus } from '../ai/types';
import { useAI } from '../ai/useAI';

const STATUS_ICON: Record<AIStatus, IconName> = {
  'offline-local': 'phone',
  'local-fallback': 'phone',
  online: 'sparkle',
  'consent-required': 'lock',
  disabled: 'eyeOff',
  unavailable: 'warning',
};

const STATUS_TONE: Record<AIStatus, string> = {
  'offline-local': 'forest',
  'local-fallback': 'gold',
  online: 'brand',
  'consent-required': 'info',
  disabled: 'danger',
  unavailable: 'danger',
};

export function AIStatusChip({ status, english }: { status: AIStatus; english?: boolean }) {
  const label = english ? AI_STATUS_LABEL_EN[status] : AI_STATUS_LABEL[status];
  return (
    <span className={`tag ${STATUS_TONE[status]}`}>
      <Icon name={STATUS_ICON[status]} size={12} /> {label}
    </span>
  );
}

export function AIOutcomeStatus({ outcome }: { outcome: AIOutcome<unknown> }) {
  return (
    <div className="row wrap" style={{ gap: 6, alignItems: 'center' }}>
      <AIStatusChip status={outcome.status} />
      {outcome.citations.length > 0 ? (
        <span className="tiny">{outcome.citations.length} የተረጋገጠ ምንጭ</span>
      ) : null}
    </div>
  );
}

export function CitationList({ citations }: { citations: AICitation[] }) {
  if (citations.length === 0) return null;
  return (
    <div className="citation-box">
      <span className="tiny" style={{ fontWeight: 600 }}>ምንጮች / Sources</span>
      <div className="row wrap" style={{ gap: 6, marginTop: 6 }}>
        {citations.map((citation, index) => (
          <span key={`${citation.id ?? citation.label}-${index}`} className="tag info" title={citation.kind}>
            {citation.label}
            {citation.review === 'pending' ? ' · ማረጋገጫ ይጠብቃል' : ''}
          </span>
        ))}
      </div>
    </div>
  );
}

export function AIReviewNote({ note, safe }: { note?: string; safe?: boolean }) {
  if (!note) return null;
  return (
    <p className="tiny" style={{ marginTop: 8, color: safe === false ? 'var(--danger)' : undefined }}>
      {note}
    </p>
  );
}

export function ConsentGate({ feature }: { feature: AIFeature }) {
  const { ai, setConsent } = useAI();
  if (ai.consents[feature]) return null;
  if (!ai.enabled) {
    return (
      <Notice tone="warn" icon="eyeOff">
        <div className="stack" style={{ gap: 8 }}>
          <span>NUZAZE AI በቅንብር ውስጥ ጠፍቷል። ለመጠቀም በግላዊነት ማዕከል አብራው።</span>
          <Link className="btn small primary" to="/ai/privacy">ወደ ግላዊነት ማዕከል</Link>
        </div>
      </Notice>
    );
  }
  return (
    <Notice tone="warn" icon="lock">
      <div className="stack" style={{ gap: 8 }}>
        <span>ይህ አገልግሎት አሁን ጠፍቷል። ለዚህ ብቻ ፈቃድ መስጠት ትችላለህ፤ መረጃህ በመሣሪያህ ላይ ይቆያል።</span>
        <div className="row wrap" style={{ gap: 8 }}>
          <button className="btn small primary" onClick={() => void setConsent(feature, true)}>
            <Icon name="check" size={14} /> ለዚህ አገልግሎት ፍቀድ
          </button>
          <Link className="btn small ghost" to="/ai/privacy">
            ግላዊነት ማዕከል
          </Link>
        </div>
      </div>
    </Notice>
  );
}

export function AIHeaderCards() {
  const { ai } = useAI();
  return (
    <div className="ai-status-strip">
      <span className={`ai-dot ${ai.mode === 'offline' ? 'local' : 'hybrid'}`} aria-hidden="true" />
      <span className="grow">
        {ai.mode === 'offline'
          ? 'ኦፍላይን ሁነታ · ሁሉም መልሶች በመሣሪያው ላይ'
          : ai.externalProcessing
            ? 'ሁለት ሁነታ · ውጫዊ AI በፈቃድህ ብቻ'
            : 'በመሣሪያ ላይ · ውጫዊ AI ጠፍቷል'}
      </span>
      <Link to="/ai/privacy" className="tiny" style={{ color: 'var(--brand)', fontWeight: 600 }}>
        ቅንብር
      </Link>
    </div>
  );
}

export function ReviewBadge({ review }: { review: 'pending' | 'approved' }) {
  return (
    <span className={`tag ${review === 'approved' ? 'forest' : 'gold'}`}>
      {review === 'approved' ? 'የተረጋገጠ' : 'ማረጋገጫ ይጠብቃል'}
    </span>
  );
}
