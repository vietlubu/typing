import { describe, expect, it } from 'vitest';
import { generateDrillLesson } from '../engine/drillGenerator';
import { recordKeySample } from '../engine/typingEngine';

describe('drillGenerator', () => {
  it('generates requested word count for English drill', () => {
    const drill = generateDrillLesson({
      type: 'english',
      wordCount: 30,
      poolSize: 200,
      punctuation: true,
      seed: 42,
    });
    const words = drill.text.split(' ');
    expect(words).toHaveLength(30);
    expect(drill.isCustomDrill).toBe(true);
    expect(drill.text.endsWith('.')).toBe(true);
  });

  it('generates targeted weak-key drills prioritizing low-accuracy keys', () => {
    let keyStats = {};
    for (let i = 0; i < 6; i++) {
      keyStats = recordKeySample(keyStats, 'q', false, 200);
      keyStats = recordKeySample(keyStats, 'z', false, 200);
    }
    const drill = generateDrillLesson({
      type: 'weak-keys',
      wordCount: 25,
      keyStats,
      seed: 7,
    });
    expect(drill.newKeys).toContain('q');
    expect(drill.newKeys).toContain('z');
    expect(drill.text.toLowerCase()).toMatch(/[qz]/);
  });

  it('generates roll, SFB, DH, code, and Vietnamese drills', () => {
    expect(generateDrillLesson({ type: 'rolls', wordCount: 20, seed: 1 }).text.split(' ')).toHaveLength(20);
    expect(generateDrillLesson({ type: 'sfb', wordCount: 20, seed: 2 }).text.split(' ')).toHaveLength(20);
    expect(generateDrillLesson({ type: 'dh-muscle', wordCount: 20, seed: 3 }).text.split(' ')).toHaveLength(20);

    const code = generateDrillLesson({ type: 'code', codeLanguage: 'typescript', seed: 4 });
    expect(code.mode).toBe('code');
    expect(code.text.length).toBeGreaterThan(20);

    const vi = generateDrillLesson({ type: 'vietnamese', vietnameseStyle: 'sentences', seed: 5 });
    expect(vi.mode).toBe('vietnamese');
    expect(vi.text.length).toBeGreaterThan(20);
  });
});
