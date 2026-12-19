import type {
  KeyStats,
  SessionRecord,
  UserProgress,
  UserSettings,
} from '../types';

export const PROGRESS_STORAGE_KEY = 'splitdh_progress_v1';
export const SETTINGS_STORAGE_KEY = 'splitdh_settings_v3';
const LEGACY_V2_SETTINGS_KEY = 'splitdh_settings_v2';
const LEGACY_SETTINGS_STORAGE_KEY = 'splitdh_settings_v1';
const MAX_SESSIONS = 200;

export const DEFAULT_SETTINGS: UserSettings = {
  version: 1,
  preset: 'keyball61',
  spaceThumb: 'right',
  emulateColemakFromQwerty: false,
  vietnameseMode: 'telex',
  errorMode: 'flow',
  soundProfile: 'thock',
  soundVolume: 0.65,
  theme: 'dark',
  showKeyboard: true,
  showFingerColors: true,
  showHandGuide: true,
  showTips: true,
};

export function createEmptyProgress(): UserProgress {
  return {
    version: 1,
    lessons: {},
    sessions: [],
    keyStats: {},
    practiceDates: [],
    totalPracticeSeconds: 0,
  };
}

export function getLocalDateString(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function calculateStreak(practiceDates: string[], today = new Date()): number {
  if (practiceDates.length === 0) return 0;
  const dateSet = new Set(practiceDates);
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  // Allow streak to remain active if user practiced today or yesterday
  if (!dateSet.has(getLocalDateString(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!dateSet.has(getLocalDateString(cursor))) return 0;
  }

  let streak = 0;
  while (dateSet.has(getLocalDateString(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserSettings>;
      return {
        ...DEFAULT_SETTINGS,
        ...parsed,
        version: 1,
      };
    }
    // Migrate v2/v1 settings cleanly, defaulting preset to the user's Keyball 61 and real 'flow' Backspace mode
    const legacyRaw =
      localStorage.getItem(LEGACY_V2_SETTINGS_KEY) ??
      localStorage.getItem(LEGACY_SETTINGS_STORAGE_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as Partial<UserSettings>;
      return {
        ...DEFAULT_SETTINGS,
        ...legacy,
        preset: 'keyball61',
        errorMode: 'flow',
        version: 1,
      };
    }
    return DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: UserSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

export function loadProgress(): UserProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return createEmptyProgress();
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    return {
      version: 1,
      lessons: parsed.lessons ?? {},
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions.slice(0, MAX_SESSIONS) : [],
      keyStats: parsed.keyStats ?? {},
      practiceDates: Array.isArray(parsed.practiceDates) ? parsed.practiceDates : [],
      totalPracticeSeconds:
        typeof parsed.totalPracticeSeconds === 'number' ? parsed.totalPracticeSeconds : 0,
    };
  } catch {
    return createEmptyProgress();
  }
}

export function saveProgress(progress: UserProgress): void {
  try {
    localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore storage quota errors
  }
}

export function mergeSessionProgress(
  prev: UserProgress,
  session: SessionRecord,
  sessionKeyStats: Record<string, KeyStats>,
  isCurriculumLesson: boolean,
): UserProgress {
  const nextLessons = { ...prev.lessons };
  if (isCurriculumLesson) {
    const existing = nextLessons[session.lessonId];
    nextLessons[session.lessonId] = {
      lessonId: session.lessonId,
      bestWpm: Math.max(existing?.bestWpm ?? 0, session.wpm),
      bestAccuracy: Math.max(existing?.bestAccuracy ?? 0, session.accuracy),
      bestStars: Math.max(existing?.bestStars ?? 0, session.stars),
      attempts: (existing?.attempts ?? 0) + 1,
      completedAt: session.timestamp,
    };
  }

  const nextKeyStats = { ...prev.keyStats };
  for (const [k, stat] of Object.entries(sessionKeyStats)) {
    const old = nextKeyStats[k] ?? {
      hits: 0,
      errors: 0,
      totalLatencyMs: 0,
      latencySamples: 0,
    };
    nextKeyStats[k] = {
      hits: old.hits + stat.hits,
      errors: old.errors + stat.errors,
      totalLatencyMs: old.totalLatencyMs + stat.totalLatencyMs,
      latencySamples: old.latencySamples + stat.latencySamples,
    };
  }

  const todayStr = getLocalDateString();
  const nextDates = prev.practiceDates.includes(todayStr)
    ? prev.practiceDates
    : [...prev.practiceDates, todayStr];

  return {
    version: 1,
    lessons: nextLessons,
    sessions: [session, ...prev.sessions].slice(0, MAX_SESSIONS),
    keyStats: nextKeyStats,
    practiceDates: nextDates,
    totalPracticeSeconds: prev.totalPracticeSeconds + Math.round(session.durationSec),
  };
}

export function exportProgressJson(progress: UserProgress, settings: UserSettings): string {
  return JSON.stringify(
    {
      app: 'SplitDH',
      exportedAt: new Date().toISOString(),
      progress,
      settings,
    },
    null,
    2,
  );
}

export function parseImportedProgress(rawJson: string): {
  progress: UserProgress;
  settings?: UserSettings;
} | null {
  try {
    const parsed = JSON.parse(rawJson) as {
      progress?: Partial<UserProgress>;
      settings?: Partial<UserSettings>;
      lessons?: UserProgress['lessons'];
    };
    const p = parsed.progress ?? (parsed.lessons ? (parsed as Partial<UserProgress>) : null);
    if (!p || typeof p !== 'object') return null;

    const progress: UserProgress = {
      version: 1,
      lessons: p.lessons && typeof p.lessons === 'object' ? p.lessons : {},
      sessions: Array.isArray(p.sessions) ? p.sessions.slice(0, MAX_SESSIONS) : [],
      keyStats: p.keyStats && typeof p.keyStats === 'object' ? p.keyStats : {},
      practiceDates: Array.isArray(p.practiceDates) ? p.practiceDates : [],
      totalPracticeSeconds:
        typeof p.totalPracticeSeconds === 'number' ? p.totalPracticeSeconds : 0,
    };

    const settings = parsed.settings
      ? { ...DEFAULT_SETTINGS, ...parsed.settings, version: 1 as const }
      : undefined;

    return { progress, settings };
  } catch {
    return null;
  }
}
