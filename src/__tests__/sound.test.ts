import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  __resetSoundEngineForTests,
  playCompleteSound,
  playErrorSound,
  playKeySound,
  unlockAudio,
} from '../engine/sound';

interface MockGainNode {
  gain: {
    value: number;
    setValueAtTime: ReturnType<typeof vi.fn>;
    linearRampToValueAtTime: ReturnType<typeof vi.fn>;
    exponentialRampToValueAtTime: ReturnType<typeof vi.fn>;
  };
  connectedTo: unknown[];
  connect: (dest: unknown) => unknown;
  disconnect: ReturnType<typeof vi.fn>;
}

interface MockBufferSourceNode {
  buffer: MockAudioBuffer | null;
  playbackRate: { value: number };
  onended: (() => void) | null;
  startedAt: number | null;
  connectedTo: unknown[];
  connect: (dest: unknown) => unknown;
  disconnect: ReturnType<typeof vi.fn>;
  start: ReturnType<typeof vi.fn>;
}

interface MockOscillatorNode {
  type: OscillatorType;
  frequency: {
    value: number;
    setValueAtTime: ReturnType<typeof vi.fn>;
  };
  onended: (() => void) | null;
  startedAt: number | null;
  stoppedAt: number | null;
  connectedTo: unknown[];
  connect: (dest: unknown) => unknown;
  disconnect: ReturnType<typeof vi.fn>;
  start: ReturnType<typeof vi.fn>;
  stop: ReturnType<typeof vi.fn>;
}

interface MockAudioBuffer {
  numberOfChannels: number;
  length: number;
  sampleRate: number;
  data: Float32Array;
  getChannelData: (ch: number) => Float32Array;
}

class MockAudioContext {
  static instances: MockAudioContext[] = [];
  static nextInitialState: AudioContextState | 'interrupted' = 'running';
  static resumeImpl: ((ctx: MockAudioContext) => Promise<void>) | null = null;

  state: AudioContextState | 'interrupted';
  currentTime = 1.25;
  sampleRate = 48000;
  destination = { kind: 'destination' };

  gainNodes: MockGainNode[] = [];
  bufferSources: MockBufferSourceNode[] = [];
  oscillators: MockOscillatorNode[] = [];
  createdBuffers: MockAudioBuffer[] = [];
  resume = vi.fn(async () => {
    if (MockAudioContext.resumeImpl) {
      await MockAudioContext.resumeImpl(this);
    } else {
      this.state = 'running';
    }
  });
  close = vi.fn(async () => {
    this.state = 'closed';
  });

  constructor(_options?: AudioContextOptions) {
    this.state = MockAudioContext.nextInitialState;
    MockAudioContext.instances.push(this);
  }

  createGain(): MockGainNode {
    const node: MockGainNode = {
      gain: {
        value: 1,
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connectedTo: [],
      connect(dest: unknown) {
        this.connectedTo.push(dest);
        return dest;
      },
      disconnect: vi.fn(),
    };
    this.gainNodes.push(node);
    return node;
  }

  createBuffer(channels: number, length: number, sampleRate: number): MockAudioBuffer {
    const data = new Float32Array(length);
    const buffer: MockAudioBuffer = {
      numberOfChannels: channels,
      length,
      sampleRate,
      data,
      getChannelData: () => data,
    };
    this.createdBuffers.push(buffer);
    return buffer;
  }

  createBufferSource(): MockBufferSourceNode {
    const src: MockBufferSourceNode = {
      buffer: null,
      playbackRate: { value: 1 },
      onended: null,
      startedAt: null,
      connectedTo: [],
      connect(dest: unknown) {
        this.connectedTo.push(dest);
        return dest;
      },
      disconnect: vi.fn(),
      start: vi.fn(function (this: MockBufferSourceNode, when?: number) {
        this.startedAt = when ?? 0;
      }),
    };
    this.bufferSources.push(src);
    return src;
  }

  createOscillator(): MockOscillatorNode {
    const osc: MockOscillatorNode = {
      type: 'sine',
      frequency: {
        value: 440,
        setValueAtTime: vi.fn(),
      },
      onended: null,
      startedAt: null,
      stoppedAt: null,
      connectedTo: [],
      connect(dest: unknown) {
        this.connectedTo.push(dest);
        return dest;
      },
      disconnect: vi.fn(),
      start: vi.fn(function (this: MockOscillatorNode, when?: number) {
        this.startedAt = when ?? 0;
      }),
      stop: vi.fn(function (this: MockOscillatorNode, when?: number) {
        this.stoppedAt = when ?? 0;
      }),
    };
    this.oscillators.push(osc);
    return osc;
  }
}

async function flushMicrotasks(): Promise<void> {
  for (let i = 0; i < 10; i++) {
    await Promise.resolve();
  }
}

describe('sound engine', () => {
  beforeEach(() => {
    MockAudioContext.instances = [];
    MockAudioContext.nextInitialState = 'running';
    MockAudioContext.resumeImpl = null;
    vi.stubGlobal('window', {
      AudioContext: MockAudioContext,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    vi.stubGlobal('document', {
      visibilityState: 'visible',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
  });

  afterEach(() => {
    __resetSoundEngineForTests();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('does nothing when profile is off or volume <= 0', () => {
    playKeySound('off', 0.8);
    playKeySound('thock', 0);
    playKeySound('clicky', -0.2);
    playErrorSound('off', 0.8);
    playErrorSound('soft', 0);
    playCompleteSound('off', 0.8);
    playCompleteSound('thock', 0);

    expect(MockAudioContext.instances).toHaveLength(0);
  });

  it('schedules buffered playback with positive lookahead, caches buffers, and cleans up onended', () => {
    playKeySound('thock', 0.7);

    expect(MockAudioContext.instances).toHaveLength(1);
    const ctx = MockAudioContext.instances[0];
    // masterGain is gainNodes[0], keepaliveGain is gainNodes[1], playback gain is gainNodes[2]
    const masterGain = ctx.gainNodes[0];
    expect(masterGain.connectedTo).toContain(ctx.destination);

    expect(ctx.bufferSources).toHaveLength(1);
    const src = ctx.bufferSources[0];
    const playGain = src.connectedTo[0] as MockGainNode;
    expect(playGain.connectedTo).toContain(masterGain);
    expect(playGain.gain.value).toBeCloseTo(0.7, 5);
    expect(src.startedAt).not.toBeNull();
    expect(src.startedAt as number).toBeGreaterThan(ctx.currentTime);
    expect(src.playbackRate.value).toBeGreaterThanOrEqual(0.94);
    expect(src.playbackRate.value).toBeLessThanOrEqual(1.06);
    expect(ctx.createdBuffers).toHaveLength(1);

    // Samples should be non-silent and clamped within [-0.95, 0.95]
    const samples = ctx.createdBuffers[0].data;
    let maxAbs = 0;
    for (let i = 0; i < samples.length; i++) {
      maxAbs = Math.max(maxAbs, Math.abs(samples[i]));
    }
    expect(maxAbs).toBeGreaterThan(0.05);
    expect(maxAbs).toBeLessThanOrEqual(0.95);

    // Second hit with same profile reuses cached AudioBuffer
    playKeySound('thock', 0.5);
    expect(ctx.createdBuffers).toHaveLength(1);
    expect(ctx.bufferSources).toHaveLength(2);

    // onended disconnects both source and gain
    src.onended?.();
    expect(src.disconnect).toHaveBeenCalledTimes(1);
    expect(playGain.disconnect).toHaveBeenCalledTimes(1);
  });

  it('uses ultrasonic keepalive oscillator at 19.8 kHz (48 kHz SR) with smooth ramp to 0.004', () => {
    playKeySound('thock', 0.6);

    const ctx = MockAudioContext.instances[0];
    expect(ctx.oscillators).toHaveLength(1);
    const keepaliveOsc = ctx.oscillators[0];
    const keepaliveGain = keepaliveOsc.connectedTo[0] as MockGainNode;

    expect(keepaliveOsc.type).toBe('sine');
    expect(keepaliveOsc.frequency.value).toBe(19_800);
    expect(keepaliveGain.gain.setValueAtTime).toHaveBeenCalledWith(0.0001, ctx.currentTime);
    expect(keepaliveGain.gain.linearRampToValueAtTime).toHaveBeenCalledWith(0.004, ctx.currentTime + 0.04);
  });

  it('defers playback until suspended or interrupted context resumes and uses post-resume currentTime', async () => {
    for (const initialState of ['suspended', 'interrupted'] as const) {
      __resetSoundEngineForTests();
      MockAudioContext.instances = [];
      MockAudioContext.nextInitialState = initialState;

      let resolveResume!: () => void;
      MockAudioContext.resumeImpl = (ctx) =>
        new Promise<void>((resolve) => {
          resolveResume = () => {
            ctx.state = 'running';
            ctx.currentTime = 4.5;
            resolve();
          };
        });

      playKeySound('clicky', 0.6);

      const ctx = MockAudioContext.instances[0];
      expect(ctx.resume).toHaveBeenCalledTimes(1);
      // Must NOT schedule before resume resolves
      expect(ctx.bufferSources).toHaveLength(0);

      resolveResume();
      await flushMicrotasks();

      expect(ctx.bufferSources).toHaveLength(1);
      expect(ctx.bufferSources[0].startedAt).toBeGreaterThan(4.5);
    }
  });

  it('plays resume delayed 400ms and drops stale deferred sounds after 800ms', async () => {
    vi.useFakeTimers();
    MockAudioContext.nextInitialState = 'suspended';

    let resolveResume!: () => void;
    MockAudioContext.resumeImpl = (ctx) =>
      new Promise<void>((resolve) => {
        resolveResume = () => {
          ctx.state = 'running';
          ctx.currentTime = 5.0;
          resolve();
        };
      });

    playKeySound('soft', 0.6);
    const ctx1 = MockAudioContext.instances[0];
    expect(ctx1.bufferSources).toHaveLength(0);

    vi.advanceTimersByTime(400);
    resolveResume();
    await flushMicrotasks();

    expect(ctx1.bufferSources).toHaveLength(1);
    expect(ctx1.bufferSources[0].startedAt).toBeGreaterThan(5.0);

    // Now test > 800ms stale resume drop
    __resetSoundEngineForTests();
    MockAudioContext.instances = [];
    MockAudioContext.nextInitialState = 'suspended';

    MockAudioContext.resumeImpl = (ctx) =>
      new Promise<void>((resolve) => {
        resolveResume = () => {
          ctx.state = 'running';
          ctx.currentTime = 9.0;
          resolve();
        };
      });

    playKeySound('soft', 0.6);
    const ctx2 = MockAudioContext.instances[0];
    expect(ctx2.bufferSources).toHaveLength(0);

    vi.advanceTimersByTime(900);
    resolveResume();
    await flushMicrotasks();

    expect(ctx2.bufferSources).toHaveLength(0);
  });

  it('unblocks a hung resume() promise after 600ms so subsequent calls can retry', async () => {
    vi.useFakeTimers();
    MockAudioContext.nextInitialState = 'suspended';

    let callCount = 0;
    MockAudioContext.resumeImpl = (ctx) => {
      callCount += 1;
      if (callCount === 1) {
        // First resume hangs forever
        return new Promise<void>(() => {});
      }
      ctx.state = 'running';
      ctx.currentTime = 3.0;
      return Promise.resolve();
    };

    playKeySound('thock', 0.6);
    const ctx = MockAudioContext.instances[0];
    expect(ctx.resume).toHaveBeenCalledTimes(1);
    expect(ctx.bufferSources).toHaveLength(0);

    // Advance past RESUME_TIMEOUT_MS (600ms)
    vi.advanceTimersByTime(650);

    // Subsequent call should retry resume() instead of awaiting the hung promise forever
    playKeySound('thock', 0.6);
    await flushMicrotasks();

    expect(ctx.resume).toHaveBeenCalledTimes(2);
    expect(ctx.bufferSources).toHaveLength(1);
    expect(ctx.bufferSources[0].startedAt).toBeGreaterThan(3.0);
  });

  it('recycles AudioContext when clock is frozen while state reports running', () => {
    vi.useFakeTimers();
    playKeySound('thock', 0.6);
    const firstCtx = MockAudioContext.instances[0];
    expect(firstCtx.bufferSources).toHaveLength(1);

    // Over 1s of wall time passes, but firstCtx.currentTime does not advance
    vi.advanceTimersByTime(1500);
    playKeySound('thock', 0.6);

    expect(firstCtx.close).toHaveBeenCalledTimes(1);
    expect(MockAudioContext.instances).toHaveLength(2);
    const secondCtx = MockAudioContext.instances[1];
    expect(secondCtx.bufferSources).toHaveLength(1);
    expect(secondCtx.createdBuffers).toHaveLength(1);
  });

  it('recreates AudioContext when previous context is closed', () => {
    playKeySound('thock', 0.6);
    const firstCtx = MockAudioContext.instances[0];
    expect(firstCtx.bufferSources).toHaveLength(1);

    firstCtx.state = 'closed';
    playKeySound('thock', 0.6);

    expect(MockAudioContext.instances).toHaveLength(2);
    const secondCtx = MockAudioContext.instances[1];
    expect(secondCtx.bufferSources).toHaveLength(1);
    expect(secondCtx.createdBuffers).toHaveLength(1);
  });

  it('plays error and complete sounds when running and after async resume', async () => {
    playErrorSound('thock', 0.8);
    const ctx = MockAudioContext.instances[0];
    expect(ctx.bufferSources).toHaveLength(1);
    expect(ctx.bufferSources[0].playbackRate.value).toBe(1);
    expect(ctx.bufferSources[0].startedAt).toBeGreaterThan(ctx.currentTime);

    const oscBeforeComplete = ctx.oscillators.length;
    playCompleteSound('thock', 0.8);
    expect(ctx.oscillators.length - oscBeforeComplete).toBe(4);
    const firstNote = ctx.oscillators[oscBeforeComplete];
    expect(firstNote.startedAt).toBeGreaterThan(ctx.currentTime);
    firstNote.onended?.();
    expect(firstNote.disconnect).toHaveBeenCalledTimes(1);

    // Async resume path
    __resetSoundEngineForTests();
    MockAudioContext.instances = [];
    MockAudioContext.nextInitialState = 'suspended';

    let resolveAsyncResume!: () => void;
    MockAudioContext.resumeImpl = (targetCtx) =>
      new Promise<void>((resolve) => {
        resolveAsyncResume = () => {
          targetCtx.state = 'running';
          resolve();
        };
      });

    playErrorSound('soft', 0.5);
    playCompleteSound('soft', 0.5);
    const asyncCtx = MockAudioContext.instances[0];
    expect(asyncCtx.bufferSources).toHaveLength(0);
    // Keepalive is not started yet and no complete notes are scheduled yet
    expect(asyncCtx.oscillators).toHaveLength(0);
    // Both calls share a single resume() invocation
    expect(asyncCtx.resume).toHaveBeenCalledTimes(1);

    resolveAsyncResume();
    await flushMicrotasks();

    expect(asyncCtx.bufferSources).toHaveLength(1);
    // 1 keepalive osc + 4 complete arpeggio notes
    expect(asyncCtx.oscillators).toHaveLength(5);
  });

  it('unlockAudio resumes a suspended context and primes the ultrasonic keepalive', async () => {
    MockAudioContext.nextInitialState = 'suspended';
    expect(() => unlockAudio()).not.toThrow();

    const ctx = MockAudioContext.instances[0];
    expect(ctx.resume).toHaveBeenCalledTimes(1);
    expect(ctx.oscillators).toHaveLength(0);

    await flushMicrotasks();
    expect(ctx.state).toBe('running');
    expect(ctx.oscillators).toHaveLength(1);
    const keepaliveOsc = ctx.oscillators[0];
    const keepaliveGain = keepaliveOsc.connectedTo[0] as MockGainNode;
    expect(keepaliveOsc.frequency.value).toBe(19_800);
    expect(keepaliveGain.gain.linearRampToValueAtTime).toHaveBeenCalledWith(0.004, ctx.currentTime + 0.04);
  });
});
