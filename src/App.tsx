import { useEffect, useRef } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { LogoMark } from './components/Icon';
import { OnboardingScreen } from './screens/Onboarding';
import { LockScreen } from './screens/Lock';
import { HomeScreen } from './screens/Home';
import { ExamModesScreen } from './screens/ExamModes';
import { ExamRunnerScreen } from './screens/ExamRunner';
import { ExamResultScreen } from './screens/ExamResult';
import { LibraryScreen } from './screens/Library';
import { PlannerScreen } from './screens/Planner';
import { RecordsScreen } from './screens/Records';
import { JournalScreen } from './screens/Journal';
import { AssistantScreen } from './screens/Assistant';
import { SettingsScreen } from './screens/Settings';
import { AiHubScreen } from './screens/ai/AiHub';
import { AiPrivacyScreen } from './screens/ai/AiPrivacy';
import { AiKnowledgeScreen } from './screens/ai/AiKnowledge';
import { JournalAnalyzerScreen } from './screens/ai/JournalAnalyzer';
import { BibleStudyScreen } from './screens/ai/BibleStudy';
import { ReportDraftScreen } from './screens/ai/ReportDraft';
import { VoiceScreen } from './screens/ai/Voice';
import { RoutineScreen } from './screens/ai/Routine';
import { useApp } from './state/appStore';
import { publishWidgetProjection } from './lib/widgetBridge';
import { listRecords } from './lib/vault';
import { scheduleLocalReminders } from './lib/reminders';
import type { Reminder } from './types/planner';

export default function App() {
  const booted = useApp((state) => state.booted);
  const onboarded = useApp((state) => state.onboarded);
  const locked = useApp((state) => state.locked);
  const toast = useApp((state) => state.toast);
  const settings = useApp((state) => state.settings);
  const boot = useApp((state) => state.boot);
  const lock = useApp((state) => state.lock);
  const registerActivity = useApp((state) => state.registerActivity);
  const dataVersion = useApp((state) => state.dataVersion);
  const location = useLocation();
  const navigate = useNavigate();
  const bootedRef = useRef(false);

  useEffect(() => {
    const onToast = (event: Event) => {
      const message = (event as CustomEvent<string>).detail;
      if (typeof message === 'string') useApp.getState().showToast(message);
    };
    window.addEventListener('nuzaze:toast', onToast);
    return () => window.removeEventListener('nuzaze:toast', onToast);
  }, []);

  // Native shell: lock the vault as soon as the app is backgrounded.
  useEffect(() => {
    const capacitor = (window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
    if (!capacitor?.isNativePlatform?.()) return;
    let remove: (() => void) | undefined;
    void (async () => {
      try {
        const { App: NativeApp } = await import('@capacitor/app');
        const handle = await NativeApp.addListener('pause', () => useApp.getState().lock());
        remove = () => void handle.remove();
      } catch {
        /* web build */
      }
    })();
    return () => remove?.();
  }, []);

  useEffect(() => {
    if (bootedRef.current) return;
    bootedRef.current = true;
    void boot();
  }, [boot]);

  // Apply theme + font scale
  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
    document.documentElement.style.fontSize = `${16 * (settings.fontScale || 1)}px`;
  }, [settings.theme, settings.fontScale]);

  // Auto-lock after inactivity
  useEffect(() => {
    if (locked || !onboarded) return;
    const minutes = settings.autoLockMinutes;
    if (!minutes || minutes <= 0) return;
    const limit = minutes * 60_000;
    const events: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'touchstart', 'scroll'];
    const onActivity = () => registerActivity();
    events.forEach((event) => window.addEventListener(event, onActivity, { passive: true }));
    const timer = window.setInterval(() => {
      const last = useApp.getState().lastActivity;
      if (Date.now() - last > limit) {
        lock();
        navigate('/');
      }
    }, 15_000);
    const onHidden = () => {
      if (document.visibilityState === 'hidden') registerActivity();
    };
    document.addEventListener('visibilitychange', onHidden);
    return () => {
      events.forEach((event) => window.removeEventListener(event, onActivity));
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onHidden);
    };
  }, [locked, onboarded, settings.autoLockMinutes, registerActivity, lock, navigate]);

  // Keep local reminders armed for the whole session, not only while the planner tab is open.
  useEffect(() => {
    if (locked || !settings.remindersEnabled) return;
    void (async () => {
      try {
        scheduleLocalReminders(await listRecords<Reminder>('reminders'));
      } catch {
        /* reminders are best-effort */
      }
    })();
  }, [locked, dataVersion, settings.remindersEnabled]);

  // Publish the non-sensitive Android widget projection (no-op in a normal browser).
  useEffect(() => {
    void publishWidgetProjection(locked);
    const timer = window.setInterval(() => void publishWidgetProjection(useApp.getState().locked), 60_000);
    return () => window.clearInterval(timer);
  }, [locked, dataVersion]);

  // Scroll to top on navigation
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  if (!booted) {
    return (
      <div className="lock-screen" style={{ background: 'var(--bg)' }}>
        <div
          style={{
            width: 84,
            height: 84,
            borderRadius: 24,
            display: 'grid',
            placeItems: 'center',
            background: 'linear-gradient(160deg, var(--brand), rgba(0,0,0,0.45))',
            boxShadow: 'var(--shadow-md)',
          }}
        >
          <LogoMark size={46} />
        </div>
        <div>
          <h1 style={{ letterSpacing: '0.06em' }}>ኑዛዜ</h1>
          <p className="muted">የንስሐና የመንፈሳዊ ሕይወት ዝግጅት</p>
        </div>
        <p className="tiny">በመጫን ላይ…</p>
      </div>
    );
  }

  if (!onboarded) return <OnboardingScreen />;
  if (locked) return <LockScreen />;

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomeScreen />} />
        <Route path="/exam" element={<ExamModesScreen />} />
        <Route path="/exam/session/:id" element={<ExamRunnerScreen />} />
        <Route path="/exam/result/:id" element={<ExamResultScreen />} />
        <Route path="/library" element={<LibraryScreen />} />
        <Route path="/plan" element={<PlannerScreen />} />
        <Route path="/records" element={<RecordsScreen />} />
        <Route path="/journal" element={<JournalScreen />} />
        <Route path="/assistant" element={<AssistantScreen />} />
        <Route path="/ai" element={<AiHubScreen />} />
        <Route path="/ai/privacy" element={<AiPrivacyScreen />} />
        <Route path="/ai/knowledge" element={<AiKnowledgeScreen />} />
        <Route path="/ai/journal" element={<JournalAnalyzerScreen />} />
        <Route path="/ai/bible" element={<BibleStudyScreen />} />
        <Route path="/ai/report" element={<ReportDraftScreen />} />
        <Route path="/ai/voice" element={<VoiceScreen />} />
        <Route path="/ai/routine" element={<RoutineScreen />} />
        <Route path="/settings" element={<SettingsScreen />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {toast ? <div className="toast" role="status">{toast}</div> : null}
    </Layout>
  );
}
