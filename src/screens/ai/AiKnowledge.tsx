import { useMemo, useState } from 'react';
import { Icon } from '../../components/Icon';
import { Notice } from '../../components/ui';
import { AI_GOVERNANCE, knowledgeStats, type AIGovernanceItem } from '../../ai/knowledge';
import { KNOWLEDGE } from '../../data/knowledge';
import { useRecords, newId } from '../../hooks/useRecords';
import { putRecord, deleteRecord } from '../../lib/vault';
import { useApp } from '../../state/appStore';
import { downloadJson } from '../../lib/download';
import { ReviewBadge } from '../../components/ai';

interface ReviewRecord {
  id: string;
  entryId: string;
  review: 'pending' | 'approved';
  reviewer: string;
  reviewDate: string;
  version: string;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export function AiKnowledgeScreen() {
  const reviews = useRecords<ReviewRecord>('aiReviews');
  const showToast = useApp((state) => state.showToast);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved'>('all');
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState({
    reviewer: '',
    reviewDate: new Date().toISOString().slice(0, 10),
    review: 'approved' as 'approved' | 'pending',
    version: '1.0.0',
    note: '',
  });

  const merged = useMemo(() => {
    const byEntry = new Map(reviews.items.map((review) => [review.entryId, review]));
    return AI_GOVERNANCE.map((item) => {
      const record = byEntry.get(item.id);
      return record ? { ...item, review: record.review, reviewer: record.reviewer, reviewDate: record.reviewDate, version: record.version } : item;
    });
  }, [reviews.items]);

  const filtered = merged.filter((item) => {
    if (filter !== 'all' && item.review !== filter) return false;
    const q = query.trim();
    if (!q) return true;
    return item.title.includes(q) || item.category.includes(q) || item.reference.includes(q);
  });

  const approved = merged.filter((item) => item.review === 'approved').length;
  const staticStats = knowledgeStats();

  function startReview(item: AIGovernanceItem) {
    const existing = reviews.items.find((review) => review.entryId === item.id);
    setEditing(item.id);
    setForm({
      reviewer: existing?.reviewer ?? '',
      reviewDate: existing?.reviewDate ?? new Date().toISOString().slice(0, 10),
      review: existing?.review ?? 'approved',
      version: existing?.version ?? item.version,
      note: existing?.note ?? '',
    });
  }

  async function saveReview(entryId: string) {
    if (!form.reviewer.trim()) {
      showToast('የገምጋሚውን ስም አስገባ');
      return;
    }
    const existing = reviews.items.find((review) => review.entryId === entryId);
    const now = new Date().toISOString();
    const record: ReviewRecord = {
      id: existing?.id ?? newId('review'),
      entryId,
      review: form.review,
      reviewer: form.reviewer.trim(),
      reviewDate: form.reviewDate,
      version: form.version.trim() || existing?.version || '1.0.0',
      note: form.note.trim() || undefined,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    await putRecord('aiReviews', record);
    useApp.getState().bumpData();
    setEditing(null);
    showToast('ግምገማው በመሣሪያው ላይ ተቀምጧል');
  }

  async function removeReview(id: string) {
    await deleteRecord('aiReviews', id);
    useApp.getState().bumpData();
    showToast('የግምገማ መዝገቡ ተሰርዟል');
  }

  function exportReviews() {
    const payload = {
      app: 'NUZAZE',
      exportedAt: new Date().toISOString(),
      note: 'Local reviewer decisions. They are not part of the published app until the maintainer imports them into src/data/knowledge.ts.',
      reviews: merged.map((item) => ({
        id: item.id,
        title: item.title,
        institution: item.institution,
        reference: item.reference,
        edition: item.edition,
        version: item.version,
        review: item.review,
        reviewer: item.reviewer,
        reviewDate: item.reviewDate,
      })),
    };
    downloadJson(payload, `nuzaze-ai-knowledge-review-${new Date().toISOString().slice(0, 10)}.json`);
  }

  return (
    <div className="page">
      <div className="page-head">
        <h1>የእውቀት አስተዳደር</h1>
        <p>የEOTC ገምጋሚዎች የትምህርት መዝገቦችን መመልከት፣ ማረጋገጥና ማስታወሻ መጻፍ ይችላሉ።</p>
        <p className="en-sub">Knowledge governance · reviewer attribution · versioning</p>
      </div>

      <Notice tone="warn" icon="info">
        በዚህ ገጽ የሚደረግ ግምገማ በመሣሪያህ ላይ ብቻ ይቀመጣል። ወደ መተግበሪያው ሙሉ ቅጂ (release) እንዲገባ የገምጋሚውን ውሳኔ አስመዝግበህ ለጠባቂው (maintainer) ማስተላለፍ ያስፈልጋል። ያለ ገምጋሚ ስም ማረጋገጫ አይመዘገብም።
      </Notice>

      <div className="row-between">
        <span className="tiny">{merged.length} መዝገቦች · በዚህ መሣሪያ የተረጋገጡ {approved}</span>
        <button className="btn small ghost" onClick={exportReviews}>
          <Icon name="download" size={14} /> ግምገማ አውጣ
        </button>
      </div>

      <div className="row" style={{ gap: 8 }}>
        <input
          className="input grow"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="ፈልግ… (ርዕስ፣ ምድብ፣ ማጣቀሻ)"
          aria-label="ፍለጋ"
        />
      </div>
      <div className="chips">
        {(['all', 'pending', 'approved'] as const).map((value) => (
          <button key={value} className={`chip${filter === value ? ' active' : ''}`} onClick={() => setFilter(value)}>
            {value === 'all' ? 'ሁሉም' : value === 'pending' ? 'ማረጋገጫ የሚጠብቁ' : 'የተረጋገጡ'}
          </button>
        ))}
      </div>

      <div className="stack">
        {filtered.map((item) => {
          const content = KNOWLEDGE.find((entry) => entry.id === item.id);
          return (
            <div key={item.id} className="card flat">
              <div className="row-between" style={{ alignItems: 'flex-start' }}>
                <div className="grow">
                  <div className="card-title">{item.title}</div>
                  <p className="tiny" style={{ marginTop: 4 }}>
                    {item.category} · {item.reference}
                  </p>
                </div>
                <ReviewBadge review={item.review} />
              </div>
              <details style={{ marginTop: 10 }}>
                <summary className="tiny" style={{ cursor: 'pointer' }}>ይዘትና ሜታዳታ</summary>
                <p style={{ marginTop: 8, fontSize: '0.86rem', lineHeight: 1.75 }}>{content?.answer}</p>
                <ul className="ai-limits">
                  <li>ተቋም፦ {item.institution}</li>
                  <li>እትም፦ {item.edition} · ስሪት {item.version}</li>
                  <li>ፈቃድ፦ {item.license}</li>
                  <li>ገምጋሚ፦ {item.reviewer ?? 'አልተመዘገበም'} · {item.reviewDate ?? 'ቀን የለም'}</li>
                </ul>
              </details>

              {editing === item.id ? (
                <div className="stack" style={{ gap: 8, marginTop: 12 }}>
                  <input
                    className="input"
                    value={form.reviewer}
                    onChange={(event) => setForm({ ...form, reviewer: event.target.value })}
                    placeholder="የገምጋሚ ስም (የግድ)"
                    aria-label="የገምጋሚ ስም"
                  />
                  <div className="row" style={{ gap: 8 }}>
                    <input
                      className="input grow"
                      type="date"
                      value={form.reviewDate}
                      onChange={(event) => setForm({ ...form, reviewDate: event.target.value })}
                      aria-label="የግምገማ ቀን"
                    />
                    <input
                      className="input"
                      style={{ width: 100 }}
                      value={form.version}
                      onChange={(event) => setForm({ ...form, version: event.target.value })}
                      placeholder="ስሪት"
                      aria-label="የመዝገብ ስሪት"
                    />
                    <select
                      className="input"
                      value={form.review}
                      onChange={(event) => setForm({ ...form, review: event.target.value as 'approved' | 'pending' })}
                      aria-label="ውሳኔ"
                    >
                      <option value="approved">አጽድቅ</option>
                      <option value="pending">ማረጋገጫ ይጠብቅ</option>
                    </select>
                  </div>
                  <textarea
                    className="textarea"
                    rows={3}
                    value={form.note}
                    onChange={(event) => setForm({ ...form, note: event.target.value })}
                    placeholder="የግምገማ ማስታወሻ (አማራጭ)"
                    aria-label="የግምገማ ማስታወሻ"
                  />
                  <div className="row" style={{ gap: 8 }}>
                    <button className="btn small primary" onClick={() => void saveReview(item.id)}>
                      <Icon name="check" size={14} /> አስቀምጥ
                    </button>
                    <button className="btn small ghost" onClick={() => setEditing(null)}>ሰርዝ</button>
                  </div>
                </div>
              ) : (
                <div className="row" style={{ gap: 8, marginTop: 10 }}>
                  <button className="btn small ghost" onClick={() => startReview(item)}>
                    <Icon name="edit" size={14} /> ግምገማ መዝግብ
                  </button>
                  {reviews.items.some((review) => review.entryId === item.id) ? (
                    <button
                      className="btn small quiet"
                      onClick={() => {
                        const record = reviews.items.find((review) => review.entryId === item.id);
                        if (record) void removeReview(record.id);
                      }}
                    >
                      የአካባቢ ግምገማ አጥፋ
                    </button>
                  ) : null}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <p className="tiny">
        በመተግበሪያው ውስጥ ያሉት ግምገማዎች በነባሪ {staticStats.total} መዝገቦች ላይ ሁሉም «ማረጋገጫ ይጠብቃል» ናቸው። የተረጋገጠ ስሪት ለማውጣት የገምጋሚው ውሳኔ ወደ ኮድ መግባት አለበት።
      </p>
    </div>
  );
}
