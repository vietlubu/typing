import { useMemo, useState } from 'react';
import {
  Activity,
  Code2,
  Flame,
  Languages,
  Play,
  Sparkles,
  Target,
  Type,
} from 'lucide-react';
import { generateDrillLesson, type DrillOptions } from '../engine/drillGenerator';
import { getWeakestKeys } from '../engine/typingEngine';
import type { Lesson, UserProgress, UserSettings } from '../types';

interface PracticeLabViewProps {
  progress: UserProgress;
  settings: UserSettings;
  onStartDrill: (lesson: Lesson, options: DrillOptions) => void;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
}

export function PracticeLabView({
  progress,
  settings,
  onStartDrill,
  onUpdateSettings,
}: PracticeLabViewProps) {
  const [poolSize, setPoolSize] = useState<200 | 400>(200);
  const [wordCount, setWordCount] = useState<number>(35);
  const [punctuation, setPunctuation] = useState<boolean>(false);
  const [numbers, setNumbers] = useState<boolean>(false);
  const [codeLang, setCodeLang] = useState<'all' | 'typescript' | 'python' | 'git' | 'sql'>('all');
  const [viStyle, setViStyle] = useState<'words' | 'sentences'>('sentences');

  const weakestKeys = useMemo(
    () => getWeakestKeys(progress.keyStats, 5, 2),
    [progress.keyStats],
  );

  const launch = (options: DrillOptions) => {
    const lesson = generateDrillLesson(options);
    onStartDrill(lesson, options);
  };

  return (
    <div className="main-container">
      <div style={{ marginBottom: 8 }}>
        <h1 className="page-title">Phòng luyện tự do</h1>
        <p className="page-subtitle">
          Rèn tốc độ, sửa tổ hợp phím khó (SFB) của Colemak-DH, luyện code thực tế hoặc gõ tiếng Việt theo thời gian thực.
        </p>
      </div>

      <div className="lab-grid">
        {/* Top English Words */}
        <article className="lab-card">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="lab-card-head">
              <div>
                <h2 className="lab-card-title">Từ tiếng Anh phổ biến</h2>
                <p className="lab-card-desc">
                  Tạo bài gõ ngẫu nhiên theo kiểu Monkeytype với tùy chọn dấu câu và số.
                </p>
              </div>
              <span className="lab-card-icon">
                <Type size={18} />
              </span>
            </div>

            <div className="option-row">
              {([200, 400] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  className={`seg-btn ${poolSize === sz ? 'active' : ''}`}
                  onClick={() => setPoolSize(sz)}
                >
                  Top {sz}
                </button>
              ))}
              <button
                type="button"
                className={`seg-btn ${punctuation ? 'active' : ''}`}
                onClick={() => setPunctuation((v) => !v)}
              >
                Dấu câu
              </button>
              <button
                type="button"
                className={`seg-btn ${numbers ? 'active' : ''}`}
                onClick={() => setNumbers((v) => !v)}
              >
                Chữ số
              </button>
            </div>

            <div className="option-row">
              {[25, 35, 50, 80].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  className={`seg-btn ${wordCount === cnt ? 'active' : ''}`}
                  onClick={() => setWordCount(cnt)}
                >
                  {cnt} từ
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              launch({ type: 'english', poolSize, wordCount, punctuation, numbers })
            }
          >
            <Play size={14} fill="currentColor" />
            Bắt đầu luyện
          </button>
        </article>

        {/* Weak Keys Adaptive Drill */}
        <article className="lab-card">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="lab-card-head">
              <div>
                <h2 className="lab-card-title">Luyện phím yếu (Thích ứng)</h2>
                <p className="lab-card-desc">
                  Tự động chọn từ chứa nhiều phím có tỷ lệ lỗi cao hoặc độ trễ chậm nhất của riêng bạn.
                </p>
              </div>
              <span className="lab-card-icon">
                <Target size={18} />
              </span>
            </div>

            {weakestKeys.length > 0 ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Phát hiện:</span>
                {weakestKeys.map((wk) => (
                  <span
                    key={wk.key}
                    className="key-chip accent"
                    title={`Lỗi ${wk.errorRate}% · Trung bình ${wk.avgMs}ms (${wk.total} lượt)`}
                  >
                    {wk.key.toUpperCase()}
                  </span>
                ))}
              </div>
            ) : (
              <p className="lab-card-desc" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Chưa đủ dữ liệu lỗi cá nhân. Bạn vẫn có thể bắt đầu ngay với nhóm phím dễ nhầm (D · H · K · V · C).
              </p>
            )}
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              launch({
                type: 'weak-keys',
                wordCount: 30,
                keyStats: progress.keyStats,
              })
            }
          >
            <Play size={14} fill="currentColor" />
            Luyện phím yếu
          </button>
        </article>

        {/* Colemak-DH Rolls */}
        <article className="lab-card">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="lab-card-head">
              <div>
                <h2 className="lab-card-title">Cuộn phím (Rolls) Colemak-DH</h2>
                <p className="lab-card-desc">
                  Tập cảm giác lăn ngón mượt mà với các bigram vàng: st, ar, ne, io, th, he, en, on.
                </p>
              </div>
              <span className="lab-card-icon">
                <Sparkles size={18} />
              </span>
            </div>
            <div className="option-row">
              {['ST', 'AR', 'NE', 'IO', 'TH', 'HE'].map((bg) => (
                <span key={bg} className="key-chip">{bg}</span>
              ))}
            </div>
          </div>
          <button
            type="button"
            className="btn"
            onClick={() => launch({ type: 'rolls', wordCount: 35 })}
          >
            <Play size={14} fill="currentColor" />
            Luyện Rolls
          </button>
        </article>

        {/* Colemak-DH SFB */}
        <article className="lab-card">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="lab-card-head">
              <div>
                <h2 className="lab-card-title">SFB & Tổ hợp khó</h2>
                <p className="lab-card-desc">
                  Luyện tách nhịp rõ ràng cho các cặp phím cùng ngón và chuyển hàng dễ vấp trên Colemak-DH.
                </p>
              </div>
              <span className="lab-card-icon">
                <Activity size={18} />
              </span>
            </div>
            <div className="option-row">
              {['SC', 'KN', 'UE', 'PT', 'LM', 'CR', 'DV'].map((bg) => (
                <span key={bg} className="key-chip">{bg}</span>
              ))}
            </div>
          </div>
          <button
            type="button"
            className="btn"
            onClick={() => launch({ type: 'sfb', wordCount: 30 })}
          >
            <Play size={14} fill="currentColor" />
            Luyện SFB
          </button>
        </article>

        {/* D & H Muscle Memory */}
        <article className="lab-card">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="lab-card-head">
              <div>
                <h2 className="lab-card-title">Cơ bắp D & H (Matrix)</h2>
                <p className="lab-card-desc">
                  Phá bỏ thói quen cũ từ QWERTY hoặc Colemak gốc với mật độ cao các phím D, H, G, M, V, K.
                </p>
              </div>
              <span className="lab-card-icon">
                <Flame size={18} />
              </span>
            </div>
            <div className="option-row">
              {['D', 'H', 'G', 'M', 'V', 'K'].map((k) => (
                <span key={k} className="key-chip accent">{k}</span>
              ))}
            </div>
          </div>
          <button
            type="button"
            className="btn"
            onClick={() => launch({ type: 'dh-muscle', wordCount: 30 })}
          >
            <Play size={14} fill="currentColor" />
            Luyện D & H
          </button>
        </article>

        {/* Code Sprint */}
        <article className="lab-card">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="lab-card-head">
              <div>
                <h2 className="lab-card-title">Code Sprint</h2>
                <p className="lab-card-desc">
                  Rèn Sym Layer, ngoặc đối xứng và các toán tử thực tế trong dự án hàng ngày.
                </p>
              </div>
              <span className="lab-card-icon">
                <Code2 size={18} />
              </span>
            </div>
            <div className="option-row">
              {(
                [
                  ['all', 'Tất cả'],
                  ['typescript', 'TypeScript'],
                  ['python', 'Python'],
                  ['git', 'Git / CLI'],
                  ['sql', 'SQL / JSON'],
                ] as const
              ).map(([id, lbl]) => (
                <button
                  key={id}
                  type="button"
                  className={`seg-btn ${codeLang === id ? 'active' : ''}`}
                  onClick={() => setCodeLang(id)}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            className="btn"
            onClick={() => launch({ type: 'code', codeLanguage: codeLang })}
          >
            <Play size={14} fill="currentColor" />
            Bắt đầu Code Sprint
          </button>
        </article>

        {/* Vietnamese Free Practice */}
        <article className="lab-card">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="lab-card-head">
              <div>
                <h2 className="lab-card-title">Tiếng Việt tự do</h2>
                <p className="lab-card-desc">
                  Luyện từ ghép hoặc câu văn đầy đủ dấu thanh bằng Telex tích hợp hoặc bộ gõ hệ thống.
                </p>
              </div>
              <span className="lab-card-icon">
                <Languages size={18} />
              </span>
            </div>
            <div className="option-row">
              <button
                type="button"
                className={`seg-btn ${viStyle === 'sentences' ? 'active' : ''}`}
                onClick={() => setViStyle('sentences')}
              >
                Câu văn
              </button>
              <button
                type="button"
                className={`seg-btn ${viStyle === 'words' ? 'active' : ''}`}
                onClick={() => setViStyle('words')}
              >
                Từ vựng (30 từ)
              </button>
            </div>
            <div className="option-row">
              <button
                type="button"
                className={`seg-btn ${settings.vietnameseMode === 'telex' ? 'active' : ''}`}
                onClick={() => onUpdateSettings({ vietnameseMode: 'telex' })}
              >
                Telex tích hợp
              </button>
              <button
                type="button"
                className={`seg-btn ${settings.vietnameseMode === 'ime' ? 'active' : ''}`}
                onClick={() => onUpdateSettings({ vietnameseMode: 'ime' })}
              >
                IME hệ thống
              </button>
            </div>
          </div>
          <button
            type="button"
            className="btn"
            onClick={() =>
              launch({ type: 'vietnamese', vietnameseStyle: viStyle, wordCount: 30 })
            }
          >
            <Play size={14} fill="currentColor" />
            Luyện tiếng Việt
          </button>
        </article>
      </div>
    </div>
  );
}
