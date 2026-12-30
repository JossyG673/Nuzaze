/** NUZAZE — stored entity shapes (planner, journal, records). */

export type ActivityKind = 'prayer' | 'reading' | 'reflection' | 'exam' | 'church' | 'kindness' | 'other';

export const ACTIVITY_KINDS: Array<{ id: ActivityKind; label: string }> = [
  { id: 'prayer', label: 'የግል ጸሎት' },
  { id: 'reading', label: 'የመጽሐፍ ቅዱስ ንባብ' },
  { id: 'reflection', label: 'መንፈሳዊ አንጸባራቂ' },
  { id: 'exam', label: 'የራስ ምርመራ' },
  { id: 'church', label: 'የቤተክርስቲያን ተግባር' },
  { id: 'kindness', label: 'የቸርነት ተግባር' },
  { id: 'other', label: 'ሌላ' },
];

export interface Activity {
  id: string;
  title: string;
  kind: ActivityKind;
  date: string; // YYYY-MM-DD (Gregorian, local)
  time?: string; // HH:MM
  done: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Goal {
  id: string;
  title: string;
  virtue: string;
  target: number;
  progress: number;
  unit: 'days' | 'times';
  active: boolean;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Reminder {
  id: string;
  title: string;
  time: string; // HH:MM
  frequency: 'daily' | 'weekly';
  days?: number[]; // 0=Sunday
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WeeklyPlan {
  id: string;
  weekStart: string;
  focus: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface JournalEntry {
  id: string;
  date: string;
  text: string;
  gratitude?: string;
  prompt?: string;
  mood?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PriestNote {
  id: string;
  question: string;
  context?: string;
  status: 'open' | 'asked';
  createdAt: string;
  updatedAt: string;
}

export interface ChecklistState {
  id: string;
  sessionId?: string;
  items: Array<{ id: string; label: string; done: boolean }>;
  createdAt: string;
  updatedAt: string;
}

export interface AfterConfessionEntry {
  id: string;
  date: string;
  reflection: string;
  guidance: string;
  commitments: string;
  followUp: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReconciliationStep {
  id: string;
  person: string;
  situation: string;
  step: string;
  status: 'todo' | 'doing' | 'done';
  safetyChecked: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Bookmark {
  id: string;
  book: string;
  chapter: number;
  verse?: number;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BibleNote {
  id: string;
  book: string;
  chapter: number;
  verse?: number;
  text: string;
  createdAt: string;
  updatedAt: string;
}

export interface BibleImport {
  id: string;
  name: string;
  source: string;
  bookCount: number;
  charCount: number;
  /** Optional raw text/JSON kept locally so imported chapters can be read. */
  content?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  time?: string;
  kind: 'personal' | 'church';
  note?: string;
  createdAt: string;
  updatedAt: string;
}
