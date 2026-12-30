import { useEffect, useState } from 'react';
import { Icon, LogoMark } from '../components/Icon';
import { useApp } from '../state/appStore';
import { biometricEnrolled, assertBiometric, platformAuthenticatorAvailable } from '../lib/biometrics';

export function LockScreen() {
  const unlock = useApp((state) => state.unlock);
  const unlockWithDevice = useApp((state) => state.unlockWithDevice);
  const hasPin = useApp((state) => state.hasPin);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [biometricReady, setBiometricReady] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const available = biometricEnrolled() && (await platformAuthenticatorAvailable());
      if (!cancelled) {
        setBiometricReady(available);
        setChecked(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    // Device-key vaults unlock automatically only when no biometric gate is enrolled.
    // A PIN vault can never be opened by the device key — the key is derived from the PIN.
    if (checked && !hasPin && !biometricReady) {
      void unlockWithDevice();
    }
  }, [checked, hasPin, biometricReady, unlockWithDevice]);

  async function submit(value: string) {
    if (value.length < 4) {
      setError('ፒን ቢያንስ 4 አሃዝ ነው።');
      return;
    }
    setBusy(true);
    setError('');
    const ok = await unlock(value);
    setBusy(false);
    if (!ok) {
      setError('ፒኑ ትክክል አይደለም። እንደገና ሞክር።');
      setPin('');
    }
  }

  function press(digit: string) {
    if (pin.length >= 6) return;
    const next = pin + digit;
    setPin(next);
    if (next.length >= 4 && next.length === pin.length + 1) {
      // auto-submit at 4 digits for quick unlock; longer PINs use the button
      if (next.length === 4) void submit(next);
    }
  }

  async function tryBiometric() {
    const ok = await assertBiometric();
    if (ok) await unlockWithDevice();
    else setError('የመሣሪያ ማረጋገጫ አልተሳካም። ፒን ተጠቀም።');
  }

  return (
    <div className="app-frame">
      <div className="app-shell">
        <div className="lock-screen">
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 20,
              display: 'grid',
              placeItems: 'center',
              background: 'linear-gradient(160deg, var(--brand), rgba(0,0,0,0.4))',
              boxShadow: 'var(--shadow-md)',
            }}
          >
            <LogoMark size={40} />
          </div>
          <div>
            <h1 style={{ letterSpacing: '0.06em' }}>ኑዛዜ</h1>
            <p className="muted">
              {hasPin
                ? 'የፒን ቁጥርህን አስገባ'
                : biometricReady
                  ? 'በጣት አሻራ ወይም በፊት መለያ ክፈት'
                  : 'መሣሪያ ቁልፍን በመክፈት ላይ…'}
            </p>
          </div>

          {hasPin ? (
            <div className="pin-dots" aria-hidden="true">
              {Array.from({ length: Math.max(4, pin.length) }).map((_, index) => (
                <span key={index} className={`pin-dot${index < pin.length ? ' filled' : ''}`} />
              ))}
            </div>
          ) : null}

          {error ? <p className="error-text">{error}</p> : null}

          {hasPin ? (
            <div className="keypad">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button key={digit} onClick={() => press(digit)} disabled={busy}>{digit}</button>
              ))}
              <button onClick={() => setPin('')} aria-label="አጥፋ" style={{ fontSize: '0.8rem' }}>አጥፋ</button>
              <button onClick={() => press('0')} disabled={busy}>0</button>
              <button onClick={() => void submit(pin)} aria-label="ክፈት"><Icon name="check" size={22} /></button>
            </div>
          ) : null}

          {biometricReady && !hasPin ? (
            <button className="btn primary" onClick={() => void tryBiometric()}>
              <Icon name="shield" size={17} /> በመሣሪያ ማረጋገጫ ክፈት
            </button>
          ) : null}

          <p className="tiny" style={{ maxWidth: 300 }}>
            መረጃህ በAES-256 ተመስጥሮ በዚህ መሣሪያ ላይ ብቻ ይቀመጣል። ወደ ሰርቨር አይላክም።
          </p>
        </div>
      </div>
    </div>
  );
}
