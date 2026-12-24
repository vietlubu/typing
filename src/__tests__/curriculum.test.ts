import { describe, expect, it } from 'vitest';
import { CURRICULUM_LESSONS, CURRICULUM_SECTIONS } from '../data/curriculum';
import { applyTelexKey, tokenizeVietnameseText, wordToTelexSequence } from '../engine/telex';

describe('curriculum integrity', () => {
  it('has unique IDs, sequential indices, known sections and sane targets', () => {
    const sectionIds = new Set(CURRICULUM_SECTIONS.map((s) => s.id));
    const ids = new Set<string>();
    CURRICULUM_LESSONS.forEach((lesson, i) => {
      expect(ids.has(lesson.id)).toBe(false);
      ids.add(lesson.id);
      expect(sectionIds.has(lesson.sectionId)).toBe(true);
      expect(lesson.index).toBe(i + 1);
      expect(lesson.text.trim().length).toBeGreaterThan(10);
      expect(lesson.targetWpm).toBeGreaterThan(0);
      expect(lesson.minAccuracy).toBeGreaterThanOrEqual(80);
      expect(lesson.minAccuracy).toBeLessThanOrEqual(100);
    });
  });

  it('only asks for keys already introduced, and practises every new key', () => {
    const unlocked = new Set<string>([' ', '\n']);

    for (const lesson of CURRICULUM_LESSONS) {
      if (lesson.mode === 'vietnamese') continue; // Telex reuses letter keys as modifiers
      for (const k of lesson.newKeys) unlocked.add(k);

      const locked = [...new Set(lesson.text)].filter(
        (ch) => !unlocked.has(/[A-Z]/.test(ch) ? 'shift' : ch),
      );
      expect(locked, `${lesson.id} (${lesson.title}) uses locked chars`).toEqual([]);

      for (const k of lesson.newKeys) {
        const uses = [...lesson.text].filter((ch) =>
          k === 'shift' ? /[A-Z]/.test(ch) : ch.toLowerCase() === k,
        ).length;
        expect(uses, `${lesson.id} barely practises "${k}"`).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('keeps the bar flat for new letters and raises it only with consolidation', () => {
    const alpha = CURRICULUM_LESSONS.filter((l) =>
      ['sec-1', 'sec-2', 'sec-3'].includes(l.sectionId),
    );
    const newKeyBars = alpha
      .filter((l) => l.newKeys.length > 0)
      .map((l) => `${l.targetWpm}@${l.minAccuracy}`);
    expect(new Set(newKeyBars).size).toBe(1);

    let prevReview = 0;
    for (const section of CURRICULUM_SECTIONS.slice(0, 3)) {
      const lessons = alpha.filter((l) => l.sectionId === section.id);
      const [learn] = lessons.filter((l) => l.newKeys.length > 0);
      const practice = lessons.filter((l) => l.newKeys.length === 0 && !l.isReview);
      const [review] = lessons.filter((l) => l.isReview);

      expect(
        new Set(practice.map((l) => l.targetWpm)).size,
        `${section.id} practice bars`,
      ).toBe(1);
      expect(practice[0].targetWpm).toBeGreaterThan(learn.targetWpm);
      expect(review.targetWpm).toBeGreaterThan(practice[0].targetWpm);
      expect(review.targetWpm).toBeGreaterThan(prevReview);
      prevReview = review.targetWpm;
    }
  });

  it('can type every Vietnamese lesson word with its Telex hint sequence', () => {
    for (const lesson of CURRICULUM_LESSONS.filter((l) => l.mode === 'vietnamese')) {
      for (const { word } of tokenizeVietnameseText(lesson.text)) {
        const typed = [...wordToTelexSequence(word)].reduce(applyTelexKey, '');
        expect(typed, `${lesson.id}: ${word}`).toBe(word);
      }
    }
  });
});
