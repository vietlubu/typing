import type { SoundProfile } from '../types';

type SoundBufferKind = Exclude<SoundProfile, 'off'> | 'error';

const LOOKAHEAD_SEC = 0.005;
const RESUME_MAX_DELAY_MS = 250;
const KEEPALIVE_IDLE_MS = 45_000;
const COMPLETE_NOTES = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6

let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let resumePromise: Promise<void> | null = null;
let cachedSampleRate = 0;
const bufferCache = new Map<SoundBufferKind, AudioBuffer>();

let keepaliveOsc: OscillatorNode | null = null;
let keepaliveGain: GainNode | null = null;
let keepaliveIdleTimer: ReturnType<typeof setTimeout> | null = null;
let visibilityListenerBound = false;

function handleVisibilityChange(): void {
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
    stopKeepalive();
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
  audioCtx = null;
  masterGain = null;
  resumePromise = null;
  cachedSampleRate = 0;
  bufferCache.clear();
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
      osc.frequency.value = 24;
      // ~-86 dB inaudible sub-bass tone with zero DC offset keeps CoreAudio / Bluetooth awake
      gain.gain.value = 0.00005;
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

  return audioCtx;
}

function startResume(ctx: AudioContext): Promise<void> {
  if (!resumePromise) {
    resumePromise = ctx
      .resume()
      .catch(() => {})
      .finally(() => {
        resumePromise = null;
      });
  }
  return resumePromise;
}

function ensureContextRunning(ctx: AudioContext, onReady: (readyCtx: AudioContext) => void): void {
  if (ctx.state === 'running') {
    touchKeepalive(ctx);
    onReady(ctx);
    return;
  }

  // Covers both 'suspended' and Safari/WebKit's 'interrupted' state
  if (ctx.state !== 'closed') {
    const requestedAt = Date.now();
    startResume(ctx).then(() => {
      if (ctx !== audioCtx || ctx.state !== 'running') return;
      if (Date.now() - requestedAt > RESUME_MAX_DELAY_MS) return;
      touchKeepalive(ctx);
      onReady(ctx);
    });
  }
}

export function unlockAudio(): void {
  if (audioCtx && audioCtx.state === 'running') return;
  const ctx = getOrCreateContext();
  if (!ctx) return;
  if (ctx.state !== 'running' && ctx.state !== 'closed') {
    startResume(ctx);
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
        const white = lcg / 0xffffffff * 2 - 1;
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
  if (visibilityListenerBound && typeof document !== 'undefined') {
    document.removeEventListener('visibilitychange', handleVisibilityChange);
  }
  visibilityListenerBound = false;
}
