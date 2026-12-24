export type FingerId =
  | 'LP'
  | 'LR'
  | 'LM'
  | 'LI'
  | 'LT'
  | 'RT'
  | 'RI'
  | 'RM'
  | 'RR'
  | 'RP';

export type KeyboardPreset = 'keyball61' | 'split-3x6' | 'split-3x5' | 'split-4x6' | 'ortho';

export type SpaceThumb = 'right' | 'left';

export type SoundProfile = 'thock' | 'clicky' | 'soft' | 'off';

export type ErrorMode = 'flow' | 'must-backspace' | 'stop-on-error';

export type VietnameseMode = 'telex' | 'ime';

export type ThemeMode = 'dark' | 'light';

export type LessonMode = 'standard' | 'code' | 'vietnamese';

export type CharStatus = 'correct' | 'corrected' | 'error' | 'indent' | null;

export type ViWordResult = 'ok' | 'corrected' | 'err' | null;

export type ActiveRoute = 'curriculum' | 'practice' | 'stats' | 'arena';

export type HandSide = 'left' | 'right';

export interface KeyDefinition {
  id: string;
  label: string;
  shiftLabel?: string;
  char?: string; // lowercase/unshifted output char
  shiftChar?: string; // shifted output char
  finger: FingerId;
  hand: HandSide;
  col: number; // logical column inside its half (0..5)
  row: 'num' | 'top' | 'home' | 'bottom' | 'thumb';
  homing?: boolean;
  isOuter?: boolean; // 6th outer column (hidden in split-3x5)
  isNumRow?: boolean; // hidden in split-3x5 and split-3x6
  width?: number; // multiplier relative to 1u
  special?: 'tab' | 'ctrl' | 'shift' | 'bksp' | 'enter' | 'space' | 'sym' | 'esc';
  symbolLayerLabel?: string; // hint shown on Sym layer
}

export interface FingerInfo {
  id: FingerId;
  label: string;
  shortLabel: string;
  hand: HandSide;
  homeKey: string;
  colorVar: string;
}

export interface TargetKeyHint {
  keyId: string | null;
  displayLabel: string;
  finger: FingerId | null;
  hand: HandSide | null;
  needsShift: boolean;
  shiftKeyId: string | null;
  shiftFinger: FingerId | null;
  needsSymLayer: boolean;
  symKeyId: string | null;
  symNote?: string;
  baseChar: string;
}

export interface Lesson {
  id: string;
  sectionId: string;
  index: number; // 1-based position in the curriculum
  title: string;
  subtitle: string;
  newKeys: string[]; // lowercase keys introduced in this lesson ('shift' for capitals)
  targetWpm: number;
  minAccuracy: number;
  mode: LessonMode;
  tips: string;
  text: string;
  language?: string; // for code snippets
  isReview?: boolean;
  isCustomDrill?: boolean;
}

export interface CurriculumSection {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  keyGroup: string;
  mode: LessonMode;
}

export interface KeyStats {
  hits: number;
  errors: number;
  totalLatencyMs: number;
  latencySamples: number;
}

export interface LessonProgress {
  lessonId: string;
  bestWpm: number;
  bestAccuracy: number;
  bestStars: number; // 0..5
  attempts: number;
  completedAt: string;
}

export interface SessionRecord {
  id: string;
  lessonId: string;
  title: string;
  mode: LessonMode;
  wpm: number;
  rawWpm: number;
  accuracy: number;
  errors: number;
  charsTyped: number;
  durationSec: number;
  stars: number;
  timestamp: string;
  isCustomDrill?: boolean;
}

export interface UserProgress {
  version: 1;
  lessons: Record<string, LessonProgress>;
  sessions: SessionRecord[];
  keyStats: Record<string, KeyStats>;
  practiceDates: string[]; // YYYY-MM-DD local dates
  totalPracticeSeconds: number;
}

export interface UserSettings {
  version: 1;
  preset: KeyboardPreset;
  spaceThumb: SpaceThumb;
  emulateColemakFromQwerty: boolean;
  vietnameseMode: VietnameseMode;
  errorMode: ErrorMode;
  soundProfile: SoundProfile;
  soundVolume: number; // 0..1
  theme: ThemeMode;
  showKeyboard: boolean;
  showFingerColors: boolean;
  showHandGuide: boolean;
  showTips: boolean;
}
