import { describe, expect, it } from 'vitest';
import { CURRICULUM_LESSONS, CURRICULUM_SECTIONS } from '../data/curriculum';

describe('curriculum integrity', () => {
  it('has 6 sections and 36 lessons with unique IDs and sequential indices', () => {
    expect(CURRICULUM_SECTIONS).toHaveLength(6);
    expect(CURRICULUM_LESSONS).toHaveLength(36);

    const ids = new Set<string>();
    CURRICULUM_LESSONS.forEach((lesson, i) => {
      expect(ids.has(lesson.id)).toBe(false);
      ids.add(lesson.id);
      expect(lesson.index).toBe(i + 1);
      expect(lesson.text.trim().length).toBeGreaterThan(10);
      expect(lesson.targetWpm).toBeGreaterThan(0);
      expect(lesson.minAccuracy).toBeGreaterThanOrEqual(80);
      expect(lesson.minAccuracy).toBeLessThanOrEqual(100);
    });
  });

  it('strictly enforces key purity across Sections 1–3 (only unlocked keys + space)', () => {
    const unlocked = new Set<string>([' ']);
    const phase1to3 = CURRICULUM_LESSONS.filter((l) =>
      ['sec-1', 'sec-2', 'sec-3'].includes(l.sectionId),
    );
    expect(phase1to3).toHaveLength(21);

    for (const lesson of phase1to3) {
      for (const k of lesson.newKeys) {
        unlocked.add(k.toLowerCase());
      }
      const forbidden: string[] = [];
      for (const ch of lesson.text) {
        if (!unlocked.has(ch)) {
          forbidden.push(ch);
        }
      }
      expect(
        forbidden,
        `Lesson ${lesson.id} (${lesson.title}) contains locked chars: ${Array.from(new Set(forbidden)).join(', ')}`,
      ).toEqual([]);
    }
  });
});
