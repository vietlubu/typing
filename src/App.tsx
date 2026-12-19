import { useCallback, useEffect, useState } from 'react';
import { CurriculumView } from './components/CurriculumView';
import { PracticeLabView } from './components/PracticeLabView';
import { SettingsModal } from './components/SettingsModal';
import { StatsView } from './components/StatsView';
import { TopNav } from './components/TopNav';
import { TypingArena } from './components/TypingArena';
import { getNextLesson } from './data/curriculum';
import { generateDrillLesson, type DrillOptions } from './engine/drillGenerator';
import { playKeySound, unlockAudio } from './engine/sound';
import {
  createEmptyProgress,
  loadProgress,
  loadSettings,
  mergeSessionProgress,
  saveProgress,
  saveSettings,
} from './engine/storage';
import type {
  ActiveRoute,
  KeyStats,
  Lesson,
  SessionRecord,
  SoundProfile,
  UserProgress,
  UserSettings,
} from './types';

const SOUND_CYCLE: SoundProfile[] = ['thock', 'clicky', 'soft', 'off'];

export default function App() {
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());
  const [route, setRoute] = useState<ActiveRoute>('curriculum');
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [lastDrillOptions, setLastDrillOptions] = useState<DrillOptions | null>(null);
  const [returnRoute, setReturnRoute] = useState<'curriculum' | 'practice'>('curriculum');
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Sync theme attribute to <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
  }, [settings.theme]);

  // Persist settings
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  // Persist progress
  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  // Pre-unlock Web Audio on user gesture while sound is enabled
  useEffect(() => {
    if (settings.soundProfile === 'off') return;
    const handleUnlock = () => {
      unlockAudio();
    };
    window.addEventListener('pointerdown', handleUnlock, { passive: true });
    window.addEventListener('keydown', handleUnlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleUnlock);
      window.removeEventListener('keydown', handleUnlock);
    };
  }, [settings.soundProfile]);

  const handleUpdateSettings = useCallback((patch: Partial<UserSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleToggleTheme = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }, []);

  const handleCycleSound = useCallback(() => {
    const idx = SOUND_CYCLE.indexOf(settings.soundProfile);
    const next = SOUND_CYCLE[(idx + 1) % SOUND_CYCLE.length];
    setSettings((prev) => ({ ...prev, soundProfile: next }));
    if (next !== 'off') {
      playKeySound(next, settings.soundVolume);
    }
  }, [settings.soundProfile, settings.soundVolume]);

  const handleStartLesson = useCallback((lesson: Lesson) => {
    setActiveLesson(lesson);
    setLastDrillOptions(null);
    setReturnRoute('curriculum');
    setRoute('arena');
  }, []);

  const handleStartDrill = useCallback((lesson: Lesson, options: DrillOptions) => {
    setActiveLesson(lesson);
    setLastDrillOptions(options);
    setReturnRoute('practice');
    setRoute('arena');
  }, []);

  const handleCompleteSession = useCallback(
    (
      session: SessionRecord,
      sessionKeyStats: Record<string, KeyStats>,
      isCurriculumLesson: boolean,
    ) => {
      setProgress((prev) =>
        mergeSessionProgress(prev, session, sessionKeyStats, isCurriculumLesson),
      );
    },
    [],
  );

  const handleNextLesson = useCallback(() => {
    if (!activeLesson) return;
    if (activeLesson.isCustomDrill && lastDrillOptions) {
      const nextDrill = generateDrillLesson({
        ...lastDrillOptions,
        keyStats: progress.keyStats,
      });
      setActiveLesson(nextDrill);
      return;
    }
    const next = getNextLesson(activeLesson.id);
    if (next) {
      setActiveLesson(next);
    } else {
      setRoute(returnRoute);
    }
  }, [activeLesson, lastDrillOptions, progress.keyStats, returnRoute]);

  const handlePracticeWeak = useCallback(
    (keys: string[]) => {
      const opts: DrillOptions = {
        type: 'weak-keys',
        wordCount: 28,
        targetKeys: keys,
        keyStats: progress.keyStats,
      };
      const drill = generateDrillLesson(opts);
      setActiveLesson(drill);
      setLastDrillOptions(opts);
      setReturnRoute('practice');
      setRoute('arena');
    },
    [progress.keyStats],
  );

  const handleImport = useCallback(
    (importedProgress: UserProgress, importedSettings?: UserSettings) => {
      setProgress(importedProgress);
      if (importedSettings) setSettings(importedSettings);
    },
    [],
  );

  const handleReset = useCallback(() => {
    setProgress(createEmptyProgress());
  }, []);

  const hasNext = activeLesson
    ? activeLesson.isCustomDrill
      ? Boolean(lastDrillOptions)
      : Boolean(getNextLesson(activeLesson.id))
    : false;

  return (
    <div className="app-shell">
      <TopNav
        activeRoute={route}
        settings={settings}
        onNavigate={(nextRoute) => {
          setRoute(nextRoute);
        }}
        onToggleTheme={handleToggleTheme}
        onCycleSound={handleCycleSound}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {route === 'curriculum' && (
          <CurriculumView progress={progress} onStartLesson={handleStartLesson} />
        )}

        {route === 'practice' && (
          <PracticeLabView
            progress={progress}
            settings={settings}
            onStartDrill={handleStartDrill}
            onUpdateSettings={handleUpdateSettings}
          />
        )}

        {route === 'stats' && (
          <StatsView
            progress={progress}
            settings={settings}
            onImport={handleImport}
            onReset={handleReset}
          />
        )}

        {route === 'arena' && activeLesson && (
          <TypingArena
            lesson={activeLesson}
            settings={settings}
            hasNextLesson={hasNext}
            onUpdateSettings={handleUpdateSettings}
            onCompleteSession={handleCompleteSession}
            onNextLesson={handleNextLesson}
            onPracticeWeak={handlePracticeWeak}
            onBack={() => setRoute(returnRoute)}
          />
        )}
      </main>

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          onUpdate={handleUpdateSettings}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}
