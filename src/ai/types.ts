/**
 * NUZAZE AI — shared types.
 *
 * AI is optional. Every feature has its own consent flag, every answer carries
 * its provider/status, and nothing leaves the device unless the user has
 * explicitly enabled external processing for that feature.
 */

export type AIFeature = 'chat' | 'journal' | 'exam' | 'bible' | 'report' | 'voice' | 'routine';

export type AIMode = 'offline' | 'hybrid' | 'online';

export type AILanguage = 'am' | 'en';

export interface AISettings {
  enabled: boolean;
  mode: AIMode;
  language: AILanguage;
  /** Per-feature consent. All default to false: AI is opt-in. */
  consents: Record<AIFeature, boolean>;
  /** Explicit consent to send content to a remote backend at all. */
  externalProcessing: boolean;
  externalAcknowledgedAt?: string;
  /** Backend base URL. No API keys are ever placed in the app. */
  remoteEndpoint: string;
}

export const AI_FEATURES: AIFeature[] = ['chat', 'journal', 'exam', 'bible', 'report', 'voice', 'routine'];

export const DEFAULT_AI_SETTINGS: AISettings = {
  enabled: true,
  mode: 'hybrid',
  language: 'am',
  consents: {
    chat: false,
    journal: false,
    exam: false,
    bible: false,
    report: false,
    voice: false,
    routine: false,
  },
  externalProcessing: false,
  remoteEndpoint: '',
};

export type AIProviderKind = 'local' | 'remote' | 'none';

export type AIStatus =
  | 'offline-local'
  | 'local-fallback'
  | 'online'
  | 'consent-required'
  | 'disabled'
  | 'unavailable';

export interface AICitation {
  id?: string;
  label: string;
  kind: string;
  review?: 'pending' | 'approved';
}

export interface AIOutcome<T> {
  ok: boolean;
  feature: AIFeature;
  status: AIStatus;
  provider: AIProviderKind;
  data?: T;
  /** Present when a remote provider answered (plain text). */
  text?: string;
  citations: AICitation[];
  notice?: string;
  reviewNote?: string;
  reason?: 'consent' | 'disabled' | 'not-configured' | 'unsupported' | 'error';
}

export interface LocalResult<T> {
  data: T;
  citations?: AICitation[];
  notice?: string;
  reviewNote?: string;
}

export interface RemoteAnswer {
  text: string;
  citations: Array<{ id: string; label?: string }>;
  notice?: string;
  reviewNote?: string;
}

export interface RemoteRequest {
  feature: AIFeature;
  language: AILanguage;
  text?: string;
  payload?: unknown;
  endpoint: string;
}

export const AI_FEATURE_META: Record<
  AIFeature,
  { name: string; nameEn: string; description: string; route: string; icon: string }
> = {
  chat: {
    name: 'መንፈሳዊ ውይይት',
    nameEn: 'Spiritual Companion',
    description: 'ስለ ኦርቶዶክስ ትምህርት፣ ጸሎትና ንስሐ በተመረጠ መዝገብ ላይ የተመሠረተ ውይይት።',
    route: '/assistant',
    icon: 'assistant',
  },
  journal: {
    name: 'የመንፈሳዊ ማስታወሻ ትንተና',
    nameEn: 'Journal Analyzer',
    description: 'የመረጥካቸውን ማስታወሻዎች ብቻ በመመልከት ተደጋጋሚ ገጽታዎችን ያሳያል።',
    route: '/ai/journal',
    icon: 'note',
  },
  exam: {
    name: 'ብልህ የኑዛዜ ዝግጅት',
    nameEn: 'Adaptive Confession Assistant',
    description: 'በምርመራ ጊዜ አማራጭ፣ ገለልተኛ የማብራሪያ ጥያቄዎችን ያቀርባል።',
    route: '/exam',
    icon: 'searchHeart',
  },
  bible: {
    name: 'መጽሐፍ ቅዱስን በጥልቀት ማጥናት',
    nameEn: 'Bible Study Assistant',
    description: 'የተመረጠ ምዕራፍ ዙሪያ የተመዘገበ አውድና የአንጸባራቂ ጥያቄዎች።',
    route: '/ai/bible',
    icon: 'book',
  },
  report: {
    name: 'የኑዛዜ ሪፖርት ዝግጅት',
    nameEn: 'Confession Preparation Assistant',
    description: 'የመረጥካቸውን ምላሾች ወደ ተደራጀ፣ በአንተ የሚታረም ሰነድ ይለውጣል።',
    route: '/ai/report',
    icon: 'records',
  },
  voice: {
    name: 'በድምፅ መንፈሳዊ ውይይት',
    nameEn: 'Voice Spiritual Assistant',
    description: 'የመሣሪያህ ድምፅ ድጋፍ ካለው በአማርኛ ተናግረህ መጠየቅ።',
    route: '/ai/voice',
    icon: 'mic',
  },
  routine: {
    name: 'መንፈሳዊ የሕይወት እቅድ',
    nameEn: 'Spiritual Routine Generator',
    description: 'ካለህ ጊዜና ፍላጎት አንሶ ቀላል፣ የሚታረም የዕለት እቅድ።',
    route: '/ai/routine',
    icon: 'calendar',
  },
};

export const AI_STATUS_LABEL: Record<AIStatus, string> = {
  'offline-local': 'የመሣሪያ ውስጥ እርዳታ',
  'local-fallback': 'የመሣሪያ ውስጥ አማራጭ',
  online: 'የመስመር ላይ AI',
  'consent-required': 'ፈቃድ ያስፈልጋል',
  disabled: 'NUZAZE AI ጠፍቷል',
  unavailable: 'አገልግሎቱ አልተገኘም',
};

export const AI_STATUS_LABEL_EN: Record<AIStatus, string> = {
  'offline-local': 'On-device assistance',
  'local-fallback': 'On-device fallback',
  online: 'Online AI',
  'consent-required': 'Consent required',
  disabled: 'NUZAZE AI is off',
  unavailable: 'Service unavailable',
};
