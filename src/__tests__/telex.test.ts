import { describe, expect, it } from 'vitest';
import {
  applyTelexKey,
  getNextTelexHintKey,
  wordToTelexSequence,
} from '../engine/telex';

function typeTelex(sequence: string): string {
  let buf = '';
  for (const ch of sequence) {
    buf = applyTelexKey(buf, ch);
  }
  return buf;
}

describe('Vietnamese Telex engine', () => {
  const cases: Array<[string, string]> = [
    ['tiếng', 'tieengs'],
    ['việt', 'vieetj'],
    ['được', 'dduowcj'],
    ['nguyễn', 'nguyeenx'],
    ['trường', 'truowngf'],
    ['khỏe', 'khoer'],
    ['hoàng', 'hoangf'],
    ['quốc', 'quoocs'],
    ['nghĩa', 'nghiax'],
    ['giữ', 'giuwx'],
    ['mười', 'muowif'],
    ['Việt', 'Vieetj'],
    ['Đà', 'Ddaf'],
    ['Nẵng', 'Nawngx'],
    ['bàn', 'banf'],
    ['phím', 'phims'],
    ['nước', 'nuowcs'],
    ['đường', 'dduowngf'],
  ];

  it('converts words to canonical Telex sequence and round-trips accurately', () => {
    for (const [word, expectedSeq] of cases) {
      const seq = wordToTelexSequence(word);
      expect(seq, `wordToTelexSequence(${word})`).toBe(expectedSeq);
      expect(typeTelex(seq), `typeTelex(${seq}) -> ${word}`).toBe(word);
    }
  });

  it('supports typing tone immediately after vowel as well as at end of syllable', () => {
    expect(typeTelex('tieseng')).toBe('tiếng');
    expect(typeTelex('dduwocj')).toBe('được');
    expect(typeTelex('viesetj')).not.toBe('viết'); // sanity: j replaces s
    expect(typeTelex('vieets')).toBe('viết');
    expect(typeTelex('dduowcj')).toBe('được');
    expect(typeTelex('hoafng')).toBe('hoàng');
    expect(typeTelex('nguyexen')).toBe('nguyễn');
  });

  it('computes z tone clearing and exact next hint key', () => {
    expect(typeTelex('tieengsz')).toBe('tiêng');
    expect(getNextTelexHintKey('tiếng', '', '')).toBe('t');
    expect(getNextTelexHintKey('tiếng', 'tiê', 'tiee')).toBe('n');
    expect(getNextTelexHintKey('tiếng', 'tiêng', 'tieeng')).toBe('s');
    expect(getNextTelexHintKey('tiếng', 'tiếng', 'tieengs')).toBe(' ');
  });
});
