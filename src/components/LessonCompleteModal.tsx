import { useEffect } from 'react';
import { ArrowRight, RotateCcw, Star, Target } from 'lucide-react';
import { formatDuration, getStarHint } from '../engine/typingEngine';
import type { Lesson, SessionRecord } from '../types';

interface LessonCompleteModalProps {
  lesson: Lesson;
  session: SessionRecord;
  weakKeys: Array<{ key: string; errorRate: number; avgMs: number }>;
  hasNextLesson: boolean;
  onNext: () => void;
  onRetry: () => void;
  onPracticeWeak: (keys: string[]) => void;
  onBack: () => void;
}

export function LessonCompleteModal({
  lesson,
  session,
  weakKeys,
  hasNextLesson,
  onNext,
  onRetry,
  onPracticeWeak,
  onBack,
}: LessonCompleteModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (hasNextLesson) onNext();
        else onRetry();
      } else if (e.key === ' ' || e.key === 'Tab') {
        e.preventDefault();
        onRetry();
      } else if (e.key === 'Backspace' || e.key === 'Escape') {
        e.preventDefault();
        onBack();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hasNextLesson, onNext, onRetry, onBack]);

  const metAccuracy = session.accuracy >= lesson.minAccuracy;
  const metWpm = session.wpm >= lesson.targetWpm;
  const starHint = getStarHint(
    session.wpm,
    session.accuracy,
    lesson.targetWpm,
    lesson.minAccuracy,
  );

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="complete-title">
      <div className="modal-card" style={{ maxWidth: 500 }}>
        <div style={{ textAlign: 'center' }}>
          <h2 id="complete-title" className="modal-title" style={{ fontSize: 22 }}>
            {session.stars === 5
              ? 'Xuất sắc!'
              : session.stars === 4
                ? 'Rất tốt!'
                : session.stars === 3
                  ? 'Hoàn thành tốt!'
                  : 'Đã hoàn thành bài!'}
          </h2>
          <p className="arena-sub" style={{ marginTop: 4 }}>{lesson.title}</p>
        </div>

        <div className="complete-stars" aria-label={`Đạt ${session.stars} trên 5 sao`}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Star
              key={n}
              size={34}
              className="complete-star"
              style={{ animationDelay: `${n * 55}ms` }}
              fill={n <= session.stars ? 'var(--accent)' : 'transparent'}
              color={n <= session.stars ? 'var(--accent)' : 'var(--border-strong)'}
              strokeWidth={1.8}
            />
          ))}
        </div>

        <p className="complete-star-hint">{starHint}</p>

        <div className="complete-stats">
          <div className="complete-stat">
            <div className="complete-stat-val" style={{ color: metWpm ? 'var(--ok)' : 'var(--text)' }}>
              {session.wpm}
            </div>
            <div className="complete-stat-lbl">WPM (MT {lesson.targetWpm})</div>
          </div>
          <div className="complete-stat">
            <div
              className="complete-stat-val"
              style={{ color: metAccuracy ? 'var(--ok)' : 'var(--warn)' }}
            >
              {session.accuracy}%
            </div>
            <div className="complete-stat-lbl">CX (MT {lesson.minAccuracy}%)</div>
          </div>
          <div className="complete-stat">
            <div className="complete-stat-val">{formatDuration(session.durationSec)}</div>
            <div className="complete-stat-lbl">Thời gian</div>
          </div>
          <div className="complete-stat">
            <div
              className="complete-stat-val"
              style={{ color: session.errors > 0 ? 'var(--err)' : 'var(--ok)' }}
            >
              {session.errors}
            </div>
            <div className="complete-stat-lbl">Lỗi gõ</div>
          </div>
        </div>

        {weakKeys.length > 0 && (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 10,
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>
                Phím cần cải thiện:
              </span>
              {weakKeys.map((wk) => (
                <span key={wk.key} className="key-chip accent" title={`Lỗi ${wk.errorRate}% · ${wk.avgMs}ms`}>
                  {wk.key.toUpperCase()}
                </span>
              ))}
            </div>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => onPracticeWeak(weakKeys.map((k) => k.key))}
            >
              <Target size={13} />
              Luyện phím sai
            </button>
          </div>
        )}

        <div className="complete-actions">
          <button type="button" className="btn" onClick={onBack} title="Phím tắt: Backspace">
            {lesson.isCustomDrill ? 'Phòng luyện' : 'Lộ trình'}
          </button>
          <button type="button" className="btn" onClick={onRetry} title="Phím tắt: Space">
            <RotateCcw size={14} />
            Luyện lại
          </button>
          {hasNextLesson && (
            <button type="button" className="btn btn-primary" onClick={onNext} title="Phím tắt: Enter">
              {lesson.isCustomDrill ? 'Bài luyện mới' : 'Bài tiếp theo'}
              <ArrowRight size={15} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
