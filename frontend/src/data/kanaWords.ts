import { ALL_KANA, type KanaScript, getKanaChar } from './kanaData';

export interface KanaWord {
  kana: string;
  romaji: string;
  meaningVi: string;
  script: KanaScript;
}

export const SPECIAL_TILES_BY_SCRIPT: Record<KanaScript, readonly string[]> = {
  HIRAGANA: ['っ'],
  KATAKANA: ['ッ', 'ー'],
};

const ALL_EXCLUDED_PROGRESS_CHARS = new Set(['っ', 'ッ', 'ー']);

const VALID_DIGRAPHS: Record<KanaScript, Set<string>> = {
  HIRAGANA: new Set(
    ALL_KANA.filter((entry) => entry.group === 'yoon').map((entry) => entry.hiragana),
  ),
  KATAKANA: new Set(
    ALL_KANA.filter((entry) => entry.group === 'yoon').map((entry) => entry.katakana),
  ),
};

const VALID_SINGLES: Record<KanaScript, Set<string>> = {
  HIRAGANA: new Set([
    ...ALL_KANA.filter((entry) => entry.group !== 'yoon').map((entry) => entry.hiragana),
    ...SPECIAL_TILES_BY_SCRIPT.HIRAGANA,
  ]),
  KATAKANA: new Set([
    ...ALL_KANA.filter((entry) => entry.group !== 'yoon').map((entry) => entry.katakana),
    ...SPECIAL_TILES_BY_SCRIPT.KATAKANA,
  ]),
};

function w(kana: string, romaji: string, meaningVi: string, script: KanaScript): KanaWord {
  return { kana, romaji, meaningVi, script };
}

export const KANA_WORDS: KanaWord[] = [
  // Hiragana — Hàng A
  w('あい', 'ai', 'tình yêu', 'HIRAGANA'),
  w('いえ', 'ie', 'nhà', 'HIRAGANA'),
  w('うえ', 'ue', 'trên', 'HIRAGANA'),
  w('あお', 'ao', 'màu xanh', 'HIRAGANA'),

  // Hiragana — Hàng K
  w('えき', 'eki', 'nhà ga', 'HIRAGANA'),
  w('かお', 'kao', 'mặt', 'HIRAGANA'),
  w('いけ', 'ike', 'ao', 'HIRAGANA'),
  w('あか', 'aka', 'màu đỏ', 'HIRAGANA'),
  w('こえ', 'koe', 'giọng', 'HIRAGANA'),

  // Hiragana — Hàng S
  w('すし', 'sushi', 'sushi', 'HIRAGANA'),
  w('かさ', 'kasa', 'ô', 'HIRAGANA'),
  w('あさ', 'asa', 'buổi sáng', 'HIRAGANA'),
  w('いす', 'isu', 'ghế', 'HIRAGANA'),
  w('せかい', 'sekai', 'thế giới', 'HIRAGANA'),

  // Hiragana — Hàng T
  w('うた', 'uta', 'bài hát', 'HIRAGANA'),
  w('くつ', 'kutsu', 'giày', 'HIRAGANA'),
  w('ちかてつ', 'chikatetsu', 'tàu điện ngầm', 'HIRAGANA'),
  w('とけい', 'tokei', 'đồng hồ', 'HIRAGANA'),

  // Hiragana — Hàng N
  w('なつ', 'natsu', 'mùa hè', 'HIRAGANA'),
  w('ねこ', 'neko', 'mèo', 'HIRAGANA'),
  w('いぬ', 'inu', 'chó', 'HIRAGANA'),
  w('にく', 'niku', 'thịt', 'HIRAGANA'),
  w('さかな', 'sakana', 'cá', 'HIRAGANA'),

  // Hiragana — Hàng H
  w('はな', 'hana', 'hoa', 'HIRAGANA'),
  w('ひと', 'hito', 'người', 'HIRAGANA'),
  w('ふね', 'fune', 'thuyền', 'HIRAGANA'),
  w('ほし', 'hoshi', 'ngôi sao', 'HIRAGANA'),
  w('はし', 'hashi', 'đũa', 'HIRAGANA'),

  // Hiragana — Hàng M
  w('うみ', 'umi', 'biển', 'HIRAGANA'),
  w('みみ', 'mimi', 'tai', 'HIRAGANA'),
  w('あめ', 'ame', 'mưa', 'HIRAGANA'),
  w('もも', 'momo', 'quả đào', 'HIRAGANA'),
  w('くも', 'kumo', 'mây', 'HIRAGANA'),

  // Hiragana — Hàng Y
  w('やま', 'yama', 'núi', 'HIRAGANA'),
  w('ゆき', 'yuki', 'tuyết', 'HIRAGANA'),
  w('おゆ', 'oyu', 'nước nóng', 'HIRAGANA'),
  w('ふゆ', 'fuyu', 'mùa đông', 'HIRAGANA'),

  // Hiragana — Hàng R
  w('そら', 'sora', 'bầu trời', 'HIRAGANA'),
  w('とり', 'tori', 'chim', 'HIRAGANA'),
  w('はる', 'haru', 'mùa xuân', 'HIRAGANA'),
  w('くるま', 'kuruma', 'ô tô', 'HIRAGANA'),
  w('さくら', 'sakura', 'hoa anh đào', 'HIRAGANA'),

  // Hiragana — Hàng W + ん
  w('わたし', 'watashi', 'tôi', 'HIRAGANA'),
  w('ほん', 'hon', 'sách', 'HIRAGANA'),
  w('かわ', 'kawa', 'sông', 'HIRAGANA'),
  w('みかん', 'mikan', 'quýt', 'HIRAGANA'),
  w('にほん', 'nihon', 'Nhật Bản', 'HIRAGANA'),

  // Hiragana — Âm đục & bán đục
  w('かぎ', 'kagi', 'chìa khoá', 'HIRAGANA'),
  w('かぜ', 'kaze', 'gió', 'HIRAGANA'),
  w('でんわ', 'denwa', 'điện thoại', 'HIRAGANA'),
  w('えんぴつ', 'enpitsu', 'bút chì', 'HIRAGANA'),

  // Hiragana — Âm ghép
  w('おちゃ', 'ocha', 'trà', 'HIRAGANA'),
  w('しゃしん', 'shashin', 'ảnh', 'HIRAGANA'),
  w('ひゃく', 'hyaku', 'một trăm', 'HIRAGANA'),

  // Hiragana — Quy tắc đặc biệt (âm ngắt っ, trường âm おう)
  w('きって', 'kitte', 'tem', 'HIRAGANA'),
  w('がっこう', 'gakkou', 'trường học', 'HIRAGANA'),

  // Katakana — Hàng K..W (từ có dấu ー tự mở sau chặng Quy tắc đặc biệt)
  w('ケーキ', 'kēki', 'bánh kem', 'KATAKANA'),
  w('アイス', 'aisu', 'kem', 'KATAKANA'),
  w('テスト', 'tesuto', 'bài kiểm tra', 'KATAKANA'),
  w('タクシー', 'takushī', 'taxi', 'KATAKANA'),
  w('テニス', 'tenisu', 'quần vợt', 'KATAKANA'),
  w('ノート', 'nōto', 'vở', 'KATAKANA'),
  w('コーヒー', 'kōhī', 'cà phê', 'KATAKANA'),
  w('ナイフ', 'naifu', 'dao', 'KATAKANA'),
  w('トマト', 'tomato', 'cà chua', 'KATAKANA'),
  w('メモ', 'memo', 'ghi chú', 'KATAKANA'),
  w('タイヤ', 'taiya', 'lốp xe', 'KATAKANA'),
  w('ホテル', 'hoteru', 'khách sạn', 'KATAKANA'),
  w('カメラ', 'kamera', 'máy ảnh', 'KATAKANA'),
  w('トイレ', 'toire', 'nhà vệ sinh', 'KATAKANA'),
  w('ミルク', 'miruku', 'sữa', 'KATAKANA'),
  w('ワイン', 'wain', 'rượu vang', 'KATAKANA'),
  w('レストラン', 'resutoran', 'nhà hàng', 'KATAKANA'),

  // Katakana — Âm đục / bán đục & âm ghép
  w('パン', 'pan', 'bánh mì', 'KATAKANA'),
  w('シャツ', 'shatsu', 'áo sơ mi', 'KATAKANA'),

  // Katakana — Quy tắc đặc biệt (âm ngắt ッ)
  w('ベッド', 'beddo', 'giường', 'KATAKANA'),
  w('カップ', 'kappu', 'cốc', 'KATAKANA'),
];

export function isValidKanaTile(tile: string, script: KanaScript): boolean {
  return VALID_DIGRAPHS[script].has(tile) || VALID_SINGLES[script].has(tile);
}

/**
 * Splits a kana word into playable tiles:
 * - Yoon digraphs (きゃ, しゃ, シャ...) stay as a single tile.
 * - Special marks (っ, ッ, ー) stay as separate single tiles.
 */
export function tokenizeKanaWord(kana: string, script: KanaScript): string[] {
  const tokens: string[] = [];
  const digraphs = VALID_DIGRAPHS[script];
  let i = 0;

  while (i < kana.length) {
    const pair = kana.slice(i, i + 2);
    if (pair.length === 2 && digraphs.has(pair)) {
      tokens.push(pair);
      i += 2;
      continue;
    }
    tokens.push(kana[i]);
    i += 1;
  }

  return tokens;
}

export function getWordTrackedChars(word: KanaWord): string[] {
  const unique = new Set<string>();
  for (const token of tokenizeKanaWord(word.kana, word.script)) {
    if (!ALL_EXCLUDED_PROGRESS_CHARS.has(token)) {
      unique.add(token);
    }
  }
  return Array.from(unique);
}

export function getEligibleWords(
  script: KanaScript,
  allowedChars: Iterable<string>,
): KanaWord[] {
  const allowedSet = allowedChars instanceof Set ? allowedChars : new Set(allowedChars);
  return KANA_WORDS.filter((word) => {
    if (word.script !== script) {
      return false;
    }
    const tokens = tokenizeKanaWord(word.kana, script);
    return tokens.length > 0 && tokens.every((token) => allowedSet.has(token));
  });
}

export function getAllKanaCharsForScript(script: KanaScript): string[] {
  return ALL_KANA.map((entry) => getKanaChar(entry, script));
}

/**
 * For WORD_BUILD mistakes, only marks the target tiles that were misplaced or missing,
 * excluding special non-tracked tiles (っ, ッ, ー).
 */
export function computeWrongWordChars(
  targetTokens: readonly string[],
  placedTokens: readonly string[],
): string[] {
  const wrong = new Set<string>();
  for (let i = 0; i < targetTokens.length; i++) {
    const expected = targetTokens[i];
    if (placedTokens[i] !== expected && !ALL_EXCLUDED_PROGRESS_CHARS.has(expected)) {
      wrong.add(expected);
    }
  }
  return Array.from(wrong);
}
