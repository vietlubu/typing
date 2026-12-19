import type { CharStatus, KeyStats, ViWordResult } from '../types';

export const MAX_LATENCY_SAMPLE_MS = 2500;

export function calculateNetWpm(correctChars: number, elapsedMs: number): number {
  if (elapsedMs <= 0 || correctChars <= 0) return 0;
  const minutes = elapsedMs / 60000;
  return Math.round(correctChars / 5 / minutes);
}

export function calculateRawWpm(totalKeystrokes: number, elapsedMs: number): number {
  if (elapsedMs <= 0 || totalKeystrokes <= 0) return 0;
  const minutes = elapsedMs / 60000;
  return Math.round(totalKeystrokes / 5 / minutes);
}

export function calculateAccuracy(correctHits: number, errorHits: number): number {
  const total = correctHits + errorHits;
  if (total === 0) return 100;
  return Math.round((correctHits / total) * 1000) / 10;
}

export interface StarThresholds {
  fiveStarWpm: number;
  fiveStarAccuracy: number;
  fourStarWpm: number;
  fourStarAccuracy: number;
  threeStarWpm: number;
  threeStarAccuracy: number;
  twoStarAccuracy: number;
}

export function getStarThresholds(targetWpm: number, minAccuracy: number): StarThresholds {
  return {
    fiveStarWpm: targetWpm,
    fiveStarAccuracy: minAccuracy,
    fourStarWpm: Math.round(targetWpm * 0.75),
    fourStarAccuracy: Math.min(minAccuracy, Math.max(75, minAccuracy - 4)),
    threeStarWpm: Math.round(targetWpm * 0.5),
    threeStarAccuracy: Math.min(minAccuracy, Math.max(72, minAccuracy - 8)),
    twoStarAccuracy: Math.min(minAccuracy, Math.max(70, minAccuracy - 15)),
  };
}

/**
 * Calculates a beginner-friendly 1..5 star rating where meeting both stated
 * lesson targets (targetWpm & minAccuracy) earns 5 stars.
 */
export function calculateStars(
  wpm: number,
  accuracy: number,
  targetWpm: number,
  minAccuracy: number,
): number {
  const t = getStarThresholds(targetWpm, minAccuracy);

  // 5★: Đạt trọn mục tiêu bài học (không yêu cầu hoàn hảo 98-100%)
  if (wpm >= t.fiveStarWpm && accuracy >= t.fiveStarAccuracy) return 5;

  // 4★: Đạt 1 mục tiêu và sát mục tiêu còn lại
  if (accuracy >= t.fiveStarAccuracy && wpm >= t.fourStarWpm) return 4;
  if (wpm >= t.fiveStarWpm && accuracy >= t.fourStarAccuracy) return 4;

  // 3★: Hoàn thành tốt (chậm mà chắc, hoặc cân bằng tốc độ & chính xác)
  if (accuracy >= t.fiveStarAccuracy) return 3;
  if (accuracy >= t.fourStarAccuracy && wpm >= t.threeStarWpm) return 3;
  if (accuracy >= t.threeStarAccuracy && wpm >= t.fourStarWpm) return 3;

  // 2★: Hoàn thành bài, cần cải thiện thêm tốc độ hoặc giảm lỗi
  if (accuracy >= t.threeStarAccuracy) return 2;
  if (accuracy >= t.twoStarAccuracy && wpm >= t.threeStarWpm) return 2;

  // 1★: Còn nhiều lỗi — ưu tiên gõ chậm đúng ngón
  return 1;
}

/**
 * Returns a concise Vietnamese hint explaining the star rating and what is needed next.
 */
export function getStarHint(
  wpm: number,
  accuracy: number,
  targetWpm: number,
  minAccuracy: number,
): string {
  const t = getStarThresholds(targetWpm, minAccuracy);
  const stars = calculateStars(wpm, accuracy, targetWpm, minAccuracy);

  if (stars === 5) {
    return 'Đạt trọn mục tiêu bài học — sẵn sàng sang bài tiếp theo!';
  }

  if (stars === 4) {
    if (accuracy < t.fiveStarAccuracy) {
      const gap = Math.round((t.fiveStarAccuracy - accuracy) * 10) / 10;
      return `Chỉ thiếu ${gap}% chính xác để đạt 5 sao (MT ${t.fiveStarAccuracy}%)`;
    }
    const gap = t.fiveStarWpm - wpm;
    return `Chính xác đạt chuẩn — tăng thêm ${gap} WPM để đạt 5 sao (MT ${t.fiveStarWpm} WPM)`;
  }

  if (stars === 3) {
    if (accuracy >= t.fiveStarAccuracy) {
      return `Gõ rất chắc tay! Đạt ${t.fourStarWpm} WPM để lên 4 sao, ${t.fiveStarWpm} WPM để đạt 5 sao`;
    }
    if (wpm >= t.fiveStarWpm) {
      return `Tốc độ tốt — nâng chính xác lên ${t.fourStarAccuracy}% (4 sao) hoặc ${t.fiveStarAccuracy}% (5 sao)`;
    }
    return `Đạt ${t.fiveStarWpm} WPM & ${t.fiveStarAccuracy}% CX để đạt 5 sao`;
  }

  if (stars === 2) {
    if (accuracy < t.threeStarAccuracy) {
      return `Giảm tốc nhẹ để nâng chính xác lên ${t.threeStarAccuracy}% (3 sao) hoặc ${t.fiveStarAccuracy}% (5 sao)`;
    }
    return `Tăng nhịp lên ${t.threeStarWpm} WPM với chính xác ${t.fourStarAccuracy}% để lên 3 sao`;
  }

  return `Ưu tiên gõ chậm và đúng ngón — đạt ≥ ${t.twoStarAccuracy}% CX để lên 2 sao`;
}

/**
 * In code mode, after pressing Enter (`\n`), automatically advances past leading
 * spaces on the next line so learners stay focused on code syntax instead of spacebar spam.
 */
export function skipLeadingIndentation(text: string, cursor: number): number {
  if (cursor <= 0 || text[cursor - 1] !== '\n') return cursor;
  let next = cursor;
  while (next < text.length && text[next] === ' ') {
    next++;
  }
  return next;
}

/**
 * Normalizes a key label for per-key telemetry tracking.
 */
export function normalizeStatKey(char: string): string {
  if (char === ' ') return 'Space';
  if (char === '\n') return 'Enter';
  if (char === '\t') return 'Tab';
  return char.toLowerCase();
}

/**
 * Returns updated immutable KeyStats map with one keystroke sample.
 */
export function recordKeySample(
  stats: Record<string, KeyStats>,
  char: string,
  isCorrect: boolean,
  latencyMs: number | null,
): Record<string, KeyStats> {
  const key = normalizeStatKey(char);
  const prev = stats[key] ?? {
    hits: 0,
    errors: 0,
    totalLatencyMs: 0,
    latencySamples: 0,
  };

  const validLatency =
    isCorrect && latencyMs !== null && latencyMs > 0 && latencyMs <= MAX_LATENCY_SAMPLE_MS;

  return {
    ...stats,
    [key]: {
      hits: prev.hits + (isCorrect ? 1 : 0),
      errors: prev.errors + (isCorrect ? 0 : 1),
      totalLatencyMs: prev.totalLatencyMs + (validLatency ? latencyMs : 0),
      latencySamples: prev.latencySamples + (validLatency ? 1 : 0),
    },
  };
}

export function getKeyErrorRate(stat: KeyStats | undefined): number {
  if (!stat) return 0;
  const total = stat.hits + stat.errors;
  if (total === 0) return 0;
  return (stat.errors / total) * 100;
}

export function getKeyAvgLatency(stat: KeyStats | undefined): number {
  if (!stat || stat.latencySamples === 0) return 0;
  return Math.round(stat.totalLatencyMs / stat.latencySamples);
}

/**
 * Ranks user's weakest single-character keys by error rate (primary) and latency (secondary).
 */
export function getWeakestKeys(
  keyStats: Record<string, KeyStats>,
  limit = 5,
  minSamples = 3,
): Array<{ key: string; errorRate: number; avgMs: number; total: number }> {
  const rows: Array<{ key: string; errorRate: number; avgMs: number; total: number; score: number }> = [];

  for (const [key, stat] of Object.entries(keyStats)) {
    if (key.length !== 1 || !/^[a-z;.,'/]$/i.test(key)) continue;
    const total = stat.hits + stat.errors;
    if (total < minSamples) continue;
    const errorRate = getKeyErrorRate(stat);
    const avgMs = getKeyAvgLatency(stat);
    const score = errorRate * 12 + Math.max(0, avgMs - 140) * 0.15;
    rows.push({ key: key.toLowerCase(), errorRate, avgMs, total, score });
  }

  rows.sort((a, b) => b.score - a.score);
  return rows.slice(0, limit).map(({ key, errorRate, avgMs, total }) => ({
    key,
    errorRate: Math.round(errorRate * 10) / 10,
    avgMs,
    total,
  }));
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function resolveTypedCharStatus(
  isCorrect: boolean,
  hadPriorError: boolean,
): 'correct' | 'corrected' | 'error' {
  if (!isCorrect) return 'error';
  return hadPriorError ? 'corrected' : 'correct';
}

export function resolveViWordResult(
  isMatch: boolean,
  hadPriorError: boolean,
): 'ok' | 'corrected' | 'err' {
  if (!isMatch) return 'err';
  return hadPriorError ? 'corrected' : 'ok';
}

export function getCharClasses(
  char: string,
  status: CharStatus,
  isCurrent: boolean,
  currentError: boolean,
): string[] {
  const classes = ['ch'];
  if (status === 'correct') classes.push('ch-correct');
  else if (status === 'corrected') classes.push('ch-corrected');
  else if (status === 'error') classes.push('ch-error');
  else if (status === 'indent') classes.push('ch-indent');
  if (isCurrent) classes.push(currentError ? 'ch-current-error' : 'ch-current');
  if (char === ' ') classes.push('ch-space');
  if (char === '\n') classes.push('ch-newline');
  return classes;
}
