// Curated English, Colemak-DH specific, Code, and Vietnamese corpora for Practice Lab

export const TOP_ENGLISH_WORDS: string[] = [
  'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'it',
  'for', 'not', 'on', 'with', 'he', 'as', 'you', 'do', 'at', 'this',
  'but', 'his', 'by', 'from', 'they', 'we', 'say', 'her', 'she', 'or',
  'an', 'will', 'my', 'one', 'all', 'would', 'there', 'their', 'what', 'so',
  'up', 'out', 'if', 'about', 'who', 'get', 'which', 'go', 'me', 'when',
  'make', 'can', 'like', 'time', 'no', 'just', 'him', 'know', 'take', 'people',
  'into', 'year', 'your', 'good', 'some', 'could', 'them', 'see', 'other', 'than',
  'then', 'now', 'look', 'only', 'come', 'its', 'over', 'think', 'also', 'back',
  'after', 'use', 'two', 'how', 'our', 'work', 'first', 'well', 'way', 'even',
  'new', 'want', 'because', 'any', 'these', 'give', 'day', 'most', 'us', 'is',
  'are', 'was', 'were', 'been', 'has', 'had', 'may', 'must', 'should', 'need',
  'find', 'here', 'thing', 'many', 'well', 'down', 'life', 'tell', 'write', 'show',
  'house', 'hand', 'high', 'keep', 'place', 'turn', 'still', 'move', 'right', 'left',
  'call', 'world', 'school', 'state', 'last', 'never', 'start', 'city', 'earth', 'eye',
  'light', 'head', 'under', 'story', 'saw', 'far', 'sea', 'draw', 'run', 'while',
  'press', 'close', 'night', 'real', 'few', 'open', 'seem', 'next', 'white', 'begin',
  'walk', 'paper', 'group', 'music', 'both', 'mark', 'book', 'letter', 'until', 'river',
  'car', 'feet', 'care', 'second', 'enough', 'plain', 'ready', 'above', 'ever', 'list',
  'feel', 'talk', 'bird', 'soon', 'body', 'dog', 'family', 'direct', 'leave', 'song',
  'door', 'short', 'class', 'wind', 'space', 'grow', 'fast', 'slow', 'clean', 'sharp',
  'build', 'clear', 'smart', 'learn', 'reach', 'point', 'power', 'sound', 'track', 'focus',
  'watch', 'heart', 'stand', 'smile', 'quiet', 'check', 'table', 'share', 'guide', 'shape',
  'frame', 'layer', 'shift', 'thumb', 'split', 'board', 'press', 'delay', 'speed', 'score',
  'level', 'stage', 'draft', 'model', 'logic', 'input', 'value', 'index', 'event', 'state',
  'chart', 'graph', 'scale', 'style', 'theme', 'light', 'amber', 'stone', 'slate', 'grain',
  'cloud', 'storm', 'field', 'plant', 'green', 'water', 'flame', 'steel', 'glass', 'metal',
  'paper', 'bread', 'chair', 'clock', 'cable', 'panel', 'wheel', 'drive', 'motor', 'spark',
  'habit', 'trend', 'skill', 'craft', 'notes', 'files', 'paths', 'views', 'rules', 'flows',
  'match', 'merge', 'reset', 'clone', 'fetch', 'patch', 'count', 'range', 'limit', 'depth',
  'truth', 'trust', 'peace', 'grace', 'brave', 'calm', 'fresh', 'vivid', 'crisp', 'plain',
  'major', 'minor', 'early', 'daily', 'night', 'later', 'today', 'again', 'since', 'often',
  'every', 'might', 'among', 'along', 'across', 'behind', 'before', 'around', 'beyond', 'within',
  'simply', 'almost', 'always', 'enough', 'though', 'rather', 'better', 'little', 'double', 'single',
  'center', 'corner', 'middle', 'bottom', 'upper', 'inner', 'outer', 'front', 'inside', 'native',
  'modern', 'simple', 'steady', 'smooth', 'gentle', 'strong', 'bright', 'silent', 'golden', 'silver',
  'bridge', 'garden', 'market', 'forest', 'island', 'valley', 'harbor', 'street', 'window', 'mirror',
  'coffee', 'winter', 'summer', 'spring', 'autumn', 'minute', 'moment', 'future', 'memory', 'signal',
  'system', 'stream', 'window', 'screen', 'cursor', 'symbol', 'finger', 'motion', 'rhythm', 'muscle',
  'typing', 'layout', 'design', 'carbon', 'copper', 'nickel', 'vector', 'matrix', 'radius', 'column',
  'answer', 'reason', 'result', 'effort', 'energy', 'change', 'choice', 'chance', 'charge', 'coffee',
];

// Words rich in Colemak-DH signature inward/outward rolls (st, ar, ne, io, en, in, on, er, th, he)
export const COLEMAK_DH_ROLL_WORDS: string[] = [
  'start', 'stone', 'store', 'star', 'stream', 'strong', 'strain', 'street', 'stand', 'stare',
  'station', 'listen', 'action', 'motion', 'notion', 'option', 'region', 'lesson', 'person', 'reason',
  'nation', 'union', 'onion', 'radio', 'studio', 'ratio', 'audio', 'video', 'piano', 'prior',
  'there', 'these', 'other', 'their', 'heart', 'earth', 'north', 'south', 'three', 'thing',
  'think', 'enter', 'inner', 'never', 'water', 'paper', 'power', 'under', 'after', 'order',
  'learn', 'later', 'layer', 'share', 'smart', 'chart', 'apart', 'near', 'clear', 'year',
  'alone', 'phone', 'shine', 'line', 'fine', 'nine', 'mine', 'time', 'home', 'more',
  'corner', 'center', 'winter', 'dinner', 'winner', 'runner', 'summer', 'number', 'render', 'wander',
  'martin', 'artist', 'carbon', 'garden', 'harden', 'pardon', 'season', 'tensor', 'vector', 'mentor',
  'senior', 'junior', 'anchor', 'manner', 'master', 'faster', 'easier', 'higher', 'longer', 'deeper',
];

// Words targeting Colemak-DH's known SFBs & tricky pairs (sc/cs, kn/nk, ue/eu, pt/tp, lm/ml, cr/rc, dv/vd, gh, ln)
export const COLEMAK_DH_SFB_WORDS: string[] = [
  'scene', 'score', 'scan', 'scale', 'scope', 'screen', 'script', 'scroll', 'escape', 'music',
  'basic', 'focus', 'topic', 'civic', 'arctic', 'fabric', 'public', 'magic', 'logic', 'static',
  'knock', 'know', 'known', 'knight', 'knife', 'blank', 'think', 'thank', 'drink', 'blink',
  'queue', 'true', 'blue', 'clue', 'value', 'issue', 'argue', 'equal', 'guest', 'quest',
  'guide', 'build', 'fruit', 'quiet', 'quick', 'quite', 'fluid', 'neutral', 'europe', 'depth',
  'kept', 'adapt', 'accept', 'script', 'empty', 'output', 'input', 'prompt', 'attempt', 'captain',
  'calm', 'palm', 'film', 'elm', 'column', 'almost', 'helmet', 'salmon', 'already', 'normal',
  'craft', 'cream', 'create', 'credit', 'cross', 'crown', 'crush', 'march', 'search', 'arch',
  'force', 'source', 'circle', 'curve', 'drive', 'advise', 'divide', 'device', 'video', 'avoid',
  'right', 'night', 'light', 'sight', 'might', 'fight', 'height', 'weight', 'bright', 'tight',
  'ghost', 'laugh', 'tough', 'rough', 'enough', 'through', 'thought', 'brought', 'corner', 'colony',
];

// Words heavy on D, H, T, N, G, M, V, K — core Colemak-DH muscle memory
export const COLEMAK_DH_DH_DRILL_WORDS: string[] = [
  'hand', 'head', 'hard', 'held', 'hold', 'hide', 'hood', 'herd', 'dash', 'dish',
  'depth', 'death', 'had', 'hidden', 'method', 'handle', 'health', 'thread', 'shadow', 'holder',
  'harden', 'behind', 'beyond', 'second', 'should', 'friend', 'ground', 'though', 'within', 'driven',
  'vivid', 'given', 'move', 'make', 'mind', 'mark', 'kind', 'king', 'keep', 'dark',
  'desk', 'drink', 'magic', 'might', 'night', 'knight', 'things', 'giving', 'making', 'taking',
  'heading', 'holding', 'finding', 'sending', 'reading', 'heading', 'demand', 'modern', 'middle', 'handle',
  'garden', 'golden', 'gather', 'mother', 'father', 'better', 'hammer', 'manage', 'damage', 'demand',
  'kingdom', 'freedom', 'wisdom', 'random', 'seldom', 'tandem', 'device', 'advice', 'moving', 'hiking',
];

export interface CodeSnippetEntry {
  id: string;
  title: string;
  language: 'typescript' | 'python' | 'git' | 'sql';
  code: string;
}

export const CODE_SNIPPETS: CodeSnippetEntry[] = [
  {
    id: 'ts-1',
    title: 'TypeScript — Filter & Map',
    language: 'typescript',
    code: 'const active = items\n  .filter((item) => item.enabled && item.score >= 80)\n  .map((item) => ({ id: item.id, name: item.title }));',
  },
  {
    id: 'ts-2',
    title: 'TypeScript — Async Fetch',
    language: 'typescript',
    code: 'async function loadLesson(id: string): Promise<Lesson | null> {\n  const res = await fetch(`/api/lessons/${id}`);\n  if (!res.ok) return null;\n  return (await res.json()) as Lesson;\n}',
  },
  {
    id: 'ts-3',
    title: 'TypeScript — Generic Helper',
    language: 'typescript',
    code: 'export function clamp(val: number, min: number, max: number): number {\n  return Math.min(max, Math.max(min, val));\n}',
  },
  {
    id: 'py-1',
    title: 'Python — Dict Comprehension',
    language: 'python',
    code: 'def count_errors(events: list[dict]) -> dict[str, int]:\n    keys = {e["key"] for e in events if not e["ok"]}\n    return {k: sum(1 for e in events if e["key"] == k) for k in keys}',
  },
  {
    id: 'py-2',
    title: 'Python — File Reader',
    language: 'python',
    code: 'with open("keymap.json", "r", encoding="utf-8") as fh:\n    data = json.load(fh)\n    print(f"Loaded {len(data)} layers")',
  },
  {
    id: 'git-1',
    title: 'Git & Shell — Branch Workflow',
    language: 'git',
    code: 'git status && git fetch origin\ngit switch -c feat/split-dh-layout\ngit add -p && git commit -m "feat: support 36-key preset"\ngit log --oneline -n 10',
  },
  {
    id: 'git-2',
    title: 'Shell — Search & Pipe',
    language: 'git',
    code: 'rg "resolveTargetKey" src/ | head -n 20\nnpm run typecheck && npm run test -- --run',
  },
  {
    id: 'sql-1',
    title: 'SQL — Aggregation',
    language: 'sql',
    code: 'SELECT section_id, COUNT(*) AS done, AVG(best_wpm) AS avg_wpm\nFROM lesson_progress\nWHERE best_accuracy >= 92\nGROUP BY section_id\nORDER BY avg_wpm DESC;',
  },
  {
    id: 'sql-2',
    title: 'JSON — QMK Config',
    language: 'sql',
    code: '{\n  "keyboard": "crkbd/rev1",\n  "keymap": "colemak_dh",\n  "tapping_term": 180,\n  "combo": true\n}',
  },
];

export const VIETNAMESE_WORDS: string[] = [
  'mình', 'bạn', 'tôi', 'chúng', 'người', 'làm', 'việc', 'học', 'tập', 'gõ',
  'phím', 'nhanh', 'chậm', 'đúng', 'ngón', 'bàn', 'tay', 'giữa', 'trên', 'dưới',
  'trái', 'phải', 'cái', 'trỏ', 'áp', 'út', 'thời', 'gian', 'mỗi', 'ngày',
  'tiếng', 'việt', 'lập', 'trình', 'máy', 'tính', 'màn', 'hình', 'đường', 'trường',
  'được', 'không', 'cũng', 'nhưng', 'vẫn', 'luôn', 'nên', 'cần', 'muốn', 'thích',
  'nhiều', 'chút', 'luyện', 'chính', 'xác', 'tốc', 'độ', 'ổn', 'định', 'nhịp',
  'thở', 'đều', 'thoải', 'mái', 'khỏe', 'đẹp', 'sáng', 'tối', 'sớm', 'muộn',
  'cuối', 'đầu', 'tiên', 'cuộc', 'sống', 'công', 'dụng', 'cách', 'hiểu', 'nhớ',
  'bài', 'giảng', 'điểm', 'sao', 'kết', 'quả', 'tiến', 'bộ', 'thử', 'thách',
  'tập', 'trung', 'dòng', 'chữ', 'câu', 'đoạn', 'văn', 'phần', 'mềm', 'dữ',
  'liệu', 'ngôn', 'ngữ', 'mạng', 'khóa', 'nút', 'chuyển', 'lớp', 'ký', 'tự',
  'dấu', 'phẩy', 'chấm', 'hỏi', 'ngoặc', 'thư', 'giãn', 'vai', 'cổ', 'lưng',
  'nguyên', 'âm', 'thanh', 'điệu', 'ghép', 'đôi', 'trọng', 'phân', 'tích', 'thống',
  'kê', 'lỗi', 'sai', 'sửa', 'lại', 'mới', 'cũ', 'chắc', 'bền', 'dài',
  'hơn', 'kém', 'trước', 'sau', 'ngay', 'rất', 'quá', 'khá', 'thật', 'biết',
  'nguyễn', 'trần', 'hoàng', 'phạm', 'minh', 'hà', 'nội', 'đà', 'nẵng', 'hồ',
];

export const VIETNAMESE_SENTENCES: string[] = [
  'Bàn phím chia đôi giúp hai vai mở rộng tự nhiên và giảm áp lực cho cổ tay khi gõ lâu.',
  'Với bố cục Colemak-DH, các phím thường dùng nhất nằm gọn ngay dưới tám ngón tay nghỉ.',
  'Đừng chạy theo tốc độ ngay từ ngày đầu; độ chính xác ổn định sẽ tự động kéo tốc độ lên.',
  'Khi cảm nhận được gờ nổi ở phím T và N, bạn không cần cúi xuống nhìn bàn phím nữa.',
  'Mỗi buổi luyện chỉ cần mười đến mười lăm phút nhưng duy trì đều đặn suốt nhiều tuần.',
  'Tiếng Việt gõ bằng Telex trên Colemak-DH rất mượt vì các phím dấu S và R nằm ngay hàng giữa.',
  'Ngón cái là ngón khỏe nhất nên đảm nhận phím Space, Enter và chuyển lớp ký hiệu là rất hợp lý.',
  'Hãy thả lỏng cánh tay, thở đều và để từng ngón tay gõ dứt khoát thay vì đập mạnh xuống keycap.',
  'Mỗi lần sửa một lỗi sai là một lần não bộ ghi nhớ chính xác hơn vị trí của phím đó.',
  'Lập trình viên thường xuyên dùng dấu ngoặc và toán tử nên làm chủ Layer ký hiệu là bước tiến lớn.',
];
