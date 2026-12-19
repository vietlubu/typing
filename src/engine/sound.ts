import type { SoundProfile } from '../types';

let audioCtx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playKeySound(profile: SoundProfile, volume = 0.6): void {
  if (profile === 'off' || volume <= 0) return;
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const gainLevel = Math.min(1, Math.max(0.05, volume));
  const jitter = 0.94 + Math.random() * 0.12;

  if (profile === 'thock') {
    // Low warm PBT thock: short filtered noise + muted sine body
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(165 * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(62 * jitter, now + 0.045);
    oscGain.gain.setValueAtTime(0.24 * gainLevel, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(oscGain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);

    // Subtle keycap click transient
    const click = ctx.createOscillator();
    const clickGain = ctx.createGain();
    click.type = 'sine';
    click.frequency.setValueAtTime(920 * jitter, now);
    click.frequency.exponentialRampToValueAtTime(320 * jitter, now + 0.012);
    clickGain.gain.setValueAtTime(0.06 * gainLevel, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.015);
    click.connect(clickGain).connect(ctx.destination);
    click.start(now);
    click.stop(now + 0.018);
    return;
  }

  if (profile === 'clicky') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1750 * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(600 * jitter, now + 0.016);
    gain.gain.setValueAtTime(0.075 * gainLevel, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.022);
    return;
  }

  // soft
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(240 * jitter, now);
  osc.frequency.exponentialRampToValueAtTime(110 * jitter, now + 0.03);
  gain.gain.setValueAtTime(0.11 * gainLevel, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.04);
}

export function playErrorSound(profile: SoundProfile, volume = 0.6): void {
  if (profile === 'off' || volume <= 0) return;
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const gainLevel = Math.min(1, Math.max(0.05, volume));
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(145, now);
  osc.frequency.linearRampToValueAtTime(102, now + 0.08);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(420, now);

  gain.gain.setValueAtTime(0.12 * gainLevel, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
  osc.connect(filter).connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.1);
}

export function playCompleteSound(profile: SoundProfile, volume = 0.6): void {
  if (profile === 'off' || volume <= 0) return;
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const gainLevel = Math.min(1, Math.max(0.05, volume));
  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
  notes.forEach((freq, i) => {
    const start = now + i * 0.075;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.12 * gainLevel, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.36);
  });
}
