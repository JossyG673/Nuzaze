import { useState } from 'react';
import { Icon, LogoMark } from '../components/Icon';
import { Field, Notice } from '../components/ui';
import { useApp, THEMES } from '../state/appStore';
import { webCryptoAvailable } from '../lib/crypto';

export function OnboardingScreen() {
  const completeOnboarding = useApp((state) => state.completeOnboarding);
  const settings = useApp((state) => state.settings);
  const setTheme = useApp((state) => state.setTheme);
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [deviceKeyOnly, setDeviceKeyOnly] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const degraded = !webCryptoAvailable();

  async function finish() {
    setError('');
    if (!deviceKeyOnly) {
      if (pin.length < 4) {
        setError('ፒን ቢያንስ 4 አሃዝ መሆን አለበት።');
        return;
      }
      if (pin !== confirmPin) {
        setError('የፒን ማረጋገጫው አይመሳሰልም።');
        return;
      }
    }
    setBusy(true);
    try {
      await completeOnboarding({ displayName: name.trim(), pin: deviceKeyOnly ? undefined : pin, deviceKeyOnly });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'መጀመር አልተቻለም');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app-frame">
      <div className="app-shell">
        <div className="page" style={{ paddingTop: 'calc(28px + env(safe-area-inset-top))', minHeight: '100vh' }}>
          <div className="center stack" style={{ alignItems: 'center', marginTop: 8 }}>
            <div
              style={{
                width: 76,
                height: 76,
                borderRadius: 22,
                display: 'grid',
                placeItems: 'center',
                background: 'linear-gradient(160deg, var(--brand), rgba(0,0,0,0.4))',
                boxShadow: 'var(--shadow-md)',
              }}
            >
              <LogoMark size={42} />
            </div>
            <div>
              <h1 style={{ letterSpacing: '0.08em' }}>ኑዛዜ</h1>
              <p className="muted" style={{ fontSize: '0.82rem' }}>የንስሐና የመንፈሳዊ ሕይወት ዝግጅት</p>
            </div>
          </div>

          {step === 0 ? (
            <div className="stack" style={{ marginTop: 8 }}>
              <div className="card hero">
                <div className="card-title" style={{ fontSize: '0.82rem', opacity: 0.85 }}>
                  <Icon name="cross" size={16} /> የኑዛዜ መልእክት
                </div>
                <div className="gold-rule" />
                <p style={{ lineHeight: 1.95, fontSize: '0.94rem' }}>
                  «ልብህን መርምር። ስህተትህን በቅንነት ተገንዘብ። ንስሐ ለመግባት ተዘጋጅ። በፍቅርና በትሕትና በመንፈሳዊ ሕይወትህ እደግ።»
                </p>
              </div>

              <div className="card stack">
                <div className="card-title"><Icon name="shield" size={18} className="icon" /> ግላዊነትህ የመጀመሪያ ነው</div>
                <ul className="stack" style={{ paddingLeft: 18, margin: 0, fontSize: '0.84rem', color: 'var(--ink-soft)' }}>
                  <li>ሁሉም መረጃ በመሣሪያህ ላይ ብቻ ይቀመጣል።</li>
                  <li>መልሶችህ፣ ጆርናልህና ሪፖርቶችህ AES-256 ተመስጥረው ይቀመጣሉ።</li>
                  <li>ፕሮፋይል አይፈጠርም፤ ማስታወቂያ አይመጣም።</li>
                  <li>ኢንተርኔት የማያስፈልግ ሲሆን ሙሉ በሙሉ ኦፍላይን ይሠራል።</li>
                </ul>
              </div>

              <Notice tone="warn" icon="info">
                ኑዛዜ የንስሐ ሥርዓትን አይተካም። የመጨረሻ ፍርድና የካህን መመሪያ በቤተክርስቲያን ውስጥ ይሰጣል። የትምህርት ይዘት የካህን ማረጋገጫ በመጠባበቅ ላይ ነው።
              </Notice>
              {degraded ? (
                <Notice tone="danger" icon="warning">
                  በዚህ አሳሽ ውስጥ WebCrypto አልተገኘም። መረጃ በሚገባ አይመሰጠርም። እባክህ ዘመናዊ አሳሽ (Chrome/Safari) ተጠቀም።
                </Notice>
              ) : null}

              <button className="btn primary block" onClick={() => setStep(1)}>
                ቀጥል <Icon name="chevronRight" size={18} />
              </button>
            </div>
          ) : null}

          {step === 1 ? (
            <div className="stack" style={{ marginTop: 8 }}>
              <div className="card stack">
                <h2>እንኳን ደህና መጣህ</h2>
                <p className="muted" style={{ fontSize: '0.84rem' }}>ስምህ ለሰላምታ ብቻ ያገለግላል። ባዶ ብትተውም ይቻላል።</p>
                <Field label="ስም (አማራጭ)">
                  <input className="input" value={name} onChange={(event) => setName(event.target.value)} placeholder="ለምሳሌ፦ ዮሐንስ" />
                </Field>
              </div>

              <div className="card stack">
                <h2>የገጽታ ምርጫ</h2>
                <p className="muted" style={{ fontSize: '0.84rem' }}>የሚመችህን ገጽታ ምረጥ። በኋላ መቀየር ትችላለህ።</p>
                <div className="stack">
                  {THEMES.map((theme) => (
                    <button
                      key={theme.id}
                      className={`widget-row${settings.theme === theme.id ? ' active' : ''}`}
                      onClick={() => void setTheme(theme.id)}
                      style={{
                        borderColor: settings.theme === theme.id ? 'var(--gold)' : 'var(--line)',
                        textAlign: 'left',
                      }}
                    >
                      <span className="row" style={{ gap: 5 }}>
                        {theme.swatch.map((color) => (
                          <span key={color} style={{ width: 16, height: 16, borderRadius: 5, background: color, border: '1px solid rgba(0,0,0,0.12)' }} />
                        ))}
                      </span>
                      <span className="grow">
                        <span style={{ display: 'block', fontWeight: 600, fontSize: '0.86rem' }}>{theme.name}</span>
                        <span className="tiny">{theme.blurb}</span>
                      </span>
                      {settings.theme === theme.id ? <Icon name="check" size={18} /> : null}
                    </button>
                  ))}
                </div>
              </div>

              <div className="row" style={{ gap: 10 }}>
                <button className="btn ghost grow" onClick={() => setStep(0)}>ተመለስ</button>
                <button className="btn primary grow" onClick={() => setStep(2)}>ቀጥል</button>
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="stack" style={{ marginTop: 8 }}>
              <div className="card stack">
                <div className="card-title"><Icon name="lock" size={18} className="icon" /> መሣሪያህን አስጠብቅ</div>
                <p className="muted" style={{ fontSize: '0.84rem' }}>
                  የ4–6 አሃዝ ፒን ማዘጋጀት ይመከራል። ፒኑ ራሱ አይቀመጥም፤ ቁልፉ ከፒኑ ተገንጥሎ ይሠራል።
                </p>
                <Field label="ፒን">
                  <input
                    className="input"
                    inputMode="numeric"
                    type="password"
                    maxLength={6}
                    value={pin}
                    onChange={(event) => setPin(event.target.value.replace(/\D/g, ''))}
                    placeholder="••••"
                    disabled={deviceKeyOnly}
                  />
                </Field>
                <Field label="ፒን አረጋግጥ">
                  <input
                    className="input"
                    inputMode="numeric"
                    type="password"
                    maxLength={6}
                    value={confirmPin}
                    onChange={(event) => setConfirmPin(event.target.value.replace(/\D/g, ''))}
                    placeholder="••••"
                    disabled={deviceKeyOnly}
                  />
                </Field>
                <button
                  className={`widget-row${deviceKeyOnly ? ' active' : ''}`}
                  onClick={() => setDeviceKeyOnly((prev) => !prev)}
                  style={{ borderColor: deviceKeyOnly ? 'var(--gold)' : 'var(--line)', textAlign: 'left' }}
                >
                  <Icon name={deviceKeyOnly ? 'checkCircle' : 'unlock'} size={18} />
                  <span className="grow">
                    <span style={{ display: 'block', fontWeight: 600, fontSize: '0.86rem' }}>ያለ ፒን በመሣሪያ ቁልፍ ብቻ</span>
                    <span className="tiny">ቀላል ነው፤ ግን መሣሪያውን የሚያይ ሰው ሊከፍተው ይችላል።</span>
                  </span>
                </button>
                {error ? <p className="error-text">{error}</p> : null}
                <Notice tone="info" icon="info">
                  ፒን ከረሳህ መረጃህን መመለስ አይቻልም — ምክንያቱም ማንም (ኑዛዜን ጨምሮ) ቁልፉን አያውቅም። ምትኬ ማውረድ ይመከራል።
                </Notice>
              </div>

              <div className="row" style={{ gap: 10 }}>
                <button className="btn ghost grow" onClick={() => setStep(1)}>ተመለስ</button>
                <button className="btn primary grow" onClick={() => void finish()} disabled={busy}>
                  {busy ? 'በመጀመር ላይ…' : 'ጀምር'}
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
