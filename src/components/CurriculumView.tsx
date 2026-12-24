import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Code2,
  Languages,
  Play,
  Star,
} from 'lucide-react';
import { CURRICULUM_LESSONS, CURRICULUM_SECTIONS } from '../data/curriculum';
import { calculateStreak } from '../engine/storage';
import type { Lesson, UserProgress } from '../types';

interface CurriculumViewProps {
  progress: UserProgress;
  onStartLesson: (lesson: Lesson) => void;
}

export function CurriculumView({ progress, onStartLesson }: CurriculumViewProps) {
  const [selectedSection, setSelectedSection] = useState<string>('all');

  const stats = useMemo(() => {
    const completedCount = CURRICULUM_LESSONS.filter(
      (l) => (progress.lessons[l.id]?.bestStars ?? 0) > 0,
    ).length;
    const totalStars = Object.values(progress.lessons).reduce(
      (sum, lp) => sum + (lp.bestStars ?? 0),
      0,
    );
    const maxStars = CURRICULUM_LESSONS.length * 5;
    const streak = calculateStreak(progress.practiceDates);
    const avgWpm =
      progress.sessions.length > 0
        ? Math.round(
            progress.sessions.reduce((s, r) => s + r.wpm, 0) / progress.sessions.length,
          )
        : 0;
    const nextLesson =
      CURRICULUM_LESSONS.find((l) => !(progress.lessons[l.id]?.bestStars > 0)) ??
      CURRICULUM_LESSONS[0];
    return {
      completedCount,
      totalStars,
      maxStars,
      streak,
      avgWpm,
      nextLesson,
      pct: Math.round((completedCount / CURRICULUM_LESSONS.length) * 100),
    };
  }, [progress]);

  const visibleSections =
    selectedSection === 'all'
      ? CURRICULUM_SECTIONS
      : CURRICULUM_SECTIONS.filter((s) => s.id === selectedSection);

  return (
    <div className="main-container">
      <section className="roadmap-header" aria-label="Tổng quan tiến độ học">
        <div className="roadmap-summary">
          <div>
            <h1 className="page-title">Lộ trình Colemak-DH Split</h1>
            <p className="page-subtitle">
              {CURRICULUM_LESSONS.length} bài học đi từ hàng giữa A R S T G · M N E I O đến cặp phím D/H, lập trình và tiếng Việt Telex trên bàn phím chia đôi.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
              <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                Tiến độ tổng thể
              </span>
              <span className="tabular" style={{ fontWeight: 700, color: 'var(--text)' }}>
                {stats.completedCount}/{CURRICULUM_LESSONS.length} bài ({stats.pct}%)
              </span>
            </div>
            <div className="progress-bar-track">
              <div className="progress-bar-fill" style={{ width: `${stats.pct}%` }} />
            </div>
          </div>

          <div className="summary-stats">
            <div>
              <div className="summary-stat-value">{stats.completedCount}</div>
              <div className="summary-stat-label">Bài hoàn thành</div>
            </div>
            <div>
              <div className="summary-stat-value" style={{ color: 'var(--accent)' }}>
                {stats.totalStars}
                <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-muted)' }}>
                  /{stats.maxStars}
                </span>
              </div>
              <div className="summary-stat-label">Tổng số sao</div>
            </div>
            <div>
              <div className="summary-stat-value">
                {stats.avgWpm > 0 ? `${stats.avgWpm}` : '—'}
              </div>
              <div className="summary-stat-label">WPM trung bình</div>
            </div>
            <div>
              <div className="summary-stat-value">{stats.streak} ngày</div>
              <div className="summary-stat-label">Chuỗi luyện tập</div>
            </div>
          </div>
        </div>

        <div className="continue-panel">
          <div>
            <span className="mode-badge review" style={{ marginBottom: 10 }}>
              Bài tiếp theo · #{stats.nextLesson.index}
            </span>
            <h2 className="continue-title">{stats.nextLesson.title}</h2>
            <p className="continue-meta">{stats.nextLesson.subtitle}</p>
          </div>

          {stats.nextLesson.newKeys.length > 0 && (
            <div className="continue-keys">
              <span style={{ fontSize: 12, color: 'var(--text-muted)', marginRight: 2 }}>
                Phím mới:
              </span>
              {stats.nextLesson.newKeys.slice(0, 8).map((k) => (
                <span key={k} className="key-chip accent">
                  {k === ' ' ? 'Space' : k.toUpperCase()}
                </span>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              Mục tiêu: <strong>{stats.nextLesson.targetWpm} WPM</strong> · {stats.nextLesson.minAccuracy}% CX
            </span>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onStartLesson(stats.nextLesson)}
            >
              <Play size={14} fill="currentColor" />
              {stats.completedCount === 0 ? 'Bắt đầu học' : 'Tiếp tục học'}
            </button>
          </div>
        </div>
      </section>

      {/* Section filter strip */}
      <div className="filter-strip" role="tablist" aria-label="Lọc theo chặng học">
        <button
          type="button"
          className={`filter-pill ${selectedSection === 'all' ? 'active' : ''}`}
          onClick={() => setSelectedSection('all')}
        >
          Tất cả ({CURRICULUM_LESSONS.length})
        </button>
        {CURRICULUM_SECTIONS.map((sec) => {
          const secLessons = CURRICULUM_LESSONS.filter((l) => l.sectionId === sec.id);
          const done = secLessons.filter((l) => (progress.lessons[l.id]?.bestStars ?? 0) > 0).length;
          const shortNames: Record<string, string> = {
            'sec-1': '1. Hàng giữa',
            'sec-2': '2. D/H & Dưới',
            'sec-3': '3. Hàng trên',
            'sec-4': '4. Shift & Số',
            'sec-5': '5. Code',
            'sec-6': '6. Tiếng Việt',
          };
          return (
            <button
              key={sec.id}
              type="button"
              className={`filter-pill ${selectedSection === sec.id ? 'active' : ''}`}
              onClick={() => setSelectedSection(sec.id)}
            >
              {shortNames[sec.id] ?? sec.title} ({done}/{secLessons.length})
            </button>
          );
        })}
      </div>

      {/* Sections & Lesson Cards */}
      <div className="sections-stack">
        {visibleSections.map((section) => {
          const lessons = CURRICULUM_LESSONS.filter((l) => l.sectionId === section.id);
          const doneCount = lessons.filter(
            (l) => (progress.lessons[l.id]?.bestStars ?? 0) > 0,
          ).length;
          const pct = Math.round((doneCount / lessons.length) * 100);

          return (
            <section key={section.id} className="section-block">
              <div className="section-head">
                <div>
                  <h2 className="section-title">
                    Chặng {section.order} — {section.title}
                    {section.mode === 'code' && (
                      <span className="mode-badge code">
                        <Code2 size={11} /> Code
                      </span>
                    )}
                    {section.mode === 'vietnamese' && (
                      <span className="mode-badge vietnamese">
                        <Languages size={11} /> Tiếng Việt
                      </span>
                    )}
                  </h2>
                  <p className="section-subtitle">{section.subtitle}</p>
                </div>

                <div className="section-progress-meta">
                  <div className="progress-bar-track" style={{ width: 96 }}>
                    <div className="progress-bar-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="tabular">
                    {doneCount}/{lessons.length}
                  </span>
                </div>
              </div>

              <div className="lessons-grid">
                {lessons.map((lesson) => {
                  const lp = progress.lessons[lesson.id];
                  const bestStars = lp?.bestStars ?? 0;
                  const isDone = bestStars > 0;
                  const isRecommended = stats.nextLesson.id === lesson.id;

                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      className={`lesson-item ${isDone ? 'completed' : ''} ${
                        isRecommended ? 'recommended' : ''
                      }`}
                      onClick={() => onStartLesson(lesson)}
                    >
                      <div>
                        <div className="lesson-item-top">
                          <span className="lesson-num">BÀI {String(lesson.index).padStart(2, '0')}</span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            {lesson.isReview && <span className="mode-badge review">Tổng kết</span>}
                            {isDone && (
                              <CheckCircle2 size={15} color="var(--ok)" aria-label="Đã hoàn thành" />
                            )}
                          </div>
                        </div>
                        <h3 className="lesson-title">{lesson.title}</h3>
                        <p className="lesson-desc">{lesson.subtitle}</p>
                      </div>

                      {lesson.newKeys.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                          {lesson.newKeys.slice(0, 6).map((k) => (
                            <span
                              key={k}
                              className={`key-chip ${isRecommended ? 'accent' : ''}`}
                            >
                              {k.toUpperCase()}
                            </span>
                          ))}
                          {lesson.newKeys.length > 6 && (
                            <span className="key-chip">+{lesson.newKeys.length - 6}</span>
                          )}
                        </div>
                      )}

                      <div className="lesson-item-bottom">
                        <span className="stars-row" aria-label={`${bestStars} trên 5 sao`}>
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Star
                              key={n}
                              size={13}
                              fill={n <= bestStars ? 'var(--accent)' : 'transparent'}
                              color={n <= bestStars ? 'var(--accent)' : 'var(--border-strong)'}
                              strokeWidth={1.7}
                            />
                          ))}
                        </span>
                        <span className="lesson-metric">
                          {lp ? `${lp.bestWpm} WPM · ${lp.bestAccuracy}%` : `MT ${lesson.targetWpm} WPM`}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
