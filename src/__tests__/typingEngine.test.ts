import { describe, expect, it } from 'vitest';
import { mapKeyboardEventToChar, resolveTargetKey } from '../data/keyboardLayout';
import {
  calculateAccuracy,
  calculateNetWpm,
  calculateStars,
  getCharClasses,
  getStarHint,
  getWeakestKeys,
  recordKeySample,
  resolveTypedCharStatus,
  resolveViWordResult,
  skipLeadingIndentation,
} from '../engine/typingEngine';
import { calculateStreak } from '../engine/storage';

describe('typingEngine & Colemak-DH Matrix remapper', () => {
  it('remaps physical QWERTY codes to exact Colemak-DH Matrix (NO Angle Mod)', () => {
    const map = (code: string, shiftKey = false) =>
      mapKeyboardEventToChar({ code, key: '', shiftKey }, true);

    expect(map('KeyS')).toBe('r');
    expect(map('KeyD')).toBe('s');
    expect(map('KeyF')).toBe('t');
    expect(map('KeyV')).toBe('d');
    expect(map('KeyM')).toBe('h');
    expect(map('KeyH')).toBe('m');
    expect(map('KeyJ')).toBe('n');
    expect(map('KeyK')).toBe('e');
    expect(map('KeyL')).toBe('i');
    expect(map('Semicolon')).toBe('o');
    expect(map('KeyC')).toBe('c');
    expect(map('KeyB')).toBe('v');
    expect(map('KeyN')).toBe('k');
    expect(map('KeyV', true)).toBe('D');
    expect(map('KeyM', true)).toBe('H');
  });

  it('passes event.key straight through when emulation is off', () => {
    expect(
      mapKeyboardEventToChar({ code: 'KeyS', key: 'x', shiftKey: false }, false),
    ).toBe('x');
  });

  it('resolves split Sym layer hints on 3x6 and direct number keys on 4x6', () => {
    const on3x6 = resolveTargetKey('{', 'split-3x6', 'right');
    expect(on3x6.needsSymLayer).toBe(true);
    expect(on3x6.keyId).toBe('k-v');

    const numOn4x6 = resolveTargetKey('4', 'split-4x6', 'right');
    expect(numOn4x6.needsSymLayer).toBe(false);
    expect(numOn4x6.keyId).toBe('num-4');

    const upperD = resolveTargetKey('D', 'split-3x6', 'right');
    expect(upperD.needsShift).toBe(true);
    expect(upperD.shiftFinger).toBe('RP');

    const bksp3x6 = resolveTargetKey('Backspace', 'split-3x6', 'right');
    expect(bksp3x6.keyId).toBe('rt-bksp');
    expect(bksp3x6.finger).toBe('RT');
    expect(bksp3x6.displayLabel).toBe('Bksp ⌫');

    const bksp3x5 = resolveTargetKey('Backspace', 'split-3x5', 'left');
    expect(bksp3x5.keyId).toBe('rt-bksp');
    expect(bksp3x5.finger).toBe('RT');
  });

  it('resolves exact Keyball 61 bindings from user VIA layout JSON', () => {
    const bksp = resolveTargetKey('Backspace', 'keyball61');
    expect(bksp.keyId).toBe('kb61-l-bksp');
    expect(bksp.finger).toBe('LP');

    const enter = resolveTargetKey('\n', 'keyball61');
    expect(enter.keyId).toBe('kb61-r-enter');
    expect(enter.finger).toBe('RP');

    const space = resolveTargetKey(' ', 'keyball61');
    expect(space.keyId).toBe('kb61-r-space');
    expect(space.finger).toBe('RT');

    const quote = resolveTargetKey("'", 'keyball61');
    expect(quote.keyId).toBe('kb61-r-quote');
    expect(quote.needsSymLayer).toBe(false);

    const minus = resolveTargetKey('-', 'keyball61');
    expect(minus.keyId).toBe('kb61-l-minus');
    expect(minus.needsSymLayer).toBe(false);

    const eql = resolveTargetKey('=', 'keyball61');
    expect(eql.keyId).toBe('kb61-r-eql');
    expect(eql.needsSymLayer).toBe(false);

    const lbrace = resolveTargetKey('{', 'keyball61');
    expect(lbrace.keyId).toBe('kb61-s');
    expect(lbrace.needsSymLayer).toBe(true);
    expect(lbrace.symKeyId).toBe('kb61-r-l3');
    expect(lbrace.symNote).toBe('L3 + S');

    const rbrace = resolveTargetKey('}', 'keyball61');
    expect(rbrace.keyId).toBe('kb61-e');
    expect(rbrace.needsSymLayer).toBe(true);

    const lbrack = resolveTargetKey('[', 'keyball61');
    expect(lbrack.keyId).toBe('kb61-g');
    const rbrack = resolveTargetKey(']', 'keyball61');
    expect(rbrack.keyId).toBe('kb61-m');

    const bslash = resolveTargetKey('\\', 'keyball61');
    expect(bslash.keyId).toBe('kb61-v');
    const grave = resolveTargetKey('`', 'keyball61');
    expect(grave.keyId).toBe('kb61-l-grv');
    expect(grave.needsSymLayer).toBe(false);
    const tilde = resolveTargetKey('~', 'keyball61');
    expect(tilde.keyId).toBe('kb61-l-grv');
    expect(tilde.needsShift).toBe(true);
    const lt = resolveTargetKey('<', 'keyball61');
    expect(lt.keyId).toBe('kb61-comma');
    const gt = resolveTargetKey('>', 'keyball61');
    expect(gt.keyId).toBe('kb61-period');
    const pipe = resolveTargetKey('|', 'keyball61');
    expect(pipe.keyId).toBe('kb61-r-pipe');

    // Opposite-hand Shift on Keyball 61:
    // Right-hand char 'N' uses left thumb Shift (LT); left-hand char 'D' uses right pinky Shift (RP)
    const upperN = resolveTargetKey('N', 'keyball61');
    expect(upperN.shiftKeyId).toBe('kb61-l-rshift');
    expect(upperN.shiftFinger).toBe('LT');

    const upperD = resolveTargetKey('D', 'keyball61');
    expect(upperD.shiftKeyId).toBe('kb61-r-shift');
    expect(upperD.shiftFinger).toBe('RP');
  });

  it('calculates WPM, accuracy, beginner-friendly star ratings, and skips code indentation', () => {
    expect(calculateNetWpm(250, 60000)).toBe(50);
    expect(calculateAccuracy(95, 5)).toBe(95);

    // Exact target hits earn 5 stars
    expect(calculateStars(30, 92, 30, 92)).toBe(5);
    expect(calculateStars(20, 90, 20, 90)).toBe(5);

    // User's Lesson 1 scenario (28 WPM, 89.2% CX) earns 4 stars under both 90% and 92% targets
    expect(calculateStars(28, 89.2, 20, 90)).toBe(4);
    expect(calculateStars(28, 89.2, 20, 92)).toBe(4);

    // Careful slow beginner
    expect(calculateStars(15, 92, 20, 90)).toBe(4);
    expect(calculateStars(10, 92, 20, 90)).toBe(3);

    // Balanced pass
    expect(calculateStars(15, 85, 20, 90)).toBe(3);

    // Fast & sloppy
    expect(calculateStars(30, 80, 20, 90)).toBe(2);

    // Heavy errors
    expect(calculateStars(12, 70, 20, 90)).toBe(1);

    const code = 'fn() {\n    return 1;\n}';
    expect(skipLeadingIndentation(code, 7)).toBe(11);
    expect(skipLeadingIndentation(code, 3)).toBe(3);
  });

  it('keeps calculateStars strictly monotonic across WPM and accuracy grids', () => {
    for (const [targetWpm, minAccuracy] of [
      [20, 90],
      [28, 92],
      [34, 93],
    ]) {
      for (let acc = 60; acc <= 100; acc++) {
        let prevByWpm = 0;
        for (let wpm = 0; wpm <= 60; wpm += 2) {
          const stars = calculateStars(wpm, acc, targetWpm, minAccuracy);
          expect(stars).toBeGreaterThanOrEqual(prevByWpm);
          prevByWpm = stars;
        }
      }
      for (let wpm = 0; wpm <= 60; wpm += 2) {
        let prevByAcc = 0;
        for (let acc = 60; acc <= 100; acc++) {
          const stars = calculateStars(wpm, acc, targetWpm, minAccuracy);
          expect(stars).toBeGreaterThanOrEqual(prevByAcc);
          prevByAcc = stars;
        }
      }
    }
  });

  it('returns clear Vietnamese star hints across all 5 star tiers', () => {
    // 5 stars
    expect(getStarHint(20, 90, 20, 90)).toContain('Đạt trọn mục tiêu bài học');
    // 4 stars (missing accuracy)
    expect(getStarHint(28, 89.2, 20, 90)).toBe(
      'Chỉ thiếu 0.8% chính xác để đạt 5 sao (MT 90%)',
    );
    // 4 stars (missing WPM)
    expect(getStarHint(15, 92, 20, 90)).toBe(
      'Chính xác đạt chuẩn — tăng thêm 5 WPM để đạt 5 sao (MT 20 WPM)',
    );
    // 3 stars (accuracy met, slow WPM)
    expect(getStarHint(10, 92, 20, 90)).toBe(
      'Gõ rất chắc tay! Đạt 15 WPM để lên 4 sao, 20 WPM để đạt 5 sao',
    );
    // 3 stars (fast WPM, below fourStarAccuracy)
    expect(getStarHint(25, 83, 20, 90)).toBe(
      'Tốc độ tốt — nâng chính xác lên 86% (4 sao) hoặc 90% (5 sao)',
    );
    // 3 stars (balanced)
    expect(getStarHint(15, 86, 20, 90)).toBe(
      'Đạt 20 WPM & 90% CX để đạt 5 sao',
    );
    // 2 stars (below threeStarAccuracy)
    expect(getStarHint(30, 80, 20, 90)).toBe(
      'Giảm tốc nhẹ để nâng chính xác lên 82% (3 sao) hoặc 90% (5 sao)',
    );
    // 2 stars (accuracy >= threeStarAccuracy, low WPM)
    expect(getStarHint(8, 83, 20, 90)).toBe(
      'Tăng nhịp lên 10 WPM với chính xác 86% để lên 3 sao',
    );
    // 1 star
    expect(getStarHint(12, 70, 20, 90)).toBe(
      'Ưu tiên gõ chậm và đúng ngón — đạt ≥ 75% CX để lên 2 sao',
    );
  });

  it('tracks key samples, clamps pauses > 2500ms, and detects weakest keys', () => {
    let stats = {};
    stats = recordKeySample(stats, 'd', true, 180);
    stats = recordKeySample(stats, 'd', false, 180);
    stats = recordKeySample(stats, 'd', false, 5000);
    stats = recordKeySample(stats, 't', true, 120);
    stats = recordKeySample(stats, 't', true, 110);
    stats = recordKeySample(stats, 't', true, 130);

    const weak = getWeakestKeys(stats, 3, 3);
    expect(weak[0].key).toBe('d');
    expect(weak[0].errorRate).toBeCloseTo(66.7, 1);
  });

  it('calculates daily streaks accurately', () => {
    const today = new Date(2026, 11, 19);
    expect(calculateStreak(['2026-12-17', '2026-12-18', '2026-12-19'], today)).toBe(3);
    expect(calculateStreak(['2026-12-17', '2026-12-18'], today)).toBe(2);
    expect(calculateStreak(['2026-12-10'], today)).toBe(0);
  });
});

describe('3-state highlight status & class helpers', () => {
  it('resolves typed char statuses (correct / error / corrected)', () => {
    expect(resolveTypedCharStatus(true, false)).toBe('correct');
    expect(resolveTypedCharStatus(false, false)).toBe('error');
    expect(resolveTypedCharStatus(false, true)).toBe('error');
    expect(resolveTypedCharStatus(true, true)).toBe('corrected');
  });

  it('resolves Vietnamese word results (ok / err / corrected)', () => {
    expect(resolveViWordResult(true, false)).toBe('ok');
    expect(resolveViWordResult(false, false)).toBe('err');
    expect(resolveViWordResult(false, true)).toBe('err');
    expect(resolveViWordResult(true, true)).toBe('corrected');
  });

  it('builds expected CSS class lists for all char states and whitespace', () => {
    expect(getCharClasses('a', null, false, false)).toEqual(['ch']);
    expect(getCharClasses('a', null, true, false)).toEqual(['ch', 'ch-current']);
    expect(getCharClasses('a', null, true, true)).toEqual(['ch', 'ch-current-error']);
    expect(getCharClasses('a', 'correct', false, false)).toEqual(['ch', 'ch-correct']);
    expect(getCharClasses('a', 'error', false, false)).toEqual(['ch', 'ch-error']);
    expect(getCharClasses('a', 'corrected', false, false)).toEqual(['ch', 'ch-corrected']);
    expect(getCharClasses(' ', 'indent', false, false)).toEqual(['ch', 'ch-indent', 'ch-space']);
    expect(getCharClasses('\n', 'correct', false, false)).toEqual(['ch', 'ch-correct', 'ch-newline']);
  });
});
