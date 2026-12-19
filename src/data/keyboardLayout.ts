import type {
  FingerId,
  FingerInfo,
  HandSide,
  KeyboardPreset,
  KeyDefinition,
  SpaceThumb,
  TargetKeyHint,
} from '../types';

export const FINGER_INFO: Record<FingerId, FingerInfo> = {
  LP: {
    id: 'LP',
    label: 'Ngón út trái',
    shortLabel: 'Út T',
    hand: 'left',
    homeKey: 'A',
    colorVar: 'var(--finger-lp)',
  },
  LR: {
    id: 'LR',
    label: 'Ngón áp út trái',
    shortLabel: 'Áp út T',
    hand: 'left',
    homeKey: 'R',
    colorVar: 'var(--finger-lr)',
  },
  LM: {
    id: 'LM',
    label: 'Ngón giữa trái',
    shortLabel: 'Giữa T',
    hand: 'left',
    homeKey: 'S',
    colorVar: 'var(--finger-lm)',
  },
  LI: {
    id: 'LI',
    label: 'Ngón trỏ trái',
    shortLabel: 'Trỏ T',
    hand: 'left',
    homeKey: 'T',
    colorVar: 'var(--finger-li)',
  },
  LT: {
    id: 'LT',
    label: 'Ngón cái trái',
    shortLabel: 'Cái T',
    hand: 'left',
    homeKey: 'Sym',
    colorVar: 'var(--finger-lt)',
  },
  RT: {
    id: 'RT',
    label: 'Ngón cái phải',
    shortLabel: 'Cái P',
    hand: 'right',
    homeKey: 'Space',
    colorVar: 'var(--finger-rt)',
  },
  RI: {
    id: 'RI',
    label: 'Ngón trỏ phải',
    shortLabel: 'Trỏ P',
    hand: 'right',
    homeKey: 'N',
    colorVar: 'var(--finger-ri)',
  },
  RM: {
    id: 'RM',
    label: 'Ngón giữa phải',
    shortLabel: 'Giữa P',
    hand: 'right',
    homeKey: 'E',
    colorVar: 'var(--finger-rm)',
  },
  RR: {
    id: 'RR',
    label: 'Ngón áp út phải',
    shortLabel: 'Áp út P',
    hand: 'right',
    homeKey: 'I',
    colorVar: 'var(--finger-rr)',
  },
  RP: {
    id: 'RP',
    label: 'Ngón út phải',
    shortLabel: 'Út P',
    hand: 'right',
    homeKey: 'O',
    colorVar: 'var(--finger-rp)',
  },
};

export interface PresetMeta {
  id: KeyboardPreset;
  label: string;
  shortLabel: string;
  description: string;
  keyCount: number;
  hasNumRow: boolean;
  hasOuterCols: boolean;
  hasStagger: boolean;
}

export const KEYBOARD_PRESETS: Record<KeyboardPreset, PresetMeta> = {
  keyball61: {
    id: 'keyball61',
    label: 'Keyball 61 (Layout của bạn)',
    shortLabel: 'Keyball61',
    description: 'Khớp file VIA keyball61_colemak_dh.layout.json — có hàng số, bi lăn & Layer 3',
    keyCount: 61,
    hasNumRow: true,
    hasOuterCols: true,
    hasStagger: true,
  },
  'split-3x6': {
    id: 'split-3x6',
    label: 'Split 42 phím (3×6)',
    shortLabel: '42-key',
    description: 'Corne 6 cột — mặc định phổ biến nhất cho Colemak-DH',
    keyCount: 42,
    hasNumRow: false,
    hasOuterCols: true,
    hasStagger: true,
  },
  'split-3x5': {
    id: 'split-3x5',
    label: 'Split 36 phím (3×5)',
    shortLabel: '36-key',
    description: 'Corne 5 cột / Ferris Sweep — tối giản, dùng Layer mạnh',
    keyCount: 36,
    hasNumRow: false,
    hasOuterCols: false,
    hasStagger: true,
  },
  'split-4x6': {
    id: 'split-4x6',
    label: 'Split 58 phím (4×6)',
    shortLabel: '58-key',
    description: 'Sofle / Lily58 / Moonlander — có sẵn hàng phím số',
    keyCount: 58,
    hasNumRow: true,
    hasOuterCols: true,
    hasStagger: true,
  },
  ortho: {
    id: 'ortho',
    label: 'Ortholinear (Ma trận)',
    shortLabel: 'Ortho',
    description: 'Lưới phím thẳng hàng, độ lệch cột bằng 0 (Planck / Preonic)',
    keyCount: 42,
    hasNumRow: false,
    hasOuterCols: true,
    hasStagger: false,
  },
};

// Exact Colemak-DH Matrix stagger (px) per column inside each half.
// Left half columns: 0=outer, 1=pinky, 2=ring, 3=middle, 4=index, 5=inner-index
// Right half columns: 0=inner-index, 1=index, 2=middle, 3=ring, 4=pinky, 5=outer
export const LEFT_COLUMN_STAGGER: Record<number, number> = {
  0: 14,
  1: 12,
  2: 4,
  3: 0,
  4: 5,
  5: 9,
};

export const RIGHT_COLUMN_STAGGER: Record<number, number> = {
  0: 9,
  1: 5,
  2: 0,
  3: 4,
  4: 12,
  5: 14,
};

export function getColumnStagger(
  hand: HandSide,
  col: number,
  preset: KeyboardPreset,
): number {
  if (!KEYBOARD_PRESETS[preset].hasStagger) return 0;
  return hand === 'left'
    ? (LEFT_COLUMN_STAGGER[col] ?? 0)
    : (RIGHT_COLUMN_STAGGER[col] ?? 0);
}

// ---------------------------------------------------------------------------
// Key Definitions (Colemak-DH Matrix — NO Angle Mod)
// ---------------------------------------------------------------------------

export const LEFT_NUM_ROW: KeyDefinition[] = [
  { id: 'num-grave', label: '`', shiftLabel: '~', char: '`', shiftChar: '~', finger: 'LP', hand: 'left', col: 0, row: 'num', isOuter: true, isNumRow: true },
  { id: 'num-1', label: '1', shiftLabel: '!', char: '1', shiftChar: '!', finger: 'LP', hand: 'left', col: 1, row: 'num', isNumRow: true },
  { id: 'num-2', label: '2', shiftLabel: '@', char: '2', shiftChar: '@', finger: 'LR', hand: 'left', col: 2, row: 'num', isNumRow: true },
  { id: 'num-3', label: '3', shiftLabel: '#', char: '3', shiftChar: '#', finger: 'LM', hand: 'left', col: 3, row: 'num', isNumRow: true },
  { id: 'num-4', label: '4', shiftLabel: '$', char: '4', shiftChar: '$', finger: 'LI', hand: 'left', col: 4, row: 'num', isNumRow: true },
  { id: 'num-5', label: '5', shiftLabel: '%', char: '5', shiftChar: '%', finger: 'LI', hand: 'left', col: 5, row: 'num', isNumRow: true },
];

export const RIGHT_NUM_ROW: KeyDefinition[] = [
  { id: 'num-6', label: '6', shiftLabel: '^', char: '6', shiftChar: '^', finger: 'RI', hand: 'right', col: 0, row: 'num', isNumRow: true },
  { id: 'num-7', label: '7', shiftLabel: '&', char: '7', shiftChar: '&', finger: 'RI', hand: 'right', col: 1, row: 'num', isNumRow: true },
  { id: 'num-8', label: '8', shiftLabel: '*', char: '8', shiftChar: '*', finger: 'RM', hand: 'right', col: 2, row: 'num', isNumRow: true },
  { id: 'num-9', label: '9', shiftLabel: '(', char: '9', shiftChar: '(', finger: 'RR', hand: 'right', col: 3, row: 'num', isNumRow: true },
  { id: 'num-0', label: '0', shiftLabel: ')', char: '0', shiftChar: ')', finger: 'RP', hand: 'right', col: 4, row: 'num', isNumRow: true },
  { id: 'num-minus', label: '-', shiftLabel: '_', char: '-', shiftChar: '_', finger: 'RP', hand: 'right', col: 5, row: 'num', isOuter: true, isNumRow: true },
];

export const LEFT_ALPHA_ROWS: KeyDefinition[][] = [
  // Top row: [Tab], Q W F P B
  [
    { id: 'l-tab', label: 'Tab', char: '\t', finger: 'LP', hand: 'left', col: 0, row: 'top', isOuter: true, special: 'tab' },
    { id: 'k-q', label: 'Q', char: 'q', shiftChar: 'Q', finger: 'LP', hand: 'left', col: 1, row: 'top', symbolLayerLabel: '!' },
    { id: 'k-w', label: 'W', char: 'w', shiftChar: 'W', finger: 'LR', hand: 'left', col: 2, row: 'top', symbolLayerLabel: '@' },
    { id: 'k-f', label: 'F', char: 'f', shiftChar: 'F', finger: 'LM', hand: 'left', col: 3, row: 'top', symbolLayerLabel: '#' },
    { id: 'k-p', label: 'P', char: 'p', shiftChar: 'P', finger: 'LI', hand: 'left', col: 4, row: 'top', symbolLayerLabel: '$' },
    { id: 'k-b', label: 'B', char: 'b', shiftChar: 'B', finger: 'LI', hand: 'left', col: 5, row: 'top', symbolLayerLabel: '%' },
  ],
  // Home row: [Ctrl], A R S T G
  [
    { id: 'l-ctrl', label: 'Ctrl', finger: 'LP', hand: 'left', col: 0, row: 'home', isOuter: true, special: 'ctrl' },
    { id: 'k-a', label: 'A', char: 'a', shiftChar: 'A', finger: 'LP', hand: 'left', col: 1, row: 'home', symbolLayerLabel: '1' },
    { id: 'k-r', label: 'R', char: 'r', shiftChar: 'R', finger: 'LR', hand: 'left', col: 2, row: 'home', symbolLayerLabel: '2' },
    { id: 'k-s', label: 'S', char: 's', shiftChar: 'S', finger: 'LM', hand: 'left', col: 3, row: 'home', symbolLayerLabel: '3' },
    { id: 'k-t', label: 'T', char: 't', shiftChar: 'T', finger: 'LI', hand: 'left', col: 4, row: 'home', homing: true, symbolLayerLabel: '4' },
    { id: 'k-g', label: 'G', char: 'g', shiftChar: 'G', finger: 'LI', hand: 'left', col: 5, row: 'home', symbolLayerLabel: '5' },
  ],
  // Bottom row: [Shift], Z X C D V
  [
    { id: 'l-shift', label: 'Shift', finger: 'LP', hand: 'left', col: 0, row: 'bottom', isOuter: true, special: 'shift' },
    { id: 'k-z', label: 'Z', char: 'z', shiftChar: 'Z', finger: 'LP', hand: 'left', col: 1, row: 'bottom', symbolLayerLabel: '`' },
    { id: 'k-x', label: 'X', char: 'x', shiftChar: 'X', finger: 'LR', hand: 'left', col: 2, row: 'bottom', symbolLayerLabel: '~' },
    { id: 'k-c', label: 'C', char: 'c', shiftChar: 'C', finger: 'LM', hand: 'left', col: 3, row: 'bottom', symbolLayerLabel: '[' },
    { id: 'k-d', label: 'D', char: 'd', shiftChar: 'D', finger: 'LI', hand: 'left', col: 4, row: 'bottom', symbolLayerLabel: '(' },
    { id: 'k-v', label: 'V', char: 'v', shiftChar: 'V', finger: 'LI', hand: 'left', col: 5, row: 'bottom', symbolLayerLabel: '{' },
  ],
];

export const RIGHT_ALPHA_ROWS: KeyDefinition[][] = [
  // Top row: J L U Y ; [Bksp]
  [
    { id: 'k-j', label: 'J', char: 'j', shiftChar: 'J', finger: 'RI', hand: 'right', col: 0, row: 'top', symbolLayerLabel: '^' },
    { id: 'k-l', label: 'L', char: 'l', shiftChar: 'L', finger: 'RI', hand: 'right', col: 1, row: 'top', symbolLayerLabel: '&' },
    { id: 'k-u', label: 'U', char: 'u', shiftChar: 'U', finger: 'RM', hand: 'right', col: 2, row: 'top', symbolLayerLabel: '*' },
    { id: 'k-y', label: 'Y', char: 'y', shiftChar: 'Y', finger: 'RR', hand: 'right', col: 3, row: 'top', symbolLayerLabel: '=' },
    { id: 'k-semi', label: ';', shiftLabel: ':', char: ';', shiftChar: ':', finger: 'RP', hand: 'right', col: 4, row: 'top', symbolLayerLabel: '+' },
    { id: 'r-bksp', label: 'Bksp', finger: 'RP', hand: 'right', col: 5, row: 'top', isOuter: true, special: 'bksp' },
  ],
  // Home row: M N E I O [' "]
  [
    { id: 'k-m', label: 'M', char: 'm', shiftChar: 'M', finger: 'RI', hand: 'right', col: 0, row: 'home', symbolLayerLabel: '6' },
    { id: 'k-n', label: 'N', char: 'n', shiftChar: 'N', finger: 'RI', hand: 'right', col: 1, row: 'home', homing: true, symbolLayerLabel: '7' },
    { id: 'k-e', label: 'E', char: 'e', shiftChar: 'E', finger: 'RM', hand: 'right', col: 2, row: 'home', symbolLayerLabel: '8' },
    { id: 'k-i', label: 'I', char: 'i', shiftChar: 'I', finger: 'RR', hand: 'right', col: 3, row: 'home', symbolLayerLabel: '9' },
    { id: 'k-o', label: 'O', char: 'o', shiftChar: 'O', finger: 'RP', hand: 'right', col: 4, row: 'home', symbolLayerLabel: '0' },
    { id: 'k-quote', label: "'", shiftLabel: '"', char: "'", shiftChar: '"', finger: 'RP', hand: 'right', col: 5, row: 'home', isOuter: true, symbolLayerLabel: '-' },
  ],
  // Bottom row: K H , . / [Shift]
  [
    { id: 'k-k', label: 'K', char: 'k', shiftChar: 'K', finger: 'RI', hand: 'right', col: 0, row: 'bottom', symbolLayerLabel: '}' },
    { id: 'k-h', label: 'H', char: 'h', shiftChar: 'H', finger: 'RI', hand: 'right', col: 1, row: 'bottom', symbolLayerLabel: ')' },
    { id: 'k-comma', label: ',', shiftLabel: '<', char: ',', shiftChar: '<', finger: 'RM', hand: 'right', col: 2, row: 'bottom', symbolLayerLabel: ']' },
    { id: 'k-period', label: '.', shiftLabel: '>', char: '.', shiftChar: '>', finger: 'RR', hand: 'right', col: 3, row: 'bottom', symbolLayerLabel: '_' },
    { id: 'k-slash', label: '/', shiftLabel: '?', char: '/', shiftChar: '?', finger: 'RP', hand: 'right', col: 4, row: 'bottom', symbolLayerLabel: '\\' },
    { id: 'r-shift', label: 'Shift', finger: 'RP', hand: 'right', col: 5, row: 'bottom', isOuter: true, special: 'shift' },
  ],
];

export function getThumbRows(spaceThumb: SpaceThumb): {
  left: KeyDefinition[];
  right: KeyDefinition[];
} {
  if (spaceThumb === 'left') {
    return {
      left: [
        { id: 'lt-esc', label: 'Esc', finger: 'LT', hand: 'left', col: 0, row: 'thumb', special: 'esc' },
        { id: 'lt-sym', label: 'Sym', finger: 'LT', hand: 'left', col: 1, row: 'thumb', special: 'sym' },
        { id: 'lt-space', label: 'Space', char: ' ', finger: 'LT', hand: 'left', col: 2, row: 'thumb', width: 1.35, special: 'space' },
      ],
      right: [
        { id: 'rt-shift', label: 'Shift', finger: 'RT', hand: 'right', col: 0, row: 'thumb', width: 1.35, special: 'shift' },
        { id: 'rt-enter', label: 'Enter', char: '\n', finger: 'RT', hand: 'right', col: 1, row: 'thumb', special: 'enter' },
        { id: 'rt-bksp', label: 'Bksp', finger: 'RT', hand: 'right', col: 2, row: 'thumb', special: 'bksp' },
      ],
    };
  }

  return {
    left: [
      { id: 'lt-esc', label: 'Esc', finger: 'LT', hand: 'left', col: 0, row: 'thumb', special: 'esc' },
      { id: 'lt-sym', label: 'Sym', finger: 'LT', hand: 'left', col: 1, row: 'thumb', special: 'sym' },
      { id: 'lt-shift', label: 'Shift', finger: 'LT', hand: 'left', col: 2, row: 'thumb', width: 1.35, special: 'shift' },
    ],
    right: [
      { id: 'rt-space', label: 'Space', char: ' ', finger: 'RT', hand: 'right', col: 0, row: 'thumb', width: 1.35, special: 'space' },
      { id: 'rt-enter', label: 'Enter', char: '\n', finger: 'RT', hand: 'right', col: 1, row: 'thumb', special: 'enter' },
      { id: 'rt-bksp', label: 'Bksp', finger: 'RT', hand: 'right', col: 2, row: 'thumb', special: 'bksp' },
    ],
  };
}

export function getAllKeysForPreset(
  preset: KeyboardPreset,
  spaceThumb: SpaceThumb = 'right',
): KeyDefinition[] {
  if (preset === 'keyball61') {
    return [
      ...KEYBALL61_LEFT_COLS.flat(),
      ...KEYBALL61_RIGHT_COLS.flat(),
      ...KEYBALL61_RIGHT_BOTTOM_ROW,
    ];
  }
  const meta = KEYBOARD_PRESETS[preset];
  const filterKey = (k: KeyDefinition) => {
    if (k.isNumRow && !meta.hasNumRow) return false;
    if (k.isOuter && !meta.hasOuterCols) return false;
    return true;
  };
  const thumbs = getThumbRows(spaceThumb);
  return [
    ...LEFT_NUM_ROW,
    ...RIGHT_NUM_ROW,
    ...LEFT_ALPHA_ROWS.flat(),
    ...RIGHT_ALPHA_ROWS.flat(),
    ...thumbs.left,
    ...thumbs.right,
  ].filter(filterKey);
}

// ---------------------------------------------------------------------------
// Keyball 61 Exact Layout (matches user's keyball61_colemak_dh.layout.json)
// ---------------------------------------------------------------------------

export const KEYBALL61_LEFT_COLS: KeyDefinition[][] = [
  // Col 0: Outer LP
  [
    { id: 'kb61-l-esc', label: 'Esc', finger: 'LP', hand: 'left', col: 0, row: 'num', special: 'esc' },
    { id: 'kb61-l-tab', label: 'Tab', char: '\t', finger: 'LP', hand: 'left', col: 0, row: 'top', special: 'tab' },
    { id: 'kb61-l-bksp', label: 'Bksp', finger: 'LP', hand: 'left', col: 0, row: 'home', special: 'bksp' },
    { id: 'kb61-l-shift', label: 'Shift', finger: 'LP', hand: 'left', col: 0, row: 'bottom', special: 'shift' },
    { id: 'kb61-l-ctrl1', label: 'Ctrl', finger: 'LP', hand: 'left', col: 0, row: 'thumb', special: 'ctrl' },
  ],
  // Col 1: LP
  [
    { id: 'kb61-1', label: '1', shiftLabel: '!', char: '1', shiftChar: '!', finger: 'LP', hand: 'left', col: 1, row: 'num' },
    { id: 'kb61-q', label: 'Q', char: 'q', shiftChar: 'Q', finger: 'LP', hand: 'left', col: 1, row: 'top', symbolLayerLabel: '!' },
    { id: 'kb61-a', label: 'A', char: 'a', shiftChar: 'A', finger: 'LP', hand: 'left', col: 1, row: 'home', symbolLayerLabel: '"' },
    { id: 'kb61-z', label: 'Z', char: 'z', shiftChar: 'Z', finger: 'LP', hand: 'left', col: 1, row: 'bottom', symbolLayerLabel: ':' },
    { id: 'kb61-l-grv', label: '`', shiftLabel: '~', char: '`', shiftChar: '~', finger: 'LP', hand: 'left', col: 1, row: 'thumb' },
  ],
  // Col 2: LR
  [
    { id: 'kb61-2', label: '2', shiftLabel: '@', char: '2', shiftChar: '@', finger: 'LR', hand: 'left', col: 2, row: 'num' },
    { id: 'kb61-w', label: 'W', char: 'w', shiftChar: 'W', finger: 'LR', hand: 'left', col: 2, row: 'top', symbolLayerLabel: '@' },
    { id: 'kb61-r', label: 'R', char: 'r', shiftChar: 'R', finger: 'LR', hand: 'left', col: 2, row: 'home', symbolLayerLabel: "'" },
    { id: 'kb61-x', label: 'X', char: 'x', shiftChar: 'X', finger: 'LR', hand: 'left', col: 2, row: 'bottom', symbolLayerLabel: ';' },
    { id: 'kb61-l-alt', label: 'Alt', finger: 'LR', hand: 'left', col: 2, row: 'thumb', special: 'ctrl' },
  ],
  // Col 3: LM
  [
    { id: 'kb61-3', label: '3', shiftLabel: '#', char: '3', shiftChar: '#', finger: 'LM', hand: 'left', col: 3, row: 'num' },
    { id: 'kb61-f', label: 'F', char: 'f', shiftChar: 'F', finger: 'LM', hand: 'left', col: 3, row: 'top', symbolLayerLabel: '#' },
    { id: 'kb61-s', label: 'S', char: 's', shiftChar: 'S', finger: 'LM', hand: 'left', col: 3, row: 'home', symbolLayerLabel: '{' },
    { id: 'kb61-c', label: 'C', char: 'c', shiftChar: 'C', finger: 'LM', hand: 'left', col: 3, row: 'bottom', symbolLayerLabel: '<' },
    { id: 'kb61-l-gui', label: 'Gui', finger: 'LM', hand: 'left', col: 3, row: 'thumb', special: 'ctrl' },
  ],
  // Col 4: LI
  [
    { id: 'kb61-4', label: '4', shiftLabel: '$', char: '4', shiftChar: '$', finger: 'LI', hand: 'left', col: 4, row: 'num' },
    { id: 'kb61-p', label: 'P', char: 'p', shiftChar: 'P', finger: 'LI', hand: 'left', col: 4, row: 'top', symbolLayerLabel: '$' },
    { id: 'kb61-t', label: 'T', char: 't', shiftChar: 'T', finger: 'LI', hand: 'left', col: 4, row: 'home', homing: true, symbolLayerLabel: '(' },
    { id: 'kb61-d', label: 'D', char: 'd', shiftChar: 'D', finger: 'LI', hand: 'left', col: 4, row: 'bottom', symbolLayerLabel: '>' },
    { id: 'kb61-l-l2', label: 'L2', finger: 'LT', hand: 'left', col: 4, row: 'thumb', special: 'sym' },
  ],
  // Col 5: LI
  [
    { id: 'kb61-5', label: '5', shiftLabel: '%', char: '5', shiftChar: '%', finger: 'LI', hand: 'left', col: 5, row: 'num' },
    { id: 'kb61-b', label: 'B', char: 'b', shiftChar: 'B', finger: 'LI', hand: 'left', col: 5, row: 'top', symbolLayerLabel: '%' },
    { id: 'kb61-g', label: 'G', char: 'g', shiftChar: 'G', finger: 'LI', hand: 'left', col: 5, row: 'home', symbolLayerLabel: '[' },
    { id: 'kb61-v', label: 'V', char: 'v', shiftChar: 'V', finger: 'LI', hand: 'left', col: 5, row: 'bottom', symbolLayerLabel: '\\' },
    { id: 'kb61-l-rshift', label: 'Shift', finger: 'LT', hand: 'left', col: 5, row: 'thumb', special: 'shift' },
  ],
  // Col 6: Inner lower keys beside V / thumb
  [
    { id: 'kb61-l-minus', label: '-', shiftLabel: '_', char: '-', shiftChar: '_', finger: 'LI', hand: 'left', col: 6, row: 'bottom' },
    { id: 'kb61-l-l1', label: 'L1', finger: 'LT', hand: 'left', col: 6, row: 'thumb', special: 'sym' },
  ],
];

export const KEYBALL61_RIGHT_COLS: KeyDefinition[][] = [
  // Col 0: Inner key (= +) beside K
  [
    { id: 'kb61-r-eql', label: '=', shiftLabel: '+', char: '=', shiftChar: '+', finger: 'RI', hand: 'right', col: 0, row: 'bottom' },
  ],
  // Col 1: RI
  [
    { id: 'kb61-6', label: '6', shiftLabel: '^', char: '6', shiftChar: '^', finger: 'RI', hand: 'right', col: 1, row: 'num' },
    { id: 'kb61-j', label: 'J', char: 'j', shiftChar: 'J', finger: 'RI', hand: 'right', col: 1, row: 'top', symbolLayerLabel: '^' },
    { id: 'kb61-m', label: 'M', char: 'm', shiftChar: 'M', finger: 'RI', hand: 'right', col: 1, row: 'home', symbolLayerLabel: ']' },
    { id: 'kb61-k', label: 'K', char: 'k', shiftChar: 'K', finger: 'RI', hand: 'right', col: 1, row: 'bottom', symbolLayerLabel: '~' },
  ],
  // Col 2: RI
  [
    { id: 'kb61-7', label: '7', shiftLabel: '&', char: '7', shiftChar: '&', finger: 'RI', hand: 'right', col: 2, row: 'num' },
    { id: 'kb61-l', label: 'L', char: 'l', shiftChar: 'L', finger: 'RI', hand: 'right', col: 2, row: 'top', symbolLayerLabel: '&' },
    { id: 'kb61-n', label: 'N', char: 'n', shiftChar: 'N', finger: 'RI', hand: 'right', col: 2, row: 'home', homing: true, symbolLayerLabel: ')' },
    { id: 'kb61-h', label: 'H', char: 'h', shiftChar: 'H', finger: 'RI', hand: 'right', col: 2, row: 'bottom', symbolLayerLabel: '`' },
  ],
  // Col 3: RM
  [
    { id: 'kb61-8', label: '8', shiftLabel: '*', char: '8', shiftChar: '*', finger: 'RM', hand: 'right', col: 3, row: 'num' },
    { id: 'kb61-u', label: 'U', char: 'u', shiftChar: 'U', finger: 'RM', hand: 'right', col: 3, row: 'top', symbolLayerLabel: '*' },
    { id: 'kb61-e', label: 'E', char: 'e', shiftChar: 'E', finger: 'RM', hand: 'right', col: 3, row: 'home', symbolLayerLabel: '}' },
    { id: 'kb61-comma', label: ',', shiftLabel: '<', char: ',', shiftChar: '<', finger: 'RM', hand: 'right', col: 3, row: 'bottom', symbolLayerLabel: '?' },
  ],
  // Col 4: RR
  [
    { id: 'kb61-9', label: '9', shiftLabel: '(', char: '9', shiftChar: '(', finger: 'RR', hand: 'right', col: 4, row: 'num' },
    { id: 'kb61-y', label: 'Y', char: 'y', shiftChar: 'Y', finger: 'RR', hand: 'right', col: 4, row: 'top', symbolLayerLabel: '|' },
    { id: 'kb61-i', label: 'I', char: 'i', shiftChar: 'I', finger: 'RR', hand: 'right', col: 4, row: 'home', symbolLayerLabel: '+' },
    { id: 'kb61-period', label: '.', shiftLabel: '>', char: '.', shiftChar: '>', finger: 'RR', hand: 'right', col: 4, row: 'bottom', symbolLayerLabel: '/' },
  ],
  // Col 5: RP
  [
    { id: 'kb61-0', label: '0', shiftLabel: ')', char: '0', shiftChar: ')', finger: 'RP', hand: 'right', col: 5, row: 'num' },
    { id: 'kb61-semi', label: ';', shiftLabel: ':', char: ';', shiftChar: ':', finger: 'RP', hand: 'right', col: 5, row: 'top', symbolLayerLabel: '=' },
    { id: 'kb61-o', label: 'O', char: 'o', shiftChar: 'O', finger: 'RP', hand: 'right', col: 5, row: 'home', symbolLayerLabel: '-' },
    { id: 'kb61-slash', label: '/', shiftLabel: '?', char: '/', shiftChar: '?', finger: 'RP', hand: 'right', col: 5, row: 'bottom', symbolLayerLabel: '_' },
  ],
  // Col 6: Outer RP
  [
    { id: 'kb61-r-pipe', label: '|', char: '|', finger: 'RP', hand: 'right', col: 6, row: 'num' },
    { id: 'kb61-r-quote', label: "'", shiftLabel: '"', char: "'", shiftChar: '"', finger: 'RP', hand: 'right', col: 6, row: 'top' },
    { id: 'kb61-r-enter', label: 'Enter', char: '\n', finger: 'RP', hand: 'right', col: 6, row: 'home', special: 'enter' },
    { id: 'kb61-r-shift', label: 'Shift', finger: 'RP', hand: 'right', col: 6, row: 'bottom', special: 'shift' },
  ],
];

export const KEYBALL61_RIGHT_BOTTOM_ROW: KeyDefinition[] = [
  { id: 'kb61-r-l3', label: 'L3', finger: 'RT', hand: 'right', col: 0, row: 'thumb', special: 'sym' },
  { id: 'kb61-r-space', label: 'Space', char: ' ', finger: 'RT', hand: 'right', col: 1, row: 'thumb', width: 1.25, special: 'space' },
  { id: 'kb61-r-gui', label: 'Gui', finger: 'RM', hand: 'right', col: 3, row: 'thumb', special: 'ctrl' },
  { id: 'kb61-r-ctrl', label: 'Ctrl', finger: 'RP', hand: 'right', col: 5, row: 'thumb', special: 'ctrl' },
  { id: 'kb61-r-caps', label: 'Caps', finger: 'RP', hand: 'right', col: 6, row: 'thumb', special: 'ctrl' },
];

export const KEYBALL61_SYM_MAP: Record<string, { keyId: string; hint: string }> = {
  '{': { keyId: 'kb61-s', hint: 'L3 + S' },
  '(': { keyId: 'kb61-t', hint: 'L3 + T' },
  '[': { keyId: 'kb61-g', hint: 'L3 + G' },
  ']': { keyId: 'kb61-m', hint: 'L3 + M' },
  ')': { keyId: 'kb61-n', hint: 'L3 + N' },
  '}': { keyId: 'kb61-e', hint: 'L3 + E' },
  '\\': { keyId: 'kb61-v', hint: 'L3 + V' },
  '`': { keyId: 'kb61-h', hint: 'L3 + H' },
  '~': { keyId: 'kb61-k', hint: 'L3 + K' },
};

export function getKeyball61ColumnStagger(hand: HandSide, col: number): number {
  // Left cols: 0=outer, 1=LP, 2=LR, 3=LM, 4=LI, 5=LI-inner, 6=lower-inner
  if (hand === 'left') {
    const map: Record<number, number> = { 0: 14, 1: 12, 2: 4, 3: 0, 4: 5, 5: 9, 6: 0 };
    return map[col] ?? 0;
  }
  // Right cols: 0=lower-inner, 1=RI-inner, 2=RI, 3=RM, 4=RR, 5=RP, 6=outer
  const map: Record<number, number> = { 0: 0, 1: 9, 2: 5, 3: 0, 4: 4, 5: 12, 6: 14 };
  return map[col] ?? 0;
}

// Logical Sym layer mapping for split 3x5 / 3x6 keyboards without a dedicated number row
// Maps symbol/number char -> physical key id (on base layer) + display hint
export const SYM_LAYER_MAP: Record<string, { keyId: string; hint: string }> = {
  '1': { keyId: 'k-a', hint: 'Sym + A' },
  '2': { keyId: 'k-r', hint: 'Sym + R' },
  '3': { keyId: 'k-s', hint: 'Sym + S' },
  '4': { keyId: 'k-t', hint: 'Sym + T' },
  '5': { keyId: 'k-g', hint: 'Sym + G' },
  '6': { keyId: 'k-m', hint: 'Sym + M' },
  '7': { keyId: 'k-n', hint: 'Sym + N' },
  '8': { keyId: 'k-e', hint: 'Sym + E' },
  '9': { keyId: 'k-i', hint: 'Sym + I' },
  '0': { keyId: 'k-o', hint: 'Sym + O' },
  '!': { keyId: 'k-q', hint: 'Sym + Q' },
  '@': { keyId: 'k-w', hint: 'Sym + W' },
  '#': { keyId: 'k-f', hint: 'Sym + F' },
  '$': { keyId: 'k-p', hint: 'Sym + P' },
  '%': { keyId: 'k-b', hint: 'Sym + B' },
  '^': { keyId: 'k-j', hint: 'Sym + J' },
  '&': { keyId: 'k-l', hint: 'Sym + L' },
  '*': { keyId: 'k-u', hint: 'Sym + U' },
  '=': { keyId: 'k-y', hint: 'Sym + Y' },
  '+': { keyId: 'k-semi', hint: 'Sym + ;' },
  '`': { keyId: 'k-z', hint: 'Sym + Z' },
  '~': { keyId: 'k-x', hint: 'Sym + X' },
  '[': { keyId: 'k-c', hint: 'Sym + C' },
  '(': { keyId: 'k-d', hint: 'Sym + D' },
  '{': { keyId: 'k-v', hint: 'Sym + V' },
  '}': { keyId: 'k-k', hint: 'Sym + K' },
  ')': { keyId: 'k-h', hint: 'Sym + H' },
  ']': { keyId: 'k-comma', hint: 'Sym + ,' },
  '_': { keyId: 'k-period', hint: 'Sym + .' },
  '\\': { keyId: 'k-slash', hint: 'Sym + /' },
  '|': { keyId: 'k-slash', hint: 'Sym + Shift + /' },
  '-': { keyId: 'k-quote', hint: "Sym + '" },
  "'": { keyId: 'k-quote', hint: "Sym + '" },
  '"': { keyId: 'k-quote', hint: 'Sym + Shift + \'' },
};

/**
 * Resolves the exact physical key, finger, Shift key, and optional Sym layer hint
 * for any target character on the active split keyboard preset.
 */
export function resolveTargetKey(
  char: string,
  preset: KeyboardPreset,
  spaceThumb: SpaceThumb = 'right',
): TargetKeyHint {
  if (!char) {
    return {
      keyId: null,
      displayLabel: '',
      finger: null,
      hand: null,
      needsShift: false,
      shiftKeyId: null,
      shiftFinger: null,
      needsSymLayer: false,
      symKeyId: null,
      baseChar: '',
    };
  }

  const allKeys = getAllKeysForPreset(preset, spaceThumb);
  const isKb61 = preset === 'keyball61';
  const thumbs = getThumbRows(spaceThumb);
  const symKey = isKb61
    ? (KEYBALL61_RIGHT_BOTTOM_ROW.find((k) => k.id === 'kb61-r-l3') ?? null)
    : (thumbs.left.find((k) => k.special === 'sym') ?? null);

  const getOppositeShift = (targetHand: HandSide) => {
    if (isKb61) {
      // On Keyball 61: left thumb Shift (kb61-l-rshift) for right-hand keys,
      // right pinky Shift (kb61-r-shift) for left-hand keys.
      const shiftId = targetHand === 'right' ? 'kb61-l-rshift' : 'kb61-r-shift';
      return allKeys.find((k) => k.id === shiftId) ?? null;
    }
    const opposite: HandSide = targetHand === 'left' ? 'right' : 'left';
    const thumbShift = (opposite === 'left' ? thumbs.left : thumbs.right).find(
      (k) => k.special === 'shift',
    );
    if (thumbShift) return thumbShift;
    const outerShift = allKeys.find(
      (k) => k.special === 'shift' && k.hand === opposite,
    );
    if (outerShift) return outerShift;
    return allKeys.find((k) => k.special === 'shift') ?? null;
  };

  // Special whitespace & editing keys
  if (char === 'Backspace') {
    const bkspKey = isKb61
      ? (allKeys.find((k) => k.id === 'kb61-l-bksp') ?? null)
      : (thumbs.right.find((k) => k.special === 'bksp') ??
          allKeys.find((k) => k.special === 'bksp') ??
          null);
    return {
      keyId: bkspKey?.id ?? null,
      displayLabel: 'Bksp ⌫',
      finger: bkspKey?.finger ?? (isKb61 ? 'LP' : 'RT'),
      hand: bkspKey?.hand ?? (isKb61 ? 'left' : 'right'),
      needsShift: false,
      shiftKeyId: null,
      shiftFinger: null,
      needsSymLayer: false,
      symKeyId: null,
      baseChar: 'Backspace',
    };
  }
  if (char === ' ') {
    const spaceKey = isKb61
      ? (allKeys.find((k) => k.id === 'kb61-r-space') ?? null)
      : allKeys.find((k) => k.special === 'space');
    return {
      keyId: spaceKey?.id ?? null,
      displayLabel: 'Space',
      finger: spaceKey?.finger ?? 'RT',
      hand: spaceKey?.hand ?? 'right',
      needsShift: false,
      shiftKeyId: null,
      shiftFinger: null,
      needsSymLayer: false,
      symKeyId: null,
      baseChar: ' ',
    };
  }
  if (char === '\n') {
    const enterKey = isKb61
      ? (allKeys.find((k) => k.id === 'kb61-r-enter') ?? null)
      : allKeys.find((k) => k.special === 'enter');
    return {
      keyId: enterKey?.id ?? null,
      displayLabel: 'Enter ↵',
      finger: enterKey?.finger ?? (isKb61 ? 'RP' : 'RT'),
      hand: enterKey?.hand ?? 'right',
      needsShift: false,
      shiftKeyId: null,
      shiftFinger: null,
      needsSymLayer: false,
      symKeyId: null,
      baseChar: '\n',
    };
  }
  if (char === '\t') {
    const tabKey = allKeys.find((k) => k.special === 'tab');
    return {
      keyId: tabKey?.id ?? symKey?.id ?? null,
      displayLabel: 'Tab',
      finger: tabKey?.finger ?? 'LP',
      hand: 'left',
      needsShift: false,
      shiftKeyId: null,
      shiftFinger: null,
      needsSymLayer: !tabKey,
      symKeyId: !tabKey ? (symKey?.id ?? null) : null,
      symNote: !tabKey ? 'Nav / Layer Tab' : undefined,
      baseChar: '\t',
    };
  }

  // Exact unshifted match on active preset
  const direct = allKeys.find((k) => k.char === char);
  if (direct) {
    return {
      keyId: direct.id,
      displayLabel: direct.label,
      finger: direct.finger,
      hand: direct.hand,
      needsShift: false,
      shiftKeyId: null,
      shiftFinger: null,
      needsSymLayer: false,
      symKeyId: null,
      baseChar: direct.char ?? char.toLowerCase(),
    };
  }

  // Exact shifted match on active preset
  const shifted = allKeys.find((k) => k.shiftChar === char);
  if (shifted) {
    const shiftKey = getOppositeShift(shifted.hand);
    return {
      keyId: shifted.id,
      displayLabel: shifted.shiftLabel ?? char.toUpperCase(),
      finger: shifted.finger,
      hand: shifted.hand,
      needsShift: true,
      shiftKeyId: shiftKey?.id ?? null,
      shiftFinger: shiftKey?.finger ?? null,
      needsSymLayer: false,
      symKeyId: null,
      baseChar: shifted.char ?? char.toLowerCase(),
    };
  }

  // Fallback to Sym layer mapping (Keyball61 Layer 3 OR 3x5/3x6 Sym layer)
  const symEntry = isKb61 ? KEYBALL61_SYM_MAP[char] : SYM_LAYER_MAP[char];
  if (symEntry) {
    const targetKey = allKeys.find((k) => k.id === symEntry.keyId);
    const needsShift = !isKb61 && (char === '|' || char === '"');
    const shiftKey = needsShift && targetKey ? getOppositeShift(targetKey.hand) : null;
    return {
      keyId: targetKey?.id ?? null,
      displayLabel: char,
      finger: targetKey?.finger ?? null,
      hand: targetKey?.hand ?? null,
      needsShift,
      shiftKeyId: shiftKey?.id ?? null,
      shiftFinger: shiftKey?.finger ?? null,
      needsSymLayer: true,
      symKeyId: symKey?.id ?? null,
      symNote: symEntry.hint,
      baseChar: char.toLowerCase(),
    };
  }

  // Last resort for chars like quote on 3x5 or backslash on 4x6
  const numFallback = [...LEFT_NUM_ROW, ...RIGHT_NUM_ROW, ...LEFT_ALPHA_ROWS.flat(), ...RIGHT_ALPHA_ROWS.flat()]
    .find((k) => k.char === char || k.shiftChar === char);
  if (numFallback) {
    const needsShift = numFallback.shiftChar === char;
    const shiftKey = needsShift ? getOppositeShift(numFallback.hand) : null;
    return {
      keyId: null,
      displayLabel: char,
      finger: numFallback.finger,
      hand: numFallback.hand,
      needsShift,
      shiftKeyId: shiftKey?.id ?? null,
      shiftFinger: shiftKey?.finger ?? null,
      needsSymLayer: true,
      symKeyId: symKey?.id ?? null,
      symNote: `Sym Layer (${char})`,
      baseChar: numFallback.char ?? char.toLowerCase(),
    };
  }

  return {
    keyId: null,
    displayLabel: char,
    finger: null,
    hand: null,
    needsShift: false,
    shiftKeyId: null,
    shiftFinger: null,
    needsSymLayer: true,
    symKeyId: symKey?.id ?? null,
    symNote: `Layer (${char})`,
    baseChar: char.toLowerCase(),
  };
}

// ---------------------------------------------------------------------------
// Software QWERTY -> Colemak-DH Matrix Remapper
// Maps KeyboardEvent.code (physical ANSI/Matrix position) to Colemak-DH char
// ---------------------------------------------------------------------------

const COLEMAK_DH_CODE_MAP: Record<string, [string, string]> = {
  // Top row
  KeyQ: ['q', 'Q'],
  KeyW: ['w', 'W'],
  KeyE: ['f', 'F'],
  KeyR: ['p', 'P'],
  KeyT: ['b', 'B'],
  KeyY: ['j', 'J'],
  KeyU: ['l', 'L'],
  KeyI: ['u', 'U'],
  KeyO: ['y', 'Y'],
  KeyP: [';', ':'],
  // Home row (Matrix DH — NO Angle Mod)
  KeyA: ['a', 'A'],
  KeyS: ['r', 'R'],
  KeyD: ['s', 'S'],
  KeyF: ['t', 'T'],
  KeyG: ['g', 'G'],
  KeyH: ['m', 'M'],
  KeyJ: ['n', 'N'],
  KeyK: ['e', 'E'],
  KeyL: ['i', 'I'],
  Semicolon: ['o', 'O'],
  Quote: ["'", '"'],
  // Bottom row (Matrix DH — NO Angle Mod: Z X C D V | K H , . /)
  KeyZ: ['z', 'Z'],
  KeyX: ['x', 'X'],
  KeyC: ['c', 'C'],
  KeyV: ['d', 'D'],
  KeyB: ['v', 'V'],
  KeyN: ['k', 'K'],
  KeyM: ['h', 'H'],
  Comma: [',', '<'],
  Period: ['.', '>'],
  Slash: ['/', '?'],
  // Number row & common punctuation
  Backquote: ['`', '~'],
  Digit1: ['1', '!'],
  Digit2: ['2', '@'],
  Digit3: ['3', '#'],
  Digit4: ['4', '$'],
  Digit5: ['5', '%'],
  Digit6: ['6', '^'],
  Digit7: ['7', '&'],
  Digit8: ['8', '*'],
  Digit9: ['9', '('],
  Digit0: ['0', ')'],
  Minus: ['-', '_'],
  Equal: ['=', '+'],
  BracketLeft: ['[', '{'],
  BracketRight: [']', '}'],
  Backslash: ['\\', '|'],
};

/**
 * Translates a KeyboardEvent into the logical typed character.
 * When `emulateFromQwerty` is true, maps physical QWERTY key codes to Colemak-DH Matrix.
 * When false (default), respects the user's QMK/ZMK/OS Colemak-DH layout directly.
 */
export function mapKeyboardEventToChar(
  event: { code: string; key: string; shiftKey: boolean },
  emulateFromQwerty: boolean,
): string {
  if (!emulateFromQwerty) {
    return event.key;
  }
  const mapped = COLEMAK_DH_CODE_MAP[event.code];
  if (mapped) {
    return event.shiftKey ? mapped[1] : mapped[0];
  }
  return event.key;
}
