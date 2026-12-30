import { Link } from 'react-router-dom';
import { Icon, type IconName } from '../../components/Icon';
import { Notice } from '../../components/ui';
import { AI_FEATURE_META, AI_FEATURES } from '../../ai/types';
import { AI_GOVERNANCE, knowledgeStats } from '../../ai/knowledge';
import { useAI } from '../../ai/useAI';
import { useRecords } from '../../hooks/useRecords';
import { AIHeaderCards } from '../../components/ai';
import { configuredEndpoint, isSecureEndpoint } from '../../ai/routing';

export function AiHubScreen() {
  const { ai } = useAI();
  const localReviews = useRecords<{ id: string; entryId: string; review: 'pending' | 'approved' }>('aiReviews');
  const stats = knowledgeStats();
  const approvedIds = new Set(localReviews.items.filter((review) => review.review === 'approved').map((review) => review.entryId));
  const approved = AI_GOVERNANCE.filter((item) => item.review === 'approved' || approvedIds.has(item.id)).length;
  const remoteReady = ai.externalProcessing && Boolean(configuredEndpoint(ai)) && isSecureEndpoint(configuredEndpoint(ai));

  return (
    <div className="page">
      <div className="ai-hero">
        <div className="row" style={{ gap: 10, alignItems: 'center' }}>
          <span className="ai-hero-mark"><Icon name="sparkle" size={22} /></span>
          <div>
            <h1>ኑዛዜ AI</h1>
            <p className="ai-hero-sub">የመንፈሳዊ ግንዛቤ ረዳት</p>
          </div>
        </div>
        <div className="gold-rule" />
        <p className="ai-hero-body">
          በተመረጠ የኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ትምህርት መዝገብ ላይ የተመሠረተ፣ አማራጭና ግላዊ አጋዥ። AI ካህን አይደለም፤ ይቅርታ፣ ፍርድ ወይም የኃጢአት መጠን አይሰጥም።
        </p>
        <div className="row wrap" style={{ gap: 6 }}>
          <span className="tag gold">የተመረጡ መዝገቦች {stats.total}</span>
          <span className="tag forest">የተረጋገጡ {approved}</span>
          <span className="tag brand">{ai.mode === 'offline' ? 'ኦፍላይን' : remoteReady ? 'መስመር ላይ ተዘጋጅቷል' : 'በመሣሪያ ላይ'}</span>
        </div>
      </div>

      <AIHeaderCards />

      <Notice tone="info" icon="shield">
        የግላዊነት መርህ፦ እያንዳንዱ አገልግሎት የራሱ ፈቃድ አለው። ወደ ውጭ የሚላክ ነገር የለም፤ ካልፈቀድክ በስተቀር። የውይይት፣ የጆርናል ወይም የኑዛዜ ይዘት አይመዘገብም፤ በአንተ መሣሪያ ላይ ብቻ ይቀመጣል።
      </Notice>

      <div className="ai-grid">
        {AI_FEATURES.map((feature) => {
          const meta = AI_FEATURE_META[feature];
          const enabled = ai.consents[feature];
          return (
            <Link key={feature} to={meta.route} className="ai-card">
              <span className={`ai-card-icon${enabled ? ' on' : ''}`}>
                <Icon name={meta.icon as IconName} size={20} />
              </span>
              <div className="ai-card-body">
                <strong>{meta.name}</strong>
                <span className="ai-card-en">{meta.nameEn}</span>
                <p>{meta.description}</p>
              </div>
              <span className={`tag ${enabled ? 'forest' : 'info'}`}>{enabled ? 'ነቅቷል' : 'ፈቃድ'}</span>
            </Link>
          );
        })}
      </div>

      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
        <Link to="/ai/privacy" className="btn small ghost">
          <Icon name="shield" size={15} /> የግላዊነት ማዕከል
        </Link>
        <Link to="/ai/knowledge" className="btn small ghost">
          <Icon name="book" size={15} /> የእውቀት አስተዳደር
        </Link>
        <Link to="/assistant" className="btn small primary">
          <Icon name="assistant" size={15} /> ውይይት ጀምር
        </Link>
      </div>

      <div className="card flat">
        <div className="card-title"><Icon name="warning" size={16} className="icon" /> ምን አይሠራም</div>
        <div className="gold-rule" />
        <ul className="ai-limits">
          <li>ይቅርታ አይሰጥም፤ «ተሰርዟል» አይልም።</li>
          <li>የኃጢአት፣ የቅድስና ወይም የመዳን ነጥብ አያወጣም።</li>
          <li>የመጽሐፍ ቅዱስ ጥቅስ ወይም ቁጥር አይፈጥርም።</li>
          <li>የካህንን ምክር አይተካም፤ ለካህን መጠየቂያ ጥያቄ ያዘጋጃል።</li>
          <li>የመስመር ላይ አገልግሎት ካልተዘጋጀ፣ «በመሣሪያ ላይ» ብሎ በታማኝነት ያሳያል።</li>
        </ul>
        <p className="tiny">የተጻፈው የትምህርት ይዘት በሙሉ «ማረጋገጫ ይጠብቃል» ሁኔታ ላይ ነው፤ {stats.total - approved} መዝገቦች የEOTC ገምጋሚ ማረጋገጫ ይፈልጋሉ።</p>
      </div>
    </div>
  );
}
