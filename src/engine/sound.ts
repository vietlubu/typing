import type { SoundProfile } from '../types';

type SoundBufferKind = Exclude<SoundProfile, 'off'> | 'error';

const LOOKAHEAD_SEC = 0.005;
const RESUME_MAX_DELAY_MS = 800;
const RESUME_TIMEOUT_MS = 600;
const KEEPALIVE_IDLE_MS = 180_000;
// ~-48 dBFS peak / -51 dBFS RMS: above typical -60..-72 dBFS HDMI/DP monitor silence gates,
// yet completely inaudible at ultrasonic frequency.
const KEEPALIVE_GAIN = 0.004;
const KEEPALIVE_MAX_FREQ = 19_800;
const FROZEN_CLOCK_WALL_MS = 1_000;
const FROZEN_CLOCK_MIN_ADVANCE_SEC = 0.02;
const COMPLETE_NOTES = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6

let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let resumePromise: Promise<void> | null = null;
let resumeTimeoutTimer: ReturnType<typeof setTimeout> | null = null;
let cachedSampleRate = 0;
const bufferCache = new Map<SoundBufferKind, AudioBuffer>();

let keepaliveOsc: OscillatorNode | null = null;
let keepaliveGain: GainNode | null = null;
let keepaliveIdleTimer: ReturnType<typeof setTimeout> | null = null;
let visibilityListenerBound = false;
let focusListenerBound = false;
let hasPlayedOnce = false;
let lastClockWallMs = 0;
let lastClockCtxTime = 0;

function handleVisibilityChange(): void {
  if (typeof document === 'undefined') return;
  if (document.visibilityState === 'hidden') {
    stopKeepalive();
    lastClockWallMs = 0;
  } else if (document.visibilityState === 'visible' && hasPlayedOnce) {
    unlockAudio();
  }
}

function handleWindowFocus(): void {
  if (hasPlayedOnce) {
    unlockAudio();
  }
}

function clearResumeTimeout(): void {
  if (resumeTimeoutTimer !== null) {
    globalThis.clearTimeout(resumeTimeoutTimer);
    resumeTimeoutTimer = null;
  }
}

function stopKeepalive(): void {
  if (keepaliveIdleTimer !== null) {
    globalThis.clearTimeout(keepaliveIdleTimer);
    keepaliveIdleTimer = null;
  }
  if (keepaliveOsc) {
    try {
      keepaliveOsc.stop();
    } catch {
      // already stopped
    }
    try {
      keepaliveOsc.disconnect();
    } catch {
      // ignore disconnect errors
    }
    keepaliveOsc = null;
  }
  if (keepaliveGain) {
    try {
      keepaliveGain.disconnect();
    } catch {
      // ignore disconnect errors
    }
    keepaliveGain = null;
  }
}

function resetAudioGraphState(): void {
  stopKeepalive();
  clearResumeTimeout();
  audioCtx = null;
  masterGain = null;
  resumePromise = null;
  cachedSampleRate = 0;
  bufferCache.clear();
  lastClockWallMs = 0;
  lastClockCtxTime = 0;
}

function touchKeepalive(ctx: AudioContext): void {
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
    return;
  }
  if (!keepaliveOsc && ctx.state === 'running' && masterGain) {
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = Math.min(KEEPALIVE_MAX_FREQ, ctx.sampleRate * 0.44);
      const now = ctx.currentTime;
      try {
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(KEEPALIVE_GAIN, now + 0.04);
      } catch {
        gain.gain.value = KEEPALIVE_GAIN;
      }
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start();
      keepaliveOsc = osc;
      keepaliveGain = gain;
    } catch {
      stopKeepalive();
    }
  }
  if (keepaliveIdleTimer !== null) {
    globalThis.clearTimeout(keepaliveIdleTimer);
  }
  keepaliveIdleTimer = globalThis.setTimeout(stopKeepalive, KEEPALIVE_IDLE_MS);
}

function getOrCreateContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;

  if (audioCtx && audioCtx.state === 'closed') {
    resetAudioGraphState();
  }

  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    try {
      audioCtx = new Ctx({ latencyHint: 'interactive' });
    } catch {
      try {
        audioCtx = new Ctx();
      } catch {
        return null;
      }
    }
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 1;
    masterGain.connect(audioCtx.destination);
  }

  if (!visibilityListenerBound && typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange);
    visibilityListenerBound = true;
  }

  if (!focusListenerBound && typeof window.addEventListener === 'function') {
    window.addEventListener('focus', handleWindowFocus);
    focusListenerBound = true;
  }

  return audioCtx;
}

function isContextClockFrozen(ctx: AudioContext, nowMs: number): boolean {
  return (
    lastClockWallMs > 0 &&
    nowMs - lastClockWallMs >= FROZEN_CLOCK_WALL_MS &&
    ctx.currentTime - lastClockCtxTime < FROZEN_CLOCK_MIN_ADVANCE_SEC
  );
}

function recycleContext(): AudioContext | null {
  const deadCtx = audioCtx;
  if (deadCtx && typeof deadCtx.close === 'function') {
    try {
      deadCtx.close().catch(() => {});
    } catch {
      // ignore close errors
    }
  }
  resetAudioGraphState();
  return getOrCreateContext();
}

function startResume(ctx: AudioContext): Promise<void> {
  if (!resumePromise) {
    const pending = ctx
      .resume()
      .catch(() => {})
      .finally(() => {
        if (resumePromise === pending) {
          resumePromise = null;
          clearResumeTimeout();
        }
      });
    resumePromise = pending;

    clearResumeTimeout();
    resumeTimeoutTimer = globalThis.setTimeout(() => {
      if (resumePromise === pending) {
        resumePromise = null;
      }
      resumeTimeoutTimer = null;
    }, RESUME_TIMEOUT_MS);
  }
  return resumePromise;
}

function ensureContextRunning(
  ctx: AudioContext,
  onReady: (readyCtx: AudioContext) => void,
  retrying = false,
): void {
  if (ctx.state === 'running') {
    const nowMs = Date.now();
    if (!retrying && isContextClockFrozen(ctx, nowMs)) {
      const fresh = recycleContext();
      if (fresh) {
        ensureContextRunning(fresh, onReady, true);
      }
      return;
    }
    lastClockWallMs = nowMs;
    lastClockCtxTime = ctx.currentTime;
    touchKeepalive(ctx);
    onReady(ctx);
    return;
  }

  // Covers both 'suspended' and Safari/WebKit's 'interrupted' state
  if (ctx.state !== 'closed') {
    lastClockWallMs = 0;
    const requestedAt = Date.now();
    startResume(ctx).then(() => {
      if (ctx !== audioCtx || ctx.state !== 'running') return;
      if (Date.now() - requestedAt > RESUME_MAX_DELAY_MS) return;
      lastClockWallMs = Date.now();
      lastClockCtxTime = ctx.currentTime;
      touchKeepalive(ctx);
      onReady(ctx);
    });
  }
}

export function unlockAudio(): void {
  hasPlayedOnce = true;
  const ctx = getOrCreateContext();
  if (!ctx) return;

  if (ctx.state === 'running') {
    touchKeepalive(ctx);
    return;
  }

  if (ctx.state !== 'closed') {
    lastClockWallMs = 0;
    startResume(ctx).then(() => {
      if (ctx !== audioCtx || ctx.state !== 'running') return;
      lastClockWallMs = Date.now();
      lastClockCtxTime = ctx.currentTime;
      touchKeepalive(ctx);
    });
  }
}

function getSoundBuffer(ctx: AudioContext, kind: SoundBufferKind): AudioBuffer {
  const sr = ctx.sampleRate;
  if (cachedSampleRate !== sr) {
    bufferCache.clear();
    cachedSampleRate = sr;
  }

  const cached = bufferCache.get(kind);
  if (cached) return cached;

  const duration =
    kind === 'thock' ? 0.068 : kind === 'clicky' ? 0.032 : kind === 'soft' ? 0.048 : 0.105;
  const length = Math.max(1, Math.floor(duration * sr));
  const buffer = ctx.createBuffer(1, length, sr);
  const data = buffer.getChannelData(0);

  const fadeInSamples = Math.max(1, Math.floor(0.001 * sr));
  const fadeOutSamples = Math.max(1, Math.floor(0.004 * sr));

  if (kind === 'thock') {
    let bodyPhase = 0;
    let clickPhase = 0;
    let lcg = 0x12345678;
    let lpState = 0;
    const lpCoeff = 1 - Math.exp((-2 * Math.PI * 2400) / sr);

    for (let i = 0; i < length; i++) {
      const t = i / sr;

      const bodyProgress = Math.min(1, t / 0.048);
      const bodyFreq = 175 * Math.pow(62 / 175, bodyProgress);
      bodyPhase += (2 * Math.PI * bodyFreq) / sr;
      const bodyNorm = ((bodyPhase / (2 * Math.PI)) % 1 + 1) % 1;
      const tri = 4 * Math.abs(bodyNorm - 0.5) - 1;
      const body = tri * Math.exp(-t / 0.016) * 0.42;

      const clickProgress = Math.min(1, t / 0.014);
      const clickFreq = 960 * Math.pow(320 / 960, clickProgress);
      clickPhase += (2 * Math.PI * clickFreq) / sr;
      const click = Math.sin(clickPhase) * Math.exp(-t / 0.0045) * 0.14;

      let noise = 0;
      if (t <= 0.007) {
        lcg = (Math.imul(lcg, 1664525) + 1013904223) >>> 0;
        const white = (lcg / 0xffffffff) * 2 - 1;
        lpState += lpCoeff * (white - lpState);
        noise = lpState * Math.exp(-t / 0.002) * 0.08;
      }

      data[i] = body + click + noise;
    }
  } else if (kind === 'clicky') {
    let phase = 0;
    for (let i = 0; i < length; i++) {
      const t = i / sr;
      const progress = Math.min(1, t / 0.018);
      const freq = 1850 * Math.pow(620 / 1850, progress);
      phase += (2 * Math.PI * freq) / sr;
      const sq = Math.sin(phase) >= 0 ? 1 : -1;
      const wave = sq * 0.65 + Math.sin(phase) * 0.35;
      data[i] = wave * Math.exp(-t / 0.0065) * 0.22;
    }
  } else if (kind === 'soft') {
    let phase = 0;
    for (let i = 0; i < length; i++) {
      const t = i / sr;
      const progress = Math.min(1, t / 0.034);
      const freq = 250 * Math.pow(110 / 250, progress);
      phase += (2 * Math.PI * freq) / sr;
      data[i] = Math.sin(phase) * Math.exp(-t / 0.012) * 0.26;
    }
  } else {
    // error: 1-pole lowpass (420Hz) filtered sawtooth sweeping linearly 145Hz -> 102Hz
    let phase = 0;
    let lpState = 0;
    const lpCoeff = 1 - Math.exp((-2 * Math.PI * 420) / sr);
    for (let i = 0; i < length; i++) {
      const t = i / sr;
      const progress = Math.min(1, t / 0.085);
      const freq = 145 + (102 - 145) * progress;
      phase += (2 * Math.PI * freq) / sr;
      const sawNorm = ((phase / (2 * Math.PI)) % 1 + 1) % 1;
      const saw = 2 * sawNorm - 1;
      lpState += lpCoeff * (saw - lpState);
      data[i] = lpState * Math.exp(-t / 0.035) * 0.24;
    }
  }

  for (let i = 0; i < length; i++) {
    let env = 1;
    if (i < fadeInSamples) {
      env = i / fadeInSamples;
    } else if (i >= length - fadeOutSamples) {
      env = (length - 1 - i) / fadeOutSamples;
    }
    const sample = data[i] * env;
    data[i] = Math.max(-0.95, Math.min(0.95, sample));
  }

  bufferCache.set(kind, buffer);
  return buffer;
}

function playBufferedSound(kind: SoundBufferKind, volume: number, playbackRate: number): void {
  hasPlayedOnce = true;
  const ctx = getOrCreateContext();
  if (!ctx) return;

  const gainLevel = Math.min(1, Math.max(0.05, volume));
  ensureContextRunning(ctx, (readyCtx) => {
    const src = readyCtx.createBufferSource();
    const gain = readyCtx.createGain();
    src.buffer = getSoundBuffer(readyCtx, kind);
    src.playbackRate.value = playbackRate;
    gain.gain.value = gainLevel;
    src.connect(gain);
    gain.connect(masterGain ?? readyCtx.destination);
    src.onended = () => {
      try {
        src.disconnect();
        gain.disconnect();
      } catch {
        // ignore disconnect errors
      }
    };
    src.start(readyCtx.currentTime + LOOKAHEAD_SEC);
  });
}

export function playKeySound(profile: SoundProfile, volume = 0.6): void {
  if (profile === 'off' || volume <= 0) return;
  const playbackRate = 0.94 + Math.random() * 0.12;
  playBufferedSound(profile, volume, playbackRate);
}

export function playErrorSound(profile: SoundProfile, volume = 0.6): void {
  if (profile === 'off' || volume <= 0) return;
  playBufferedSound('error', volume, 1);
}

export function playCompleteSound(profile: SoundProfile, volume = 0.6): void {
  if (profile === 'off' || volume <= 0) return;
  hasPlayedOnce = true;
  const ctx = getOrCreateContext();
  if (!ctx) return;

  const gainLevel = Math.min(1, Math.max(0.05, volume));
  ensureContextRunning(ctx, (readyCtx) => {
    const baseTime = readyCtx.currentTime + 0.008;
    const dest = masterGain ?? readyCtx.destination;

    COMPLETE_NOTES.forEach((freq, i) => {
      const start = baseTime + i * 0.075;
      const osc = readyCtx.createOscillator();
      const gain = readyCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.14 * gainLevel, start + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
      osc.connect(gain);
      gain.connect(dest);
      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {
          // ignore disconnect errors
        }
      };
      osc.start(start);
      osc.stop(start + 0.36);
    });
  });
}

export function __resetSoundEngineForTests(): void {
  resetAudioGraphState();
  hasPlayedOnce = false;
  if (visibilityListenerBound && typeof document !== 'undefined') {
    document.removeEventListener('visibilitychange', handleVisibilityChange);
  }
  visibilityListenerBound = false;
  if (focusListenerBound && typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
    window.removeEventListener('focus', handleWindowFocus);
  }
  focusListenerBound = false;
}
