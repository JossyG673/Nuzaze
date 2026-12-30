import { create } from 'zustand';
import { DEFAULT_AI_SETTINGS, type AISettings } from '../ai/types';
import {
  deleteAllUserData,
  initializeVault,
  lockVault,
  putRecord,
  listRecords,
  unlockWithDeviceKey,
  unlockWithPin,
  vaultStatus,
  type VaultStatus,
} from '../lib/vault';

export type ThemeId = 'parchment' | 'golden-cross' | 'burgundy' | 'olive' | 'ivory';

export const THEMES: Array<{ id: ThemeId; name: string; blurb: string; swatch: string[] }> = [
  { id: 'parchment', name: 'የብራና ጥበብ', blurb: 'የጥንት ብራና ዓይነት ሙቅ ነጭ', swatch: ['#f4ecdc', '#5a1a2b', '#a9822c'] },
  { id: 'golden-cross', name: 'ወርቃማ መስቀል', blurb: 'ወርቃማ ድምቀት ያለው ብሩህ ገጽታ', swatch: ['#fbf3e0', '#7a4a12', '#b8892a'] },
  { id: 'burgundy', name: 'ጥልቅ ቡርጋንዲ', blurb: 'የሌሊት ጸሎት ጨለማ ገጽታ', swatch: ['#22070f', '#d9b45b', '#33101c'] },
  { id: 'olive', name: 'የወይራ ቅጠል', blurb: 'የወይራ ቅጠል ለስላሳ አረንጓዴ', swatch: ['#eef0e3', '#3c4a2a', '#8d7c2e'] },
  { id: 'ivory', name: 'ቀላል ነጭ', blurb: 'ንጹሕና ቀላል ገጽታ', swatch: ['#fafaf6', '#3c3a33', '#9c8656'] },
];

export type WidgetId =
  | 'greeting' | 'dates' | 'church' | 'reflection' | 'quick' | 'prayer'
  | 'bible' | 'goals' | 'reminders' | 'recent' | 'growth';

export interface WidgetConfig {
  id: WidgetId;
  enabled: boolean;
}

export const WIDGET_LABELS: Record<WidgetId, string> = {
  greeting: 'የግል ሰላምታ',
  dates: 'የኢትዮጵያና የግሪጎሪያን ቀን',
  church: 'የቤተክርስቲያን ዘመን',
  reflection: 'የዕለቱ አንጸባራቂ',
  quick: 'ፈጣን መዳረሻ',
  prayer: 'የዕለቱ የጸሎት እቅድ',
  bible: 'የመጽሐፍ ቅዱስ ንባብ',
  goals: 'የመንፈሳዊ ግቦች',
  reminders: 'የሚመጡ ማስታወሻዎች',
  recent: 'የቅርብ ጊዜ ምርመራዎች',
  growth: 'የመንፈሳዊ እድገት ማጠቃለያ',
};

export const DEFAULT_WIDGETS: WidgetConfig[] = [
  { id: 'greeting', enabled: true },
  { id: 'dates', enabled: true },
  { id: 'church', enabled: true },
  { id: 'reflection', enabled: true },
  { id: 'quick', enabled: true },
  { id: 'prayer', enabled: true },
  { id: 'bible', enabled: true },
  { id: 'goals', enabled: true },
  { id: 'reminders', enabled: true },
  { id: 'recent', enabled: true },
  { id: 'growth', enabled: false },
];

export interface Settings {
  displayName: string;
  theme: ThemeId;
  amharicNumerals: boolean;
  autoLockMinutes: number;
  remindersEnabled: boolean;
  dailyReminderTime: string;
  showGregorian: boolean;
  widgets: WidgetConfig[];
  cloudAssistantConsent: boolean;
  assistantRecordConsent: boolean;
  fontScale: number;
  ai: AISettings;
  lastBackupAt?: string;
}

export const DEFAULT_SETTINGS: Settings = {
  displayName: '',
  theme: 'parchment',
  amharicNumerals: true,
  autoLockMinutes: 5,
  remindersEnabled: true,
  dailyReminderTime: '06:30',
  showGregorian: true,
  widgets: DEFAULT_WIDGETS,
  cloudAssistantConsent: false,
  assistantRecordConsent: false,
  fontScale: 1,
  ai: DEFAULT_AI_SETTINGS,
};

function mergeSettings(stored: Partial<Settings> | undefined): Settings {
  if (!stored) return { ...DEFAULT_SETTINGS, widgets: DEFAULT_WIDGETS, ai: DEFAULT_AI_SETTINGS };
  return {
    ...DEFAULT_SETTINGS,
    ...stored,
    widgets: stored.widgets?.length ? stored.widgets : DEFAULT_WIDGETS,
    ai: {
      ...DEFAULT_AI_SETTINGS,
      ...(stored.ai ?? {}),
      consents: { ...DEFAULT_AI_SETTINGS.consents, ...(stored.ai?.consents ?? {}) },
    },
  };
}

type LocalPrefs = {
  theme: ThemeId;
  onboarded: boolean;
  hasPin: boolean;
};

const LOCAL_KEY = 'nuzaze.prefs';

function readLocalPrefs(): LocalPrefs {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalPrefs>;
      return {
        theme: (parsed.theme as ThemeId) ?? 'parchment',
        onboarded: Boolean(parsed.onboarded),
        hasPin: Boolean(parsed.hasPin),
      };
    }
  } catch {
    /* ignore */
  }
  return { theme: 'parchment', onboarded: false, hasPin: false };
}

function writeLocalPrefs(prefs: LocalPrefs) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(prefs));
  } catch {
    /* storage may be blocked in preview iframes */
  }
}

function applyTheme(theme: ThemeId) {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = theme;
    const dark = theme === 'burgundy';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#22070f' : '#5A1A2B');
  }
}

const SETTINGS_RECORD_ID = 'preferences';

interface AppState {
  booted: boolean;
  vault: VaultStatus;
  settings: Settings;
  locked: boolean;
  onboarded: boolean;
  lastActivity: number;
  dataVersion: number;
  toast?: string;
  boot: () => Promise<void>;
  completeOnboarding: (options: { displayName: string; pin?: string; deviceKeyOnly?: boolean }) => Promise<void>;
  unlock: (pin: string) => Promise<boolean>;
  unlockWithDevice: () => Promise<boolean>;
  lock: () => void;
  registerActivity: () => void;
  updateSettings: (patch: Partial<Settings>) => Promise<void>;
  setTheme: (theme: ThemeId) => Promise<void>;
  showToast: (message: string) => void;
  clearToast: () => void;
  bumpData: () => void;
  startFreshAfterWipe: () => Promise<void>;
  hasPin: boolean;
}

export const useApp = create<AppState>((set, get) => ({
  booted: false,
  vault: {
    initialized: false,
    hasPin: false,
    unlocked: false,
    degraded: false,
    memoryFallback: false,
  },
  settings: DEFAULT_SETTINGS,
  locked: true,
  onboarded: readLocalPrefs().onboarded,
  lastActivity: Date.now(),
  dataVersion: 0,
  hasPin: readLocalPrefs().hasPin,

  boot: async () => {
    const prefs = readLocalPrefs();
    applyTheme(prefs.theme);
    const status = await vaultStatus();
    let settings = { ...DEFAULT_SETTINGS, theme: prefs.theme };
    if (status.initialized && status.memoryFallback === false) {
      // Settings live in the encrypted store, so they load only after unlock.
      settings = { ...settings, theme: prefs.theme };
    }
    set({
      booted: true,
      vault: status,
      locked: status.initialized,
      onboarded: prefs.onboarded && status.initialized,
      settings,
      hasPin: status.hasPin,
    });
  },

  completeOnboarding: async ({ displayName, pin, deviceKeyOnly }) => {
    await initializeVault({ pin, deviceKeyOnly });
    const prefs = readLocalPrefs();
    writeLocalPrefs({ ...prefs, onboarded: true, hasPin: Boolean(pin) });
    const settings: Settings = { ...get().settings, displayName };
    await putRecord('settings', { id: SETTINGS_RECORD_ID, ...settings });
    applyTheme(settings.theme);
    set({
      settings,
      onboarded: true,
      locked: false,
      hasPin: Boolean(pin),
      vault: { ...get().vault, initialized: true, unlocked: true, hasPin: Boolean(pin) },
    });
  },

  unlock: async (pin) => {
    const ok = await unlockWithPin(pin);
    if (!ok) return false;
    const settingsRecords = await listRecords<{ id: string } & Settings>('settings');
    const stored = settingsRecords.find((record) => record.id === SETTINGS_RECORD_ID);
    const settings = stored
      ? mergeSettings(stored)
      : get().settings;
    applyTheme(settings.theme);
    set({ locked: false, settings, vault: { ...get().vault, unlocked: true }, lastActivity: Date.now() });
    return true;
  },

  unlockWithDevice: async () => {
    const ok = await unlockWithDeviceKey();
    if (!ok) return false;
    const settingsRecords = await listRecords<{ id: string } & Settings>('settings');
    const stored = settingsRecords.find((record) => record.id === SETTINGS_RECORD_ID);
    const settings = stored
      ? mergeSettings(stored)
      : get().settings;
    applyTheme(settings.theme);
    set({ locked: false, settings, vault: { ...get().vault, unlocked: true }, lastActivity: Date.now() });
    return true;
  },

  lock: () => {
    lockVault();
    set({ locked: true, vault: { ...get().vault, unlocked: false } });
  },

  registerActivity: () => set({ lastActivity: Date.now() }),

  updateSettings: async (patch) => {
    const settings = { ...get().settings, ...patch };
    set({ settings });
    if (patch.theme) applyTheme(patch.theme);
    if (!get().locked) {
      await putRecord('settings', { id: SETTINGS_RECORD_ID, ...settings });
    }
  },

  setTheme: async (theme) => {
    const prefs = readLocalPrefs();
    writeLocalPrefs({ ...prefs, theme });
    applyTheme(theme);
    await get().updateSettings({ theme });
  },

  showToast: (message) => {
    set({ toast: message });
    window.setTimeout(() => {
      if (get().toast === message) set({ toast: undefined });
    }, 2600);
  },

  clearToast: () => set({ toast: undefined }),

  bumpData: () => set({ dataVersion: get().dataVersion + 1 }),

  startFreshAfterWipe: async () => {
    await deleteAllUserData();
    const prefs = readLocalPrefs();
    writeLocalPrefs({ ...prefs, onboarded: false, hasPin: false });
    set({
      onboarded: false,
      locked: true,
      settings: DEFAULT_SETTINGS,
      vault: { initialized: false, hasPin: false, unlocked: false, degraded: false, memoryFallback: false },
      hasPin: false,
    });
  },
}));

export { SETTINGS_RECORD_ID, applyTheme };

export const useSettings = () => useApp((state) => state.settings);
export { mergeSettings };
