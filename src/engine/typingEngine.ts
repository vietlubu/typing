import type { KeyStats } from '../types';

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

/**
 * Calculates an EdClub-style 0..5 star rating based on targetWpm and minAccuracy.
 */
export function calculateStars(
  wpm: number,
  accuracy: number,
  targetWpm: number,
  minAccuracy: number,
): number {
  if (accuracy < Math.max(75, minAccuracy - 12)) return 1;
  if (accuracy < minAccuracy) {
    return wpm >= targetWpm * 0.8 ? 2 : 1;
  }
  // Accuracy meets or exceeds minAccuracy
  if (wpm >= targetWpm * 1.15 && accuracy >= Math.min(99, minAccuracy + 4)) return 5;
  if (wpm >= targetWpm && accuracy >= minAccuracy + 1) return 4;
  if (wpm >= targetWpm * 0.8) return 3;
  return 2;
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
