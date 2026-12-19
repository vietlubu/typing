import { useEffect, useRef, useState, type MouseEvent } from 'react';
import {
  BarChart3,
  BookOpen,
  Compass,
  Keyboard,
  Moon,
  Settings,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { KEYBOARD_PRESETS } from '../data/keyboardLayout';
import type { ActiveRoute, UserSettings } from '../types';

interface TopNavProps {
  activeRoute: ActiveRoute;
  settings: UserSettings;
  onNavigate: (route: ActiveRoute) => void;
  onToggleTheme: () => void;
  onCycleSound: () => void;
  onOpenSettings: () => void;
}

const SOUND_LABELS: Record<UserSettings['soundProfile'], string> = {
  thock: 'Thock',
  clicky: 'Clicky',
  soft: 'Soft',
  off: 'Tắt',
};

export function TopNav({
  activeRoute,
  settings,
  onNavigate,
  onToggleTheme,
  onCycleSound,
  onOpenSettings,
}: TopNavProps) {
  const navTab = activeRoute === 'arena' ? 'curriculum' : activeRoute;
  const presetShort = KEYBOARD_PRESETS[settings.preset].shortLabel;
  const [showSoundFeedback, setShowSoundFeedback] = useState(false);
  const [soundFeedbackKey, setSoundFeedbackKey] = useState(0);
  const soundTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (soundTimerRef.current !== null) {
        window.clearTimeout(soundTimerRef.current);
      }
    };
  }, []);

  const handleSoundClick = (e: MouseEvent<HTMLButtonElement>) => {
    onCycleSound();
    setShowSoundFeedback(true);
    setSoundFeedbackKey((k) => k + 1);
    if (soundTimerRef.current !== null) {
      window.clearTimeout(soundTimerRef.current);
    }
    soundTimerRef.current = window.setTimeout(() => {
      setShowSoundFeedback(false);
      soundTimerRef.current = null;
    }, 1650);
    e.currentTarget.blur();
  };

  return (
    <header className="top-nav">
      <div className="top-nav-inner">
        <button
          type="button"
          className="brand-btn"
          onClick={() => onNavigate('curriculum')}
          aria-label="Về trang lộ trình SplitDH"
        >
          <span className="brand-mark" aria-hidden="true">
            <Keyboard size={17} strokeWidth={2.2} />
          </span>
          <span className="brand-name">SplitDH</span>
          <span className="brand-badge">Colemak-DH · Matrix</span>
        </button>

        <nav className="nav-tabs" aria-label="Điều hướng chính">
          <button
            type="button"
            className={`nav-tab ${navTab === 'curriculum' ? 'active' : ''}`}
            onClick={() => onNavigate('curriculum')}
          >
            <BookOpen size={15} />
            <span>Lộ trình</span>
          </button>
          <button
            type="button"
            className={`nav-tab ${navTab === 'practice' ? 'active' : ''}`}
            onClick={() => onNavigate('practice')}
          >
            <Compass size={15} />
            <span>Phòng luyện</span>
          </button>
          <button
            type="button"
            className={`nav-tab ${navTab === 'stats' ? 'active' : ''}`}
            onClick={() => onNavigate('stats')}
          >
            <BarChart3 size={15} />
            <span>Thống kê</span>
          </button>
        </nav>

        <div className="nav-actions">
          <div className="sound-btn-wrap">
            <button
              type="button"
              className="icon-btn"
              onClick={handleSoundClick}
              title={`Âm thanh: ${SOUND_LABELS[settings.soundProfile]} (nhấn để đổi)`}
              aria-label={`Âm thanh ${SOUND_LABELS[settings.soundProfile]}`}
            >
              {settings.soundProfile === 'off' ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>
            {showSoundFeedback && (
              <div
                key={soundFeedbackKey}
                className={`sound-feedback-pill ${settings.soundProfile === 'off' ? 'is-off' : ''}`}
                role="status"
                aria-live="polite"
              >
                <span className="sound-feedback-dot" aria-hidden="true" />
                <span className="sound-feedback-prefix">Âm thanh:</span>
                <span className="sound-feedback-value">
                  {SOUND_LABELS[settings.soundProfile]}
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            title={settings.theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
            aria-label="Đổi giao diện sáng/tối"
          >
            {settings.theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={onOpenSettings}
            title="Cài đặt bàn phím & gõ"
            aria-label="Cài đặt"
          >
            <Settings size={15} />
            <span>{presetShort}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
