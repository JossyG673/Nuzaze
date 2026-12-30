import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Field, Modal, Notice, Section } from '../components/ui';
import { THEMES, useApp, useSettings } from '../state/appStore';
import { downloadJson } from '../lib/download';
import {
  createBackup,
  deleteAllUserData,
  removePin,
  restoreBackup,
  setPin,
  type BackupEnvelope,
} from '../lib/vault';
import { biometricEnrolled, biometricsSupported, clearBiometric, platformAuthenticatorAvailable, registerBiometric } from '../lib/biometrics';
import { storageEstimate } from '../lib/db';
import { CALENDAR_REVIEW_NOTE, CALENDAR_SOURCE } from '../lib/calendarData';
import { todayISO } from '../lib/datetime';

const APP_VERSION = '1.1.0';

export function SettingsScreen() {
  const settings = useSettings();
  const vault = useApp((state) => state.vault);
  const hasPin = useApp((state) => state.hasPin);
  const updateSettings = useApp((state) => state.updateSettings);
  const setTheme = useApp((state) => state.setTheme);
  const lock = useApp((state) => state.lock);
  const showToast = useApp((state) => state.showToast);
  const [pinModal, setPinModal] = useState(false);
  const [removePinModal, setRemovePinModal] = useState(false);
  const [backupModal, setBackupModal] = useState(false);
  const [restoreModal, setRestoreModal] = useState(false);
  const [wipeModal, setWipeModal] = useState(false);
  const [usage, setUsage] = useState<string>('');
  const [bioState, setBioState] = useState<{ supported: boolean; enrolled: boolean; platform: boolean }>({
    supported: false,
    enrolled: false,
    platform: false,
  });

  useEffect(() => {
    void (async () => {
      const estimate = await storageEstimate();
      if (estimate) {
        const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} ሜባ`;
        setUsage(`${mb(estimate.usage)} / ${mb(estimate.quota)}`);
      } else {
        setUsage('መሣሪያው የመጠን መረጃ አልሰጠም');
      }
      setBioState({
        supported: biometricsSupported(),
        enrolled: biometricEnrolled(),
        platform: await platformAuthenticatorAvailable(),
      });
    })();
  }, []);

  return (
    <div className="page">
      <div className="page-head">
        <h1>ቅንብር</h1>
        <p>ገጽታ፣ ደህንነት፣ ምትኬና የመረጃ ቁጥጥር።</p>
        <p className="en-sub">Settings · appearance, security, backup and data control</p>
      </div>

      <Section title="ገጽታ">
        <div className="card">
          <div className="stack">
            <Field label="ስም (አማራጭ)" hint="በሰላምታ ላይ ይታያል። በመሣሪያህ ላይ ብቻ ይቀመጣል።">
              <input
                className="input"
                value={settings.displayName}
                onChange={(event) => void updateSettings({ displayName: event.target.value })}
                placeholder="ስምህ"
                maxLength={40}
              />
            </Field>

            <div>
              <p className="label">ገጽታ</p>
              <div className="stack" style={{ gap: 8 }}>
                {THEMES.map((theme) => (
                  <button
                    key={theme.id}
                    className={`card${settings.theme === theme.id ? ' selected' : ''}`}
                    style={{ textAlign: 'left', padding: 10, borderColor: settings.theme === theme.id ? 'var(--gold)' : 'var(--line)' }}
                    onClick={() => void setTheme(theme.id)}
                  >
                    <div className="row" style={{ gap: 10 }}>
                      <span className="row" style={{ gap: 3 }}>
                        {theme.swatch.map((color) => (
                          <span key={color} style={{ width: 18, height: 26, borderRadius: 5, background: color, border: '1px solid var(--line)' }} />
                        ))}
                      </span>
                      <span className="grow">
                        <span style={{ display: 'block', fontSize: '0.88rem', fontWeight: 600 }}>{theme.name}</span>
                        <span className="tiny">{theme.blurb}</span>
                      </span>
                      {settings.theme === theme.id ? <Icon name="check" size={18} className="icon" /> : null}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="row-between">
              <div>
                <p style={{ fontSize: '0.88rem', fontWeight: 600 }}>የፊደል መጠን</p>
                <p className="tiny">ለንባብ ምቹ መጠን ምረጥ።</p>
              </div>
              <div className="row" style={{ gap: 6 }}>
                {[0.9, 1, 1.12, 1.25].map((scale) => (
                  <button
                    key={scale}
                    className={`chip${Math.abs(settings.fontScale - scale) < 0.01 ? ' active' : ''}`}
                    onClick={() => void updateSettings({ fontScale: scale })}
                  >
                    {scale === 1 ? 'መደበኛ' : `${Math.round(scale * 100)}%`}
                  </button>
                ))}
              </div>
            </div>

            <Toggle
              label="የአማርኛ ቁጥሮች"
              hint="ቀኖችንና ዓመታትን በግዕዝ ቁጥር አሳይ።"
              checked={settings.amharicNumerals}
              onChange={(checked) => void updateSettings({ amharicNumerals: checked })}
            />
            <Toggle
              label="የግሪጎሪያን ቀን አሳይ"
              hint="ከኢትዮጵያ ቀን ጎን ለጎን የግሪጎሪያን ቀን ይታያል።"
              checked={settings.showGregorian}
              onChange={(checked) => void updateSettings({ showGregorian: checked })}
            />
          </div>
        </div>
      </Section>

      <Section title="ደህንነት">
        <div className="card">
          <div className="stack">
            <div className="row-between">
              <div className="grow">
                <p style={{ fontSize: '0.88rem', fontWeight: 600 }}>የመቆለፊያ ዘዴ</p>
                <p className="tiny">{hasPin ? 'በ4 አሃዝ ፒን ተጠብቆ ይቀመጣል' : 'በመሣሪያ ቁልፍ ብቻ — ደካማ ደረጃ'}</p>
              </div>
              <span className={`tag ${hasPin ? 'forest' : 'gold'}`}>{hasPin ? 'ፒን' : 'መሣሪያ ቁልፍ'}</span>
            </div>
            {vault.memoryFallback ? (
              <Notice tone="warn" icon="info">
                የመሣሪያው ማከማቻ አልተገኘም፤ መረጃው በጊዜያዊ ማህደረ ትውስታ ውስጥ ብቻ ነው። ገጹን ስትዘጋ ይጠፋል።
              </Notice>
            ) : null}
            <div className="row" style={{ gap: 8 }}>
              <button className="btn small ghost grow" onClick={() => setPinModal(true)}>
                {hasPin ? 'ፒን ቀይር' : 'ፒን ጨምር'}
              </button>
              {hasPin ? (
                <button className="btn small ghost grow" onClick={() => setRemovePinModal(true)}>ፒን አስወግድ</button>
              ) : null}
            </div>

            <div className="divider" />
            <Toggle
              label="በጣት አሻራ / በፊት መለያ መክፈት"
              hint={
                hasPin
                  ? 'የፒን ሁነታ ላይ ቁልፉ ከፒን የተገኘ ስለሆነ በጣት አሻራ መክፈት አይቻልም። ፒን አስወግደህ የመሣሪያ ቁልፍ ሁነታን ተጠቀም።'
                  : bioState.platform
                    ? bioState.enrolled
                      ? 'ተመዝግቧል። መቆለፊያው ገጽ ላይ ማረጋገጫ ይታያል።'
                      : 'መሣሪያው ይደግፋል። ለማግበር መመዝገብ ያስፈልጋል።'
                    : 'ይህ አሳሽ ወይም መሣሪያ በጣት አሻራ መክፈት አይደግፍም።'
              }
              checked={bioState.enrolled}
              disabled={!bioState.platform || hasPin}
              onChange={async (checked) => {
                if (checked) {
                  const ok = await registerBiometric(settings.displayName || 'nuzaze-user');
                  setBioState((prev) => ({ ...prev, enrolled: ok }));
                  showToast(ok ? 'ተመዝግቧል' : 'ምዝገባ አልተሳካም');
                } else {
                  clearBiometric();
                  setBioState((prev) => ({ ...prev, enrolled: false }));
                  showToast('ተወግዷል');
                }
              }}
            />

            <div className="divider" />
            <Field label="በራስ-ሰር መቆለፍ" hint="ከዚህ ጊዜ በኋላ ፒን ይጠየቃል።">
              <select
                className="select"
                value={settings.autoLockMinutes}
                onChange={(event) => void updateSettings({ autoLockMinutes: Number(event.target.value) })}
              >
                <option value={1}>ከ1 ደቂቃ በኋላ</option>
                <option value={5}>ከ5 ደቂቃ በኋላ</option>
                <option value={15}>ከ15 ደቂቃ በኋላ</option>
                <option value={60}>ከ1 ሰዓት በኋላ</option>
                <option value={0}>በእጅ ብቻ</option>
              </select>
            </Field>

            <button className="btn ghost block" onClick={lock}>
              <Icon name="lock" size={16} /> አሁን ቆልፍ
            </button>
          </div>
        </div>
      </Section>

      <Section title="ምትኬና መመለስ">
        <div className="card">
          <div className="stack">
            <Notice tone="info" icon="lock">
              ምትኬው በይለፍ ቃልህ ተመስጥሮ (AES-GCM) ይወርዳል። ይለፍ ቃሉን ካጣህ መመለስ አይቻልም፤ ኑዛዜ የምትኬ ቃሉን አያስታውስም።
            </Notice>
            <button className="btn primary block" onClick={() => setBackupModal(true)}>
              <Icon name="download" size={16} /> የተመሰጠረ ምትኬ አውርድ
            </button>
            <button className="btn ghost block" onClick={() => setRestoreModal(true)}>
              <Icon name="upload" size={16} /> ምትኬ መልስ
            </button>
            {settings.lastBackupAt ? <p className="tiny">የመጨረሻ ምትኬ፦ {settings.lastBackupAt.slice(0, 10)}</p> : null}
            <p className="tiny">የተጠቀመ ቦታ፦ {usage || 'በመለካት ላይ…'}</p>
          </div>
        </div>
      </Section>

      <Section title="አጋዥና መረጃ">
        <div className="card">
          <div className="stack">
            <Toggle
              label="አጋዥ የምርመራ ምድቦችን እንዲያይ"
              hint="የመልሶችን ይዘት ሳይሆን የመጨረሻ ምርመራህን ምድቦች ብቻ ለጥቆማ ይጠቀማል። በነባሪ ጠፍቷል።"
              checked={settings.assistantRecordConsent}
              onChange={(checked) => void updateSettings({ assistantRecordConsent: checked })}
            />
            <div className="divider" />
            <div className="stack" style={{ gap: 6 }}>
              <p style={{ fontSize: '0.88rem', fontWeight: 600 }}>ኑዛዜ AI — አማራጭ</p>
              <p className="tiny">
                ሰባት አማራጭ አገልግሎቶች፦ ውይይት፣ የማስታወሻ ትንተና፣ የምርመራ አንጸባራቂ፣ የመጽሐፍ ቅዱስ ጥናት፣ የኑዛዜ ረቂቅ፣ ድምፅና የሕይወት እቅድ። እያንዳንዱ የራሱ ፈቃድ አለው።
              </p>
              <div className="row wrap" style={{ gap: 8 }}>
                <Link className="btn small ghost" to="/ai">
                  <Icon name="sparkle" size={14} /> AI ማዕከል
                </Link>
                <Link className="btn small ghost" to="/ai/privacy">
                  <Icon name="shield" size={14} /> ግላዊነት
                </Link>
                <Link className="btn small ghost" to="/ai/knowledge">
                  <Icon name="book" size={14} /> የእውቀት ግምገማ
                </Link>
              </div>
              <p className="tiny">
                የመስመር ላይ AI አገልጋይ ካልተዘጋጀ፣ ሁሉም መልሶች በመሣሪያህ ላይ ብቻ ይሠራሉ። የAPI ቁልፍ በመተግበሪያው ውስጥ አይቀመጥም።
              </p>
            </div>
          </div>
        </div>
      </Section>

      <Section title="ስለ ኑዛዜ">
        <div className="card">
          <div className="stack">
            <p className="tiny">ስሪት፦ {APP_VERSION} · የጥያቄ ባንክ 1.0.0</p>
            <p className="tiny">የቀን መረጃ፦ {CALENDAR_SOURCE}</p>
            <p className="tiny">{CALENDAR_REVIEW_NOTE}</p>
            <div className="divider" />
            <p className="tiny">
              የመጽሐፍ ቅዱስ ጽሑፍ፣ የተፈቀዱ ጸሎቶችና የቤተክርስቲያን ሕጋዊ ጽሑፎች ፈቃድ ስለሚያስፈልጋቸው አልተካተቱም።
              ትምህርታዊ ይዘት በካህን ማጤን ይጠብቃል፤ ይህ በየገጹ ተመልክቷል።
            </p>
            <div className="divider" />
            <button className="btn ghost block" onClick={() => setWipeModal(true)} style={{ color: 'var(--danger)' }}>
              <Icon name="trash" size={16} /> ሁሉንም ውሂብ አጥፋ
            </button>
          </div>
        </div>
      </Section>

      <PinModal open={pinModal} onClose={() => setPinModal(false)} />
      <RemovePinModal open={removePinModal} onClose={() => setRemovePinModal(false)} />
      <BackupModal open={backupModal} onClose={() => setBackupModal(false)} />
      <RestoreModal open={restoreModal} onClose={() => setRestoreModal(false)} />
      <WipeModal open={wipeModal} onClose={() => setWipeModal(false)} />
    </div>
  );
}

/* -------------------------------- Widgets ------------------------------- */

function Toggle({
  label,
  hint,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void | Promise<void>;
  disabled?: boolean;
}) {
  return (
    <div className="row-between" style={{ gap: 12, opacity: disabled ? 0.55 : 1 }}>
      <div className="grow">
        <p style={{ fontSize: '0.88rem', fontWeight: 600 }}>{label}</p>
        {hint ? <p className="tiny">{hint}</p> : null}
      </div>
      <button
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => void onChange(!checked)}
        style={{
          width: 46,
          height: 26,
          borderRadius: 13,
          border: '1px solid var(--line)',
          background: checked ? 'var(--brand)' : 'var(--surface-2)',
          position: 'relative',
          flex: '0 0 auto',
        }}
      >
        <span
          style={{
            position: 'absolute',
            top: 2,
            left: checked ? 22 : 2,
            width: 20,
            height: 20,
            borderRadius: 10,
            background: checked ? 'var(--brand-ink)' : 'var(--ink-faint)',
            transition: 'left .18s ease',
          }}
        />
      </button>
    </div>
  );
}

/* --------------------------------- Modals ------------------------------- */

function PinModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const hasPin = useApp((state) => state.hasPin);
  const showToast = useApp((state) => state.showToast);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function reset() {
    setCurrent('');
    setNext('');
    setConfirm('');
    setError('');
  }

  async function save() {
    setError('');
    if (!/^\d{4}$/.test(next)) {
      setError('አዲሱ ፒን 4 አሃዝ መሆን አለበት');
      return;
    }
    if (next !== confirm) {
      setError('ሁለቱ ፒኖች አይመሳሰሉም');
      return;
    }
    setBusy(true);
    try {
      await setPin(next, hasPin ? current : undefined);
      useApp.setState({ hasPin: true });
      showToast('ፒን ተቀይሯል');
      reset();
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'ፒን ማስቀመጥ አልተቻለም');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      title={hasPin ? 'ፒን ቀይር' : 'ፒን ጨምር'}
      subtitle="4 አሃዝ ቁጥር ምረጥ። ፒኑ በመሣሪያው ላይ ተመስጥሮ ይቀመጣል።"
      onClose={() => {
        reset();
        onClose();
      }}
      actions={
        <>
          <button className="btn ghost grow" onClick={() => { reset(); onClose(); }}>ተወፍር</button>
          <button className="btn primary grow" onClick={() => void save()} disabled={busy}>አስቀምጥ</button>
        </>
      }
    >
      <div className="stack">
        {hasPin ? (
          <Field label="የአሁኑ ፒን">
            <input className="input" type="password" inputMode="numeric" maxLength={4} value={current} onChange={(event) => setCurrent(event.target.value.replace(/\D/g, ''))} />
          </Field>
        ) : null}
        <Field label="አዲስ ፒን">
          <input className="input" type="password" inputMode="numeric" maxLength={4} value={next} onChange={(event) => setNext(event.target.value.replace(/\D/g, ''))} />
        </Field>
        <Field label="አዲሱን ፒን ደግመህ">
          <input className="input" type="password" inputMode="numeric" maxLength={4} value={confirm} onChange={(event) => setConfirm(event.target.value.replace(/\D/g, ''))} />
        </Field>
        {error ? <Notice tone="warn" icon="info">{error}</Notice> : null}
      </div>
    </Modal>
  );
}

function RemovePinModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const showToast = useApp((state) => state.showToast);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError('');
    try {
      await removePin(pin);
      useApp.setState({ hasPin: false });
      showToast('ፒን ተወግዷል። መሣሪያው አሁን በመሣሪያ ቁልፍ ይከፈታል።');
      setPin('');
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'ፒን ማስወገድ አልተቻለም');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      title="ፒን አስወግድ"
      subtitle="ከዚህ በኋላ መረጃው በመሣሪያ ቁልፍ ብቻ ይጠበቃል — ይህ ደካማ ደረጃ ነው።"
      onClose={() => { setPin(''); setError(''); onClose(); }}
      actions={
        <>
          <button className="btn ghost grow" onClick={() => { setPin(''); setError(''); onClose(); }}>ተወፍር</button>
          <button className="btn primary grow" onClick={() => void submit()} disabled={pin.length !== 4 || busy}>አስወግድ</button>
        </>
      }
    >
      <div className="stack">
        <Field label="የአሁኑ ፒን">
          <input className="input" type="password" inputMode="numeric" maxLength={4} value={pin} onChange={(event) => setPin(event.target.value.replace(/\D/g, ''))} />
        </Field>
        {error ? <Notice tone="warn" icon="info">{error}</Notice> : null}
      </div>
    </Modal>
  );
}

function BackupModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const showToast = useApp((state) => state.showToast);
  const updateSettings = useApp((state) => state.updateSettings);
  const [passphrase, setPassphrase] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function run() {
    setError('');
    if (passphrase.length < 10) {
      setError('የይለፍ ቃል ቢያንስ 10 ፊደል ይሁን');
      return;
    }
    if (passphrase !== confirm) {
      setError('ሁለቱ የይለፍ ቃሎች አይመሳሰሉም');
      return;
    }
    setBusy(true);
    try {
      const envelope = await createBackup(passphrase);
      downloadJson(envelope, `nuzaze-backup-${todayISO()}.json`);
      await updateSettings({ lastBackupAt: new Date().toISOString() });
      showToast('ምትኬ ተወርዷል');
      setPassphrase('');
      setConfirm('');
      onClose();
    } catch {
      setError('ምትኬ መፍጠር አልተቻለም');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      title="የተመሰጠረ ምትኬ"
      subtitle="ይለፍ ቃሉን በአስተማማኝ ቦታ አስቀምጥ። ያለ እሱ መመለስ አይቻልም።"
      onClose={() => { setPassphrase(''); setConfirm(''); setError(''); onClose(); }}
      actions={
        <>
          <button className="btn ghost grow" onClick={() => { setPassphrase(''); setConfirm(''); setError(''); onClose(); }}>ተወፍር</button>
          <button className="btn primary grow" onClick={() => void run()} disabled={busy}>አውርድ</button>
        </>
      }
    >
      <div className="stack">
        <Field label="የይለፍ ቃል">
          <input className="input" type="password" value={passphrase} onChange={(event) => setPassphrase(event.target.value)} autoComplete="new-password" />
        </Field>
        <Field label="የይለፍ ቃሉን ደግመህ">
          <input className="input" type="password" value={confirm} onChange={(event) => setConfirm(event.target.value)} autoComplete="new-password" />
        </Field>
        {passphrase.length > 0 && passphrase.length < 10 ? <p className="tiny">ጥንካሬ፦ ደካማ</p> : null}
        {error ? <Notice tone="warn" icon="info">{error}</Notice> : null}
      </div>
    </Modal>
  );
}

function RestoreModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const showToast = useApp((state) => state.showToast);
  const [envelope, setEnvelope] = useState<BackupEnvelope | null>(null);
  const [fileName, setFileName] = useState('');
  const [passphrase, setPassphrase] = useState('');
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function pick(file: File) {
    setError('');
    try {
      const parsed = JSON.parse(await file.text()) as BackupEnvelope;
      if (parsed?.app !== 'nuzaze') throw new Error('not-nuzaze');
      setEnvelope(parsed);
      setFileName(file.name);
    } catch {
      setEnvelope(null);
      setFileName('');
      setError('የተመረጠው ፋይል የኑዛዜ ምትኬ አይደለም');
    }
  }

  async function run() {
    if (!envelope) return;
    setBusy(true);
    setError('');
    try {
      const restored = await restoreBackup(envelope, passphrase, mode);
      useApp.getState().bumpData();
      showToast(`${restored} መዝገቦች ተመልሰዋል`);
      setEnvelope(null);
      setFileName('');
      setPassphrase('');
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'መመለስ አልተቻለም');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      title="ምትኬ መልስ"
      subtitle="ምትኬውን መርጠህ የይለፍ ቃሉን አስገባ።"
      onClose={() => { setEnvelope(null); setPassphrase(''); setError(''); onClose(); }}
      actions={
        <>
          <button className="btn ghost grow" onClick={() => { setEnvelope(null); setPassphrase(''); setError(''); onClose(); }}>ተወፍር</button>
          <button className="btn primary grow" onClick={() => void run()} disabled={!envelope || !passphrase || busy}>መልስ</button>
        </>
      }
    >
      <div className="stack">
        <button className="btn ghost block" onClick={() => fileRef.current?.click()}>
          <Icon name="upload" size={16} /> {fileName || 'የምትኬ ፋይል ምረጥ'}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void pick(file);
            event.target.value = '';
          }}
        />
        {envelope ? (
          <p className="tiny">
            የተፈጠረ፦ {envelope.createdAt.slice(0, 10)} · {Object.values(envelope.counts ?? {}).reduce((sum, value) => sum + value, 0)} መዝገቦች
          </p>
        ) : null}
        <Field label="የይለፍ ቃል">
          <input className="input" type="password" value={passphrase} onChange={(event) => setPassphrase(event.target.value)} autoComplete="current-password" />
        </Field>
        <Field label="የመመለሻ ዘዴ" hint="«ተካ» ያሉትን መዝገቦች ያጠፋል።">
          <select className="select" value={mode} onChange={(event) => setMode(event.target.value as 'merge' | 'replace')}>
            <option value="merge">አዋህድ (ያለውን አትንካ)</option>
            <option value="replace">ተካ (ያለውን መዝገብ አጥፋ)</option>
          </select>
        </Field>
        {error ? <Notice tone="warn" icon="info">{error}</Notice> : null}
      </div>
    </Modal>
  );
}

function WipeModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const startFreshAfterWipe = useApp((state) => state.startFreshAfterWipe);
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);

  async function run() {
    setBusy(true);
    try {
      await deleteAllUserData();
      await startFreshAfterWipe();
    } finally {
      setBusy(false);
      setValue('');
      onClose();
    }
  }

  return (
    <Modal
      open={open}
      title="ሁሉንም ውሂብ አጥፋ"
      subtitle="ይህ ተግባር መመለስ አይቻልም። ምትኬ ካለህ በኋላ መመለስ ትችላለህ።"
      onClose={() => { setValue(''); onClose(); }}
      actions={
        <>
          <button className="btn ghost grow" onClick={() => { setValue(''); onClose(); }}>ተወፍር</button>
          <button className="btn primary grow" onClick={() => void run()} disabled={value !== 'አጥፋ' || busy}>አጥፋ</button>
        </>
      }
    >
      <div className="stack">
        <Notice tone="warn" icon="trash">
          ሁሉም ምርመራዎች፣ ማስታወሻዎች፣ ሪፖርቶችና ቅንብሮች ይሰረዛሉ።
        </Notice>
        <Field label="ለማረጋገጥ «አጥፋ» ብለህ ጻፍ">
          <input className="input" value={value} onChange={(event) => setValue(event.target.value)} />
        </Field>
      </div>
    </Modal>
  );
}
