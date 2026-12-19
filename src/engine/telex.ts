// Pure Vietnamese Telex composition engine + canonical keystroke hint generator.

type Tone = 0 | 1 | 2 | 3 | 4 | 5; // 0: none, 1: sac (s), 2: huyen (f), 3: hoi (r), 4: nga (x), 5: nang (j)
type BaseVowel = 'a' | 'ă' | 'â' | 'e' | 'ê' | 'i' | 'o' | 'ô' | 'ơ' | 'u' | 'ư' | 'y';

const TONE_KEY_MAP: Record<string, Tone> = {
  s: 1,
  f: 2,
  r: 3,
  x: 4,
  j: 5,
};

const TONE_TO_KEY: Record<Tone, string> = {
  0: '',
  1: 's',
  2: 'f',
  3: 'r',
  4: 'x',
  5: 'j',
};

const VOWEL_TABLE: Record<BaseVowel, readonly [string, string, string, string, string, string]> = {
  a: ['a', 'á', 'à', 'ả', 'ã', 'ạ'],
  ă: ['ă', 'ắ', 'ằ', 'ẳ', 'ẵ', 'ặ'],
  â: ['â', 'ấ', 'ầ', 'ẩ', 'ẫ', 'ậ'],
  e: ['e', 'é', 'è', 'ẻ', 'ẽ', 'ẹ'],
  ê: ['ê', 'ế', 'ề', 'ể', 'ễ', 'ệ'],
  i: ['i', 'í', 'ì', 'ỉ', 'ĩ', 'ị'],
  o: ['o', 'ó', 'ò', 'ỏ', 'õ', 'ọ'],
  ô: ['ô', 'ố', 'ồ', 'ổ', 'ỗ', 'ộ'],
  ơ: ['ơ', 'ớ', 'ờ', 'ở', 'ỡ', 'ợ'],
  u: ['u', 'ú', 'ù', 'ủ', 'ũ', 'ụ'],
  ư: ['ư', 'ứ', 'ừ', 'ử', 'ữ', 'ự'],
  y: ['y', 'ý', 'ỳ', 'ỷ', 'ỹ', 'ỵ'],
};

// Reverse lookup from any single Vietnamese vowel (lowercase) -> { base, tone }
const CHAR_TO_VOWEL = new Map<string, { base: BaseVowel; tone: Tone }>();
for (const [base, forms] of Object.entries(VOWEL_TABLE) as Array<
  [BaseVowel, readonly [string, string, string, string, string, string]]
>) {
  forms.forEach((ch, idx) => {
    CHAR_TO_VOWEL.set(ch, { base, tone: idx as Tone });
  });
}

function isUpper(ch: string): boolean {
  return ch !== ch.toLowerCase() && ch === ch.toUpperCase();
}

function matchCase(ch: string, upper: boolean): string {
  return upper ? ch.toUpperCase() : ch.toLowerCase();
}

function getVowelInfo(ch: string): { base: BaseVowel; tone: Tone; upper: boolean } | null {
  const lower = ch.toLowerCase();
  const info = CHAR_TO_VOWEL.get(lower);
  if (!info) return null;
  return { ...info, upper: isUpper(ch) };
}

function buildVowel(base: BaseVowel, tone: Tone, upper: boolean): string {
  return matchCase(VOWEL_TABLE[base][tone], upper);
}

function getExistingTone(chars: string[]): Tone {
  for (const ch of chars) {
    const info = getVowelInfo(ch);
    if (info && info.tone !== 0) return info.tone;
  }
  return 0;
}

function stripTones(chars: string[]): string[] {
  return chars.map((ch) => {
    const info = getVowelInfo(ch);
    return info ? buildVowel(info.base, 0, info.upper) : ch;
  });
}

/**
 * Finds vowel indices belonging to the syllable nucleus (ignoring initial `qu` / `gi` glides
 * when another vowel follows).
 */
function findNucleusVowelIndices(chars: string[]): number[] {
  const indices: number[] = [];
  for (let i = 0; i < chars.length; i++) {
    if (getVowelInfo(chars[i])) indices.push(i);
  }
  if (indices.length <= 1) return indices;

  const lower = chars.map((c) => c.toLowerCase()).join('');
  // Leading "qu" + vowel -> 'u' is part of onset 'qu'
  if (indices[0] === 1 && lower.startsWith('qu') && indices.length >= 2) {
    return indices.slice(1);
  }
  // Leading "gi" + vowel -> 'i' is part of onset 'gi'
  if (indices[0] === 1 && lower.startsWith('gi') && indices.length >= 2) {
    return indices.slice(1);
  }
  return indices;
}

/**
 * Chooses the standard Vietnamese tone placement index inside `chars`.
 * Uses modern/standard orthography aligned with common Vietnamese words & Unikey (old-style option for oa/oe/uy).
 */
function chooseToneIndex(chars: string[]): number {
  const nucleus = findNucleusVowelIndices(chars);
  if (nucleus.length === 0) return -1;
  if (nucleus.length === 1) return nucleus[0];

  // Priority 1: vowel with circumflex or horn (â, ê, ô, ă, ơ, ư)
  // If both ư and ơ appear (e.g. "ươ", "được", "trường", "mười"), tone ALWAYS goes on ơ.
  const bases = nucleus.map((idx) => getVowelInfo(chars[idx])!.base);
  const oHornIdx = nucleus.find((_, i) => bases[i] === 'ơ');
  const uHornIdx = nucleus.find((_, i) => bases[i] === 'ư');
  if (oHornIdx !== undefined && uHornIdx !== undefined) {
    return oHornIdx;
  }

  for (let i = 0; i < nucleus.length; i++) {
    const b = bases[i];
    if (b === 'â' || b === 'ê' || b === 'ô' || b === 'ă' || b === 'ơ' || b === 'ư') {
      return nucleus[i];
    }
  }

  const lastVowelIdx = nucleus[nucleus.length - 1];
  const hasFinalConsonant = lastVowelIdx < chars.length - 1;

  if (nucleus.length === 2) {
    // If closed syllable (e.g., "toàn", "hoàng", "huyền", "khuya"), tone on 2nd vowel
    if (hasFinalConsonant) return nucleus[1];
    // Open 2-vowel diphthongs: ua, ia, oa, oe, uy...
    const pair = `${bases[0]}${bases[1]}`;
    // "hòa/khỏe/thủy" vs "hoà/khoẻ/thuỷ" — prefer traditional Unikey placement (1st vowel)
    // except "qu" and "gi" already stripped by findNucleusVowelIndices
    if (pair === 'oa' || pair === 'oe' || pair === 'uy') {
      return nucleus[0];
    }
    return nucleus[0];
  }

  // 3+ vowels (e.g. "ngoài", "oai", "uyê", "iêu") -> middle vowel
  return nucleus[1];
}

function reapplyTone(chars: string[], tone: Tone): string[] {
  const clean = stripTones(chars);
  if (tone === 0) return clean;
  const targetIdx = chooseToneIndex(clean);
  if (targetIdx === -1) return clean;
  const info = getVowelInfo(clean[targetIdx]);
  if (!info) return clean;
  clean[targetIdx] = buildVowel(info.base, tone, info.upper);
  return clean;
}

/**
 * Applies a single Telex keystroke onto the current composed Vietnamese word buffer.
 * Supports both tone-at-end (`tieengs`) and tone-after-vowel (`tieseng`),
 * vowel shaping (`aa`, `aw`, `ee`, `oo`, `ow`, `uw`, `uo+w`→`ươ`), `dd`→`đ`, and `z` clear tone.
 */
export function applyTelexKey(currentWord: string, key: string): string {
  if (!key || key.length !== 1) return currentWord;
  const lowerKey = key.toLowerCase();
  const keyIsLetter = /^[a-z]$/i.test(lowerKey);

  // Non-ASCII/non-letter keys simply append
  if (!keyIsLetter) {
    return currentWord + key;
  }

  if (currentWord.length === 0) {
    return key;
  }

  const chars = Array.from(currentWord);
  const lastTone = getExistingTone(chars);

  // 1) Tone clearing with 'z'
  if (lowerKey === 'z' && lastTone !== 0) {
    return stripTones(chars).join('');
  }

  // 2) Tone marks: s, f, r, x, j
  if (lowerKey in TONE_KEY_MAP) {
    const newTone = TONE_KEY_MAP[lowerKey];
    const nucleus = findNucleusVowelIndices(chars);
    if (nucleus.length > 0) {
      // If pressing the exact same tone again, undo tone & append literal key (standard Telex behavior)
      if (lastTone === newTone) {
        return stripTones(chars).join('') + key;
      }
      return reapplyTone(chars, newTone).join('');
    }
    return currentWord + key;
  }

  // 3) 'dd' -> 'đ' (only at the start of the word or immediately after a non-d? Keep clean check on leading d or prev d)
  if (lowerKey === 'd') {
    const first = chars[0];
    if (first.toLowerCase() === 'd') {
      // Find first 'd' at syllable onset
      const next = [...chars];
      next[0] = matchCase('đ', isUpper(first));
      return next.join('');
    }
    const lastIdx = chars.length - 1;
    if (chars[lastIdx].toLowerCase() === 'd') {
      const next = [...chars];
      next[lastIdx] = matchCase('đ', isUpper(chars[lastIdx]));
      return next.join('');
    }
  }

  // 4) Doubled vowels: aa -> â, ee -> ê, oo -> ô
  if (lowerKey === 'a' || lowerKey === 'e' || lowerKey === 'o') {
    const nucleus = findNucleusVowelIndices(chars);
    for (let i = nucleus.length - 1; i >= 0; i--) {
      const idx = nucleus[i];
      const info = getVowelInfo(chars[idx])!;
      if (lowerKey === 'a' && info.base === 'a') {
        const next = [...chars];
        next[idx] = buildVowel('â', info.tone, info.upper);
        return reapplyTone(next, lastTone).join('');
      }
      if (lowerKey === 'e' && info.base === 'e') {
        const next = [...chars];
        next[idx] = buildVowel('ê', info.tone, info.upper);
        return reapplyTone(next, lastTone).join('');
      }
      if (lowerKey === 'o' && info.base === 'o') {
        const next = [...chars];
        next[idx] = buildVowel('ô', info.tone, info.upper);
        return reapplyTone(next, lastTone).join('');
      }
    }
  }

  // 5) 'w' modifier: aw -> ă, ow -> ơ, uw -> ư, uo+w -> ươ (plus standalone w -> ư if right after consonant/start)
  if (lowerKey === 'w') {
    const nucleus = findNucleusVowelIndices(chars);

    // Check for 'uo' or 'ưo' -> 'ươ' (handles được, trường, người, mười, nước)
    for (let i = 0; i < nucleus.length - 1; i++) {
      const idx1 = nucleus[i];
      const idx2 = nucleus[i + 1];
      if (idx2 === idx1 + 1) {
        const v1 = getVowelInfo(chars[idx1])!;
        const v2 = getVowelInfo(chars[idx2])!;
        if (
          (v1.base === 'u' || v1.base === 'ư') &&
          (v2.base === 'o' || v2.base === 'ơ') &&
          !(v1.base === 'ư' && v2.base === 'ơ')
        ) {
          const next = [...chars];
          next[idx1] = buildVowel('ư', 0, v1.upper);
          next[idx2] = buildVowel('ơ', 0, v2.upper);
          return reapplyTone(next, lastTone).join('');
        }
      }
    }

    // Single vowel transform: prefer last transformable vowel in nucleus
    for (let i = nucleus.length - 1; i >= 0; i--) {
      const idx = nucleus[i];
      const info = getVowelInfo(chars[idx])!;
      if (info.base === 'a') {
        const next = [...chars];
        next[idx] = buildVowel('ă', 0, info.upper);
        return reapplyTone(next, lastTone).join('');
      }
      if (info.base === 'o') {
        const next = [...chars];
        next[idx] = buildVowel('ơ', 0, info.upper);
        return reapplyTone(next, lastTone).join('');
      }
      if (info.base === 'u') {
        const next = [...chars];
        next[idx] = buildVowel('ư', 0, info.upper);
        return reapplyTone(next, lastTone).join('');
      }
    }

    // Wait: standalone 'w' after consonants like 'tr', 'nh', or empty isn't strictly needed here
    // except e.g. typing 'ư' -> wait, 'u' + 'w' is cleaner and matches canonical sequence.
    // Still support consonant + 'w' -> consonant + 'ư' for common fast Telex users.
    const lastChar = chars[chars.length - 1].toLowerCase();
    if (!CHAR_TO_VOWEL.has(lastChar) && /^[bcdfghklmnpqrstvxđ]$/.test(lastChar)) {
      return currentWord + matchCase('ư', isUpper(key));
    }
  }

  // 6) Default: append the character, auto-promote 'ưo' + consonant -> 'ươ', and re-balance tone position
  const appended = [...chars, key];
  if (lowerKey !== 'w' && !getVowelInfo(key) && appended.length >= 3) {
    // Check if syllable has 'ưo' followed by a final consonant (e.g. "đưoc" -> "đươc" for dduwocj)
    const nIdx = findNucleusVowelIndices(appended);
    for (let i = 0; i < nIdx.length - 1; i++) {
      const i1 = nIdx[i];
      const i2 = nIdx[i + 1];
      if (i2 === i1 + 1) {
        const v1 = getVowelInfo(appended[i1])!;
        const v2 = getVowelInfo(appended[i2])!;
        if (v1.base === 'ư' && v2.base === 'o') {
          appended[i2] = buildVowel('ơ', v2.tone, v2.upper);
          return reapplyTone(appended, lastTone).join('');
        }
      }
    }
  }
  if (lastTone !== 0) {
    return reapplyTone(appended, lastTone).join('');
  }
  return appended.join('');
}

/**
 * Converts a full Vietnamese word (e.g. "tiếng", "được", "Nguyễn") into its canonical
 * Telex keystroke sequence ("tieengs", "dduowcj", "Nguyeenx") so the virtual SplitKeyboard
 * can guide every single keystroke.
 */
export function wordToTelexSequence(word: string): string {
  const chars = Array.from(word);
  let out = '';
  let tone: Tone = 0;
  let hasUoHornPair = false;

  // Detect 'ươ' pair so we emit 'uow' cleanly once instead of 'uwow'
  const lowerBases = chars.map((c) => {
    const v = getVowelInfo(c);
    return v ? v.base : c.toLowerCase();
  });

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const upper = isUpper(ch);
    const lower = ch.toLowerCase();

    if (lower === 'đ') {
      out += upper ? 'Dd' : 'dd';
      continue;
    }

    const info = getVowelInfo(ch);
    if (!info) {
      out += ch;
      continue;
    }

    if (info.tone !== 0) tone = info.tone;

    // Handle 'ươ' digraph as 'uow'
    if (info.base === 'ư' && lowerBases[i + 1] === 'ơ') {
      out += upper ? 'U' : 'u';
      hasUoHornPair = true;
      continue;
    }
    if (info.base === 'ơ' && hasUoHornPair) {
      out += (upper ? 'O' : 'o') + 'w';
      hasUoHornPair = false;
      continue;
    }

    switch (info.base) {
      case 'â':
        out += upper ? 'Aa' : 'aa';
        break;
      case 'ă':
        out += upper ? 'Aw' : 'aw';
        break;
      case 'ê':
        out += upper ? 'Ee' : 'ee';
        break;
      case 'ô':
        out += upper ? 'Oo' : 'oo';
        break;
      case 'ơ':
        out += upper ? 'Ow' : 'ow';
        break;
      case 'ư':
        out += upper ? 'Uw' : 'uw';
        break;
      default:
        out += matchCase(info.base, upper);
        break;
    }
  }

  if (tone !== 0) {
    out += TONE_TO_KEY[tone];
  }

  return out;
}

/**
 * Returns the next physical Colemak-DH key needed to complete `targetWord`
 * given the user's current composed word and raw Telex keystrokes.
 */
export function getNextTelexHintKey(
  targetWord: string,
  currentComposed: string,
  rawTyped: string,
): string | null {
  if (currentComposed === targetWord) return ' ';

  const canonical = wordToTelexSequence(targetWord);
  if (canonical.toLowerCase().startsWith(rawTyped.toLowerCase()) && rawTyped.length < canonical.length) {
    return canonical[rawTyped.length];
  }

  // If user typed in a slightly different valid Telex order (e.g. tone early),
  // guide toward the first differing base/shape or missing tone key.
  const targetChars = Array.from(targetWord);
  const currentChars = Array.from(currentComposed);

  if (currentChars.length < targetChars.length) {
    const nextTargetChar = targetChars[currentChars.length];
    const seq = wordToTelexSequence(nextTargetChar);
    return seq[0] ?? nextTargetChar;
  }

  // If same length, check if only tone differs
  const targetTone = getExistingTone(targetChars);
  const currentTone = getExistingTone(currentChars);
  if (targetTone !== currentTone && targetTone !== 0) {
    return TONE_TO_KEY[targetTone];
  }

  return canonical[rawTyped.length] ?? null;
}

/**
 * Splits a Vietnamese text string into word tokens while preserving punctuation/spaces.
 * In Vietnamese typing mode, users match word-by-word (punctuation stays attached or separate).
 */
export interface VietnameseToken {
  word: string;
  trailing: string; // whitespace/newline following the word
  startOffset: number; // character offset in original text
}

export function tokenizeVietnameseText(text: string): VietnameseToken[] {
  const tokens: VietnameseToken[] = [];
  const regex = /(\S+)(\s*)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    tokens.push({
      word: match[1],
      trailing: match[2],
      startOffset: match.index,
    });
  }
  return tokens;
}
