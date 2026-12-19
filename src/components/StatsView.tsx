import { useMemo, useRef, useState } from 'react';
import { Download, RotateCcw, Star, Upload } from 'lucide-react';
import { CURRICULUM_LESSONS } from '../data/curriculum';
import {
  calculateStreak,
  exportProgressJson,
  parseImportedProgress,
} from '../engine/storage';
import {
  formatDuration,
  getKeyAvgLatency,
  getKeyErrorRate,
} from '../engine/typingEngine';
import type { UserProgress, UserSettings } from '../types';
import { SplitKeyboard } from './SplitKeyboard';

interface StatsViewProps {
  progress: UserProgress;
  settings: UserSettings;
  onImport: (progress: UserProgress, settings?: UserSettings) => void;
  onReset: () => void;
}

export function StatsView({ progress, settings, onImport, onReset }: StatsViewProps) {
  const [heatmapMode, setHeatmapMode] = useState<'errors' | 'speed'>('errors');
  const [selectedKey, setSelectedKey] = useState<string>('d');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const summary = useMemo(() => {
    const sessions = progress.sessions;
    const avgWpm =
      sessions.length > 0
        ? Math.round(sessions.reduce((s, r) => s + r.wpm, 0) / sessions.length)
        : 0;
    const bestWpm = sessions.reduce((m, r) => Math.max(m, r.wpm), 0);
    const avgAcc =
      sessions.length > 0
        ? Math.round((sessions.reduce((s, r) => s + r.accuracy, 0) / sessions.length) * 10) / 10
        : 0;
    const doneLessons = CURRICULUM_LESSONS.filter(
      (l) => (progress.lessons[l.id]?.bestStars ?? 0) > 0,
    ).length;
    const streak = calculateStreak(progress.practiceDates);
    return { avgWpm, bestWpm, avgAcc, doneLessons, streak };
  }, [progress]);

  const selectedStat = progress.keyStats[selectedKey];
  const selectedTotal = selectedStat ? selectedStat.hits + selectedStat.errors : 0;

  // Chronological chart data (last 24 sessions)
  const chartData = useMemo(() => {
    return [...progress.sessions].slice(0, 24).reverse();
  }, [progress.sessions]);

  const handleExport = () => {
    const content = exportProgressJson(progress, settings);
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `splitdh-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Đã xuất file JSON sao lưu tiến độ.');
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseImportedProgress(text);
      if (!parsed) {
        setStatusMsg('File không hợp lệ. Vui lòng chọn file JSON xuất từ SplitDH.');
        return;
      }
      onImport(parsed.progress, parsed.settings);
      setStatusMsg('Đã khôi phục tiến độ thành công.');
    } catch {
      setStatusMsg('Không thể đọc file đã chọn.');
    }
  };

  const handleReset = () => {
    if (window.confirm('Bạn có chắc muốn xóa toàn bộ tiến độ, lịch sử và thống kê phím?')) {
      onReset();
      setStatusMsg('Đã đặt lại toàn bộ dữ liệu.');
    }
  };

  // Build SVG polyline coords for WPM & Accuracy
  const renderChart = () => {
    if (chartData.length < 2) {
      return (
        <div className="empty-state">
          Hoàn thành ít nhất 2 bài luyện để xem biểu đồ tiến bộ WPM và độ chính xác.
        </div>
      );
    }

    const W = 820;
    const H = 200;
    const padL = 38;
    const padR = 38;
    const padT = 18;
    const padB = 26;
    const innerW = W - padL - padR;
    const innerH = H - padT - padB;
    const maxWpm = Math.max(40, ...chartData.map((d) => d.wpm)) * 1.15;

    const xOf = (i: number) =>
      padL + (chartData.length === 1 ? innerW / 2 : (i / (chartData.length - 1)) * innerW);
    const yWpm = (v: number) => padT + innerH - (v / maxWpm) * innerH;
    const yAcc = (v: number) => padT + innerH - (Math.max(50, Math.min(100, v)) - 50) / 50 * innerH;

    const wpmPoints = chartData.map((d, i) => `${xOf(i).toFixed(1)},${yWpm(d.wpm).toFixed(1)}`).join(' ');
    const accPoints = chartData.map((d, i) => `${xOf(i).toFixed(1)},${yAcc(d.accuracy).toFixed(1)}`).join(' ');

    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="chart-wrap" role="img" aria-label="Biểu đồ WPM và độ chính xác">
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padT + t * innerH;
          const wpmLbl = Math.round(maxWpm * (1 - t));
          const accLbl = Math.round(100 - t * 50);
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="var(--border-subtle)" strokeWidth="1" />
              <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="var(--text-muted)">
                {wpmLbl}
              </text>
              <text x={W - padR + 8} y={y + 4} textAnchor="start" fontSize="10" fill="var(--text-muted)">
                {accLbl}%
              </text>
            </g>
          );
        })}

        <polyline
          fill="none"
          stroke="var(--ok)"
          strokeWidth="2"
          strokeDasharray="4 4"
          points={accPoints}
          opacity="0.85"
        />
        <polyline
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={wpmPoints}
        />

        {chartData.map((d, i) => (
          <circle
            key={d.id}
            cx={xOf(i)}
            cy={yWpm(d.wpm)}
            r="3.5"
            fill="var(--accent)"
            stroke="var(--surface)"
            strokeWidth="1.5"
          >
            <title>
              {d.title}: {d.wpm} WPM · {d.accuracy}%
            </title>
          </circle>
        ))}
      </svg>
    );
  };

  return (
    <div className="main-container">
      <div>
        <h1 className="page-title">Thống kê & Bản đồ nhiệt</h1>
        <p className="page-subtitle">
          Theo dõi tốc độ, độ chính xác và xác định chính xác phím nào cần luyện thêm trên bàn phím Split Colemak-DH.
        </p>
      </div>

      {/* KPI Summary Grid */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-value" style={{ color: 'var(--accent)' }}>
            {summary.avgWpm || '—'}
          </div>
          <div className="kpi-label">WPM trung bình</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-value">{summary.bestWpm || '—'}</div>
          <div className="kpi-label">WPM cao nhất</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-value" style={{ color: 'var(--ok)' }}>
            {summary.avgAcc ? `${summary.avgAcc}%` : '—'}
          </div>
          <div className="kpi-label">CX trung bình</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-value">{formatDuration(progress.totalPracticeSeconds)}</div>
          <div className="kpi-label">Tổng thời gian</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-value">
            {summary.doneLessons}/{CURRICULUM_LESSONS.length}
          </div>
          <div className="kpi-label">Bài hoàn thành</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-value">{summary.streak} ngày</div>
          <div className="kpi-label">Chuỗi liên tiếp</div>
        </div>
      </div>

      {/* Split Keyboard Heatmap */}
      <section className="stats-panel">
        <div className="stats-panel-head">
          <h2 className="stats-panel-title">Bản đồ nhiệt bàn phím Split</h2>
          <div className="option-row">
            <button
              type="button"
              className={`seg-btn ${heatmapMode === 'errors' ? 'active' : ''}`}
              onClick={() => setHeatmapMode('errors')}
            >
              Tỷ lệ lỗi (%)
            </button>
            <button
              type="button"
              className={`seg-btn ${heatmapMode === 'speed' ? 'active' : ''}`}
              onClick={() => setHeatmapMode('speed')}
            >
              Tốc độ phím (ms)
            </button>
          </div>
        </div>

        <SplitKeyboard
          preset={settings.preset}
          spaceThumb={settings.spaceThumb}
          showFingerColors={false}
          showHandGuide={false}
          heatmapMode={heatmapMode}
          keyStats={progress.keyStats}
          selectedStatKey={selectedKey}
          onSelectStatKey={setSelectedKey}
        />

        <div className="heatmap-detail-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="key-chip accent">{selectedKey.toUpperCase()}</span>
            {selectedTotal > 0 ? (
              <span>
                Đúng <strong>{selectedStat!.hits}</strong> · Sai{' '}
                <strong style={{ color: selectedStat!.errors > 0 ? 'var(--err)' : 'var(--ok)' }}>
                  {selectedStat!.errors}
                </strong>{' '}
                ({selectedTotal} lượt)
              </span>
            ) : (
              <span style={{ color: 'var(--text-muted)' }}>Chưa có dữ liệu gõ cho phím này</span>
            )}
          </div>
          {selectedTotal > 0 && (
            <div style={{ display: 'flex', gap: 16 }}>
              <span>
                Tỷ lệ lỗi: <strong>{Math.round(getKeyErrorRate(selectedStat) * 10) / 10}%</strong>
              </span>
              <span>
                Độ trễ TB: <strong>{getKeyAvgLatency(selectedStat) || '—'} ms</strong>
              </span>
            </div>
          )}
        </div>
      </section>

      {/* WPM & Accuracy Chart */}
      <section className="stats-panel">
        <div className="stats-panel-head">
          <h2 className="stats-panel-title">Lịch sử WPM & Độ chính xác</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 12 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--text-secondary)' }}>
              <span style={{ width: 12, height: 3, borderRadius: 2, background: 'var(--accent)', display: 'inline-block' }} />
              WPM (trái)
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--text-secondary)' }}>
              <span style={{ width: 12, height: 2, borderTop: '2px dashed var(--ok)', display: 'inline-block' }} />
              Độ chính xác (phải)
            </span>
          </div>
        </div>
        {renderChart()}
      </section>

      {/* Recent Sessions Table */}
      <section className="stats-panel">
        <div className="stats-panel-head">
          <h2 className="stats-panel-title">Các phiên luyện gần đây</h2>
          <div className="option-row">
            <button type="button" className="btn btn-sm" onClick={handleExport}>
              <Download size={13} />
              Xuất JSON
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => fileRef.current?.click()}
            >
              <Upload size={13} />
              Nhập JSON
            </button>
            <button type="button" className="btn btn-sm btn-danger" onClick={handleReset}>
              <RotateCcw size={13} />
              Đặt lại
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              style={{ display: 'none' }}
              onChange={(e) => {
                handleImportFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </div>
        </div>

        {statusMsg && (
          <div
            style={{
              marginBottom: 12,
              padding: '8px 12px',
              borderRadius: 8,
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border)',
              fontSize: 12.5,
              color: 'var(--text-secondary)',
            }}
          >
            {statusMsg}
          </div>
        )}

        {progress.sessions.length === 0 ? (
          <div className="empty-state">
            Chưa có phiên luyện nào được lưu. Hoàn thành bài học đầu tiên ở mục Lộ trình để bắt đầu ghi nhận!
          </div>
        ) : (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Bài học / Luyện tập</th>
                  <th>WPM</th>
                  <th>Chính xác</th>
                  <th>Lỗi</th>
                  <th>Đánh giá</th>
                  <th>Thời gian</th>
                  <th>Ngày</th>
                </tr>
              </thead>
              <tbody>
                {progress.sessions.slice(0, 20).map((s) => (
                  <tr key={s.id}>
                    <td style={{ fontWeight: 500 }}>{s.title}</td>
                    <td style={{ color: 'var(--accent)', fontWeight: 700 }}>{s.wpm}</td>
                    <td>{s.accuracy}%</td>
                    <td style={{ color: s.errors > 0 ? 'var(--err)' : 'var(--text-secondary)' }}>
                      {s.errors}
                    </td>
                    <td>
                      <span className="stars-row">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            size={12}
                            fill={n <= s.stars ? 'var(--accent)' : 'transparent'}
                            color={n <= s.stars ? 'var(--accent)' : 'var(--border-strong)'}
                          />
                        ))}
                      </span>
                    </td>
                    <td>{formatDuration(s.durationSec)}</td>
                    <td style={{ color: 'var(--text-muted)' }}>
                      {new Date(s.timestamp).toLocaleDateString('vi-VN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
