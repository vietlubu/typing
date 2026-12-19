import type { KeyStats, Lesson } from '../types';
import {
  CODE_SNIPPETS,
  COLEMAK_DH_DH_DRILL_WORDS,
  COLEMAK_DH_ROLL_WORDS,
  COLEMAK_DH_SFB_WORDS,
  TOP_ENGLISH_WORDS,
  VIETNAMESE_SENTENCES,
  VIETNAMESE_WORDS,
} from '../data/wordLists';
import { getWeakestKeys } from './typingEngine';

export type DrillType =
  | 'english'
  | 'rolls'
  | 'sfb'
  | 'dh-muscle'
  | 'weak-keys'
  | 'code'
  | 'vietnamese';

export interface DrillOptions {
  type: DrillType;
  wordCount?: number;
  poolSize?: 200 | 400;
  punctuation?: boolean;
  numbers?: boolean;
  codeLanguage?: 'all' | 'typescript' | 'python' | 'git' | 'sql';
  vietnameseStyle?: 'words' | 'sentences';
  targetKeys?: string[]; // explicit weak keys override
  keyStats?: Record<string, KeyStats>;
  seed?: number;
}

function makeRng(seed?: number): () => number {
  if (seed === undefined) return Math.random;
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function sampleWords(pool: string[], count: number, rand: () => number): string[] {
  if (pool.length === 0) return [];
  const result: string[] = [];
  let prev = '';
  for (let i = 0; i < count; i++) {
    let pick = pool[Math.floor(rand() * pool.length)];
    if (pool.length > 1 && pick === prev) {
      pick = pool[Math.floor(rand() * pool.length)];
    }
    result.push(pick);
    prev = pick;
  }
  return result;
}

function applyPunctuationAndNumbers(
  words: string[],
  punctuation: boolean,
  numbers: boolean,
  rand: () => number,
): string[] {
  const out = [...words];
  let capitalizeNext = punctuation;

  for (let i = 0; i < out.length; i++) {
    let w = out[i];
    if (numbers && i > 0 && rand() < 0.1) {
      w = String(Math.floor(rand() * 990) + 10);
    }
    if (capitalizeNext && /^[a-z]/.test(w)) {
      w = w[0].toUpperCase() + w.slice(1);
      capitalizeNext = false;
    }
    if (punctuation && i < out.length - 1) {
      const r = rand();
      if (r < 0.12) {
        w += '.';
        capitalizeNext = true;
      } else if (r < 0.2) {
        w += ',';
      } else if (r < 0.23) {
        w += '?';
        capitalizeNext = true;
      }
    } else if (punctuation && i === out.length - 1 && !/[.!?]$/.test(w)) {
      w += '.';
    }
    out[i] = w;
  }
  return out;
}

function buildEnglishCorpus(): string[] {
  const set = new Set<string>([
    ...TOP_ENGLISH_WORDS,
    ...COLEMAK_DH_ROLL_WORDS,
    ...COLEMAK_DH_SFB_WORDS,
    ...COLEMAK_DH_DH_DRILL_WORDS,
  ]);
  return Array.from(set);
}

export function generateDrillLesson(options: DrillOptions): Lesson {
  const rand = makeRng(options.seed);
  const count = options.wordCount ?? 35;
  const ts = Date.now();

  switch (options.type) {
    case 'english': {
      const poolLimit = options.poolSize === 200 ? 200 : TOP_ENGLISH_WORDS.length;
      const pool = TOP_ENGLISH_WORDS.slice(0, poolLimit);
      let words = sampleWords(pool, count, rand);
      words = applyPunctuationAndNumbers(
        words,
        Boolean(options.punctuation),
        Boolean(options.numbers),
        rand,
      );
      return {
        id: `drill-english-${ts}`,
        sectionId: 'practice',
        index: 0,
        title: `Từ tiếng Anh phổ biến (${words.length} từ)`,
        subtitle: `Top ${poolLimit} từ${options.punctuation ? ' · Có dấu câu' : ''}${options.numbers ? ' · Có số' : ''}`,
        newKeys: [],
        targetWpm: 45,
        minAccuracy: 94,
        mode: 'standard',
        tips: 'Giữ mắt nhìn trước 1–2 từ để duy trì nhịp gõ đều trên toàn bộ hai nửa bàn phím.',
        text: words.join(' '),
        isCustomDrill: true,
      };
    }

    case 'rolls': {
      const words = sampleWords(COLEMAK_DH_ROLL_WORDS, count, rand);
      return {
        id: `drill-rolls-${ts}`,
        sectionId: 'practice',
        index: 0,
        title: 'Luyện cuộn phím (Rolls) Colemak-DH',
        subtitle: 'Tối ưu tổ hợp mượt st · ar · ne · io · th · he',
        newKeys: [],
        targetWpm: 42,
        minAccuracy: 94,
        mode: 'standard',
        tips: 'Hãy thả lỏng cổ tay và để các cặp phím lăn nối tiếp nhau theo một nhịp duy nhất.',
        text: words.join(' '),
        isCustomDrill: true,
      };
    }

    case 'sfb': {
      const words = sampleWords(COLEMAK_DH_SFB_WORDS, count, rand);
      return {
        id: `drill-sfb-${ts}`,
        sectionId: 'practice',
        index: 0,
        title: 'SFB & Tổ hợp khó Colemak-DH',
        subtitle: 'Tách nhịp rõ ràng với sc · kn · ue · pt · lm · dv · cr',
        newKeys: [],
        targetWpm: 34,
        minAccuracy: 93,
        mode: 'standard',
        tips: 'Với cặp phím cùng ngón (Same-Finger Bigram), ưu tiên độ chính xác hơn tốc độ để không trượt sang phím bên cạnh.',
        text: words.join(' '),
        isCustomDrill: true,
      };
    }

    case 'dh-muscle': {
      const words = sampleWords(COLEMAK_DH_DH_DRILL_WORDS, count, rand);
      return {
        id: `drill-dh-${ts}`,
        sectionId: 'practice',
        index: 0,
        title: 'Cơ bắp D & H (Matrix)',
        subtitle: 'Đóng đinh vị trí D, H, G, M, V, K của Colemak-DH',
        newKeys: ['d', 'h', 'g', 'm'],
        targetWpm: 38,
        minAccuracy: 94,
        mode: 'standard',
        tips: 'Ngón trỏ trái co xuống D, ngón trỏ phải co xuống H — cảm nhận sự khác biệt rõ rệt của bố cục Matrix.',
        text: words.join(' '),
        isCustomDrill: true,
      };
    }

    case 'weak-keys': {
      const explicitKeys = options.targetKeys?.filter((k) => k.length === 1) ?? [];
      const detected =
        explicitKeys.length > 0
          ? explicitKeys
          : getWeakestKeys(options.keyStats ?? {}, 5, 1).map((k) => k.key);
      const focusKeys = detected.length > 0 ? detected.slice(0, 5) : ['d', 'h', 'k', 'v', 'c'];

      const corpus = buildEnglishCorpus();
      const scored = corpus
        .map((word) => {
          const lower = word.toLowerCase();
          let hits = 0;
          for (const fk of focusKeys) {
            if (lower.includes(fk.toLowerCase())) hits += 2;
            const occurrences = lower.split(fk.toLowerCase()).length - 1;
            hits += occurrences;
          }
          return { word, hits };
        })
        .filter((entry) => entry.hits > 0)
        .sort((a, b) => b.hits - a.hits);

      const candidatePool =
        scored.length >= 1 ? scored.slice(0, 45).map((e) => e.word) : COLEMAK_DH_SFB_WORDS;
      const words = sampleWords(candidatePool, count, rand);

      return {
        id: `drill-weak-${ts}`,
        sectionId: 'practice',
        index: 0,
        title: 'Luyện phím yếu mục tiêu',
        subtitle: `Tập trung cải thiện: ${focusKeys.map((k) => k.toUpperCase()).join(' · ')}`,
        newKeys: focusKeys.map((k) => k.toLowerCase()),
        targetWpm: 34,
        minAccuracy: 95,
        mode: 'standard',
        tips: 'Mục tiêu chính là đạt trên 95% chính xác với các phím hay sai này. Gõ chậm lại một chút khi gặp phím được đánh dấu.',
        text: words.join(' '),
        isCustomDrill: true,
      };
    }

    case 'code': {
      const lang = options.codeLanguage ?? 'all';
      const filtered =
        lang === 'all' ? CODE_SNIPPETS : CODE_SNIPPETS.filter((s) => s.language === lang);
      const pool = filtered.length > 0 ? filtered : CODE_SNIPPETS;
      const snippet = pool[Math.floor(rand() * pool.length)];
      return {
        id: `drill-code-${ts}`,
        sectionId: 'practice',
        index: 0,
        title: `Code Sprint: ${snippet.title}`,
        subtitle: 'Luyện gõ cú pháp lập trình và Sym Layer',
        newKeys: [],
        targetWpm: 30,
        minAccuracy: 92,
        mode: 'code',
        language: snippet.language,
        tips: 'Khoảng trắng thụt lề đầu dòng tự động bỏ qua sau phím Enter để bạn tập trung gõ cú pháp.',
        text: snippet.code,
        isCustomDrill: true,
      };
    }

    case 'vietnamese': {
      const style = options.vietnameseStyle ?? 'sentences';
      if (style === 'words') {
        const words = sampleWords(VIETNAMESE_WORDS, count, rand);
        return {
          id: `drill-vi-words-${ts}`,
          sectionId: 'practice',
          index: 0,
          title: `Từ vựng tiếng Việt (${words.length} từ)`,
          subtitle: 'Luyện phản xạ gõ dấu Telex trên bố cục Colemak-DH',
          newKeys: [],
          targetWpm: 30,
          minAccuracy: 93,
          mode: 'vietnamese',
          tips: 'Nhớ rằng S (sắc) và R (hỏi) nằm ngay hàng giữa tay trái trên Colemak-DH!',
          text: words.join(' '),
          isCustomDrill: true,
        };
      }

      const pool = [...VIETNAMESE_SENTENCES];
      const pick1 = pool[Math.floor(rand() * pool.length)];
      const remaining = pool.filter((s) => s !== pick1);
      const pick2 = remaining[Math.floor(rand() * remaining.length)] ?? '';
      return {
        id: `drill-vi-sentences-${ts}`,
        sectionId: 'practice',
        index: 0,
        title: 'Luyện câu tiếng Việt',
        subtitle: 'Chuyển mượt giữa thanh điệu, dấu câu và ngón cái Space',
        newKeys: [],
        targetWpm: 32,
        minAccuracy: 93,
        mode: 'vietnamese',
        tips: 'Theo dõi chuỗi gợi ý Telex phía trên khung gõ hoặc bật chế độ IME hệ thống nếu bạn đang dùng Unikey / EVKey / OpenKey.',
        text: [pick1, pick2].filter(Boolean).join(' '),
        isCustomDrill: true,
      };
    }
  }
}
