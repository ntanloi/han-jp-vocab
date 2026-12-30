export type KanaGroup = 'basic' | 'dakuon' | 'yoon';
export type KanaScript = 'HIRAGANA' | 'KATAKANA';

export interface KanaEntry {
  hiragana: string;
  katakana: string;
  romaji: string;
  group: KanaGroup;
  row: string;
  note?: string;
}

export interface KanaRow {
  label: string;
  group: KanaGroup;
  columns: 5 | 3;
  items: (KanaEntry | null)[];
}

function e(
  hiragana: string,
  katakana: string,
  romaji: string,
  group: KanaGroup,
  row: string,
  note?: string,
): KanaEntry {
  return { hiragana, katakana, romaji, group, row, note };
}

export const KANA_ROWS: KanaRow[] = [
  // Âm cơ bản (seion — 46 ký tự)
  {
    label: 'A',
    group: 'basic',
    columns: 5,
    items: [
      e('あ', 'ア', 'a', 'basic', 'A'),
      e('い', 'イ', 'i', 'basic', 'A'),
      e('う', 'ウ', 'u', 'basic', 'A'),
      e('え', 'エ', 'e', 'basic', 'A'),
      e('お', 'オ', 'o', 'basic', 'A'),
    ],
  },
  {
    label: 'K',
    group: 'basic',
    columns: 5,
    items: [
      e('か', 'カ', 'ka', 'basic', 'K'),
      e('き', 'キ', 'ki', 'basic', 'K'),
      e('く', 'ク', 'ku', 'basic', 'K'),
      e('け', 'ケ', 'ke', 'basic', 'K'),
      e('こ', 'コ', 'ko', 'basic', 'K'),
    ],
  },
  {
    label: 'S',
    group: 'basic',
    columns: 5,
    items: [
      e('さ', 'サ', 'sa', 'basic', 'S'),
      e('し', 'シ', 'shi', 'basic', 'S'),
      e('す', 'ス', 'su', 'basic', 'S'),
      e('せ', 'セ', 'se', 'basic', 'S'),
      e('そ', 'ソ', 'so', 'basic', 'S'),
    ],
  },
  {
    label: 'T',
    group: 'basic',
    columns: 5,
    items: [
      e('た', 'タ', 'ta', 'basic', 'T'),
      e('ち', 'チ', 'chi', 'basic', 'T'),
      e('つ', 'ツ', 'tsu', 'basic', 'T'),
      e('て', 'テ', 'te', 'basic', 'T'),
      e('と', 'ト', 'to', 'basic', 'T'),
    ],
  },
  {
    label: 'N',
    group: 'basic',
    columns: 5,
    items: [
      e('な', 'ナ', 'na', 'basic', 'N'),
      e('に', 'ニ', 'ni', 'basic', 'N'),
      e('ぬ', 'ヌ', 'nu', 'basic', 'N'),
      e('ね', 'ネ', 'ne', 'basic', 'N'),
      e('の', 'ノ', 'no', 'basic', 'N'),
    ],
  },
  {
    label: 'H',
    group: 'basic',
    columns: 5,
    items: [
      e('は', 'ハ', 'ha', 'basic', 'H'),
      e('ひ', 'ヒ', 'hi', 'basic', 'H'),
      e('ふ', 'フ', 'fu', 'basic', 'H'),
      e('へ', 'ヘ', 'he', 'basic', 'H'),
      e('ほ', 'ホ', 'ho', 'basic', 'H'),
    ],
  },
  {
    label: 'M',
    group: 'basic',
    columns: 5,
    items: [
      e('ま', 'マ', 'ma', 'basic', 'M'),
      e('み', 'ミ', 'mi', 'basic', 'M'),
      e('む', 'ム', 'mu', 'basic', 'M'),
      e('め', 'メ', 'me', 'basic', 'M'),
      e('も', 'モ', 'mo', 'basic', 'M'),
    ],
  },
  {
    label: 'Y',
    group: 'basic',
    columns: 5,
    items: [
      e('や', 'ヤ', 'ya', 'basic', 'Y'),
      null,
      e('ゆ', 'ユ', 'yu', 'basic', 'Y'),
      null,
      e('よ', 'ヨ', 'yo', 'basic', 'Y'),
    ],
  },
  {
    label: 'R',
    group: 'basic',
    columns: 5,
    items: [
      e('ら', 'ラ', 'ra', 'basic', 'R'),
      e('り', 'リ', 'ri', 'basic', 'R'),
      e('る', 'ル', 'ru', 'basic', 'R'),
      e('れ', 'レ', 're', 'basic', 'R'),
      e('ろ', 'ロ', 'ro', 'basic', 'R'),
    ],
  },
  {
    label: 'W',
    group: 'basic',
    columns: 5,
    items: [
      e('わ', 'ワ', 'wa', 'basic', 'W'),
      null,
      null,
      null,
      e('を', 'ヲ', 'wo', 'basic', 'W', 'Thường phát âm là "o" khi làm trợ từ'),
    ],
  },
  {
    label: 'N*',
    group: 'basic',
    columns: 5,
    items: [
      e('ん', 'ン', 'n', 'basic', 'N*'),
      null,
      null,
      null,
      null,
    ],
  },

  // Âm đục & bán đục (dakuon & handakuon — 25 ký tự)
  {
    label: 'G',
    group: 'dakuon',
    columns: 5,
    items: [
      e('が', 'ガ', 'ga', 'dakuon', 'G'),
      e('ぎ', 'ギ', 'gi', 'dakuon', 'G'),
      e('ぐ', 'グ', 'gu', 'dakuon', 'G'),
      e('げ', 'ゲ', 'ge', 'dakuon', 'G'),
      e('ご', 'ゴ', 'go', 'dakuon', 'G'),
    ],
  },
  {
    label: 'Z',
    group: 'dakuon',
    columns: 5,
    items: [
      e('ざ', 'ザ', 'za', 'dakuon', 'Z'),
      e('じ', 'ジ', 'ji', 'dakuon', 'Z'),
      e('ず', 'ズ', 'zu', 'dakuon', 'Z'),
      e('ぜ', 'ゼ', 'ze', 'dakuon', 'Z'),
      e('ぞ', 'ゾ', 'zo', 'dakuon', 'Z'),
    ],
  },
  {
    label: 'D',
    group: 'dakuon',
    columns: 5,
    items: [
      e('だ', 'ダ', 'da', 'dakuon', 'D'),
      e('ぢ', 'ヂ', 'ji', 'dakuon', 'D', 'Âm đục của ち/チ (phát âm giống じ/ジ)'),
      e('づ', 'ヅ', 'zu', 'dakuon', 'D', 'Âm đục của つ/ツ (phát âm giống ず/ズ)'),
      e('で', 'デ', 'de', 'dakuon', 'D'),
      e('ど', 'ド', 'do', 'dakuon', 'D'),
    ],
  },
  {
    label: 'B',
    group: 'dakuon',
    columns: 5,
    items: [
      e('ば', 'バ', 'ba', 'dakuon', 'B'),
      e('び', 'ビ', 'bi', 'dakuon', 'B'),
      e('ぶ', 'ブ', 'bu', 'dakuon', 'B'),
      e('べ', 'ベ', 'be', 'dakuon', 'B'),
      e('ぼ', 'ボ', 'bo', 'dakuon', 'B'),
    ],
  },
  {
    label: 'P',
    group: 'dakuon',
    columns: 5,
    items: [
      e('ぱ', 'パ', 'pa', 'dakuon', 'P'),
      e('ぴ', 'ピ', 'pi', 'dakuon', 'P'),
      e('ぷ', 'プ', 'pu', 'dakuon', 'P'),
      e('ぺ', 'ペ', 'pe', 'dakuon', 'P'),
      e('ぽ', 'ポ', 'po', 'dakuon', 'P'),
    ],
  },

  // Âm ghép (yōon — 33 ký tự)
  {
    label: 'KY',
    group: 'yoon',
    columns: 3,
    items: [
      e('きゃ', 'キャ', 'kya', 'yoon', 'KY'),
      e('きゅ', 'キュ', 'kyu', 'yoon', 'KY'),
      e('きょ', 'キョ', 'kyo', 'yoon', 'KY'),
    ],
  },
  {
    label: 'SH',
    group: 'yoon',
    columns: 3,
    items: [
      e('しゃ', 'シャ', 'sha', 'yoon', 'SH'),
      e('しゅ', 'シュ', 'shu', 'yoon', 'SH'),
      e('しょ', 'ショ', 'sho', 'yoon', 'SH'),
    ],
  },
  {
    label: 'CH',
    group: 'yoon',
    columns: 3,
    items: [
      e('ちゃ', 'チャ', 'cha', 'yoon', 'CH'),
      e('ちゅ', 'チュ', 'chu', 'yoon', 'CH'),
      e('ちょ', 'チョ', 'cho', 'yoon', 'CH'),
    ],
  },
  {
    label: 'NY',
    group: 'yoon',
    columns: 3,
    items: [
      e('にゃ', 'ニャ', 'nya', 'yoon', 'NY'),
      e('にゅ', 'ニュ', 'nyu', 'yoon', 'NY'),
      e('にょ', 'ニョ', 'nyo', 'yoon', 'NY'),
    ],
  },
  {
    label: 'HY',
    group: 'yoon',
    columns: 3,
    items: [
      e('ひゃ', 'ヒャ', 'hya', 'yoon', 'HY'),
      e('ひゅ', 'ヒュ', 'hyu', 'yoon', 'HY'),
      e('ひょ', 'ヒョ', 'hyo', 'yoon', 'HY'),
    ],
  },
  {
    label: 'MY',
    group: 'yoon',
    columns: 3,
    items: [
      e('みゃ', 'ミャ', 'mya', 'yoon', 'MY'),
      e('みゅ', 'ミュ', 'myu', 'yoon', 'MY'),
      e('みょ', 'ミョ', 'myo', 'yoon', 'MY'),
    ],
  },
  {
    label: 'RY',
    group: 'yoon',
    columns: 3,
    items: [
      e('りゃ', 'リャ', 'rya', 'yoon', 'RY'),
      e('りゅ', 'リュ', 'ryu', 'yoon', 'RY'),
      e('りょ', 'リョ', 'ryo', 'yoon', 'RY'),
    ],
  },
  {
    label: 'GY',
    group: 'yoon',
    columns: 3,
    items: [
      e('ぎゃ', 'ギャ', 'gya', 'yoon', 'GY'),
      e('ぎゅ', 'ギュ', 'gyu', 'yoon', 'GY'),
      e('ぎょ', 'ギョ', 'gyo', 'yoon', 'GY'),
    ],
  },
  {
    label: 'J',
    group: 'yoon',
    columns: 3,
    items: [
      e('じゃ', 'ジャ', 'ja', 'yoon', 'J'),
      e('じゅ', 'ジュ', 'ju', 'yoon', 'J'),
      e('じょ', 'ジョ', 'jo', 'yoon', 'J'),
    ],
  },
  {
    label: 'BY',
    group: 'yoon',
    columns: 3,
    items: [
      e('びゃ', 'ビャ', 'bya', 'yoon', 'BY'),
      e('びゅ', 'ビュ', 'byu', 'yoon', 'BY'),
      e('びょ', 'ビョ', 'byo', 'yoon', 'BY'),
    ],
  },
  {
    label: 'PY',
    group: 'yoon',
    columns: 3,
    items: [
      e('ぴゃ', 'ピャ', 'pya', 'yoon', 'PY'),
      e('ぴゅ', 'ピュ', 'pyu', 'yoon', 'PY'),
      e('ぴょ', 'ピョ', 'pyo', 'yoon', 'PY'),
    ],
  },
];

export const ALL_KANA: KanaEntry[] = KANA_ROWS.flatMap((row) =>
  row.items.filter((item): item is KanaEntry => item !== null),
);

export function getKanaChar(entry: KanaEntry, script: KanaScript): string {
  return script === 'HIRAGANA' ? entry.hiragana : entry.katakana;
}

export function getKanaByGroup(group: KanaGroup | 'all'): KanaEntry[] {
  if (group === 'all') {
    return ALL_KANA;
  }
  return ALL_KANA.filter((item) => item.group === group);
}

export function getKanaRowsByGroup(group: KanaGroup): KanaRow[] {
  return KANA_ROWS.filter((row) => row.group === group);
}
