export type HangulGroup =
  | 'basic_vowel'
  | 'basic_consonant'
  | 'double_consonant'
  | 'compound_vowel';

export interface HangulEntry {
  char: string;
  roman: string;
  name: string;
  speechText: string;
  tip: string;
  sample: string;
  group: HangulGroup;
}

export interface BatchimRule {
  sound: string;
  consonants: string;
  exampleWord: string;
  exampleMeaning: string;
  exampleReading: string;
}

export const CHOSEONG = [
  'ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ',
  'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ',
] as const;

export const JUNGSEONG = [
  'ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ', 'ㅙ',
  'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ',
] as const;

export const JONGSEONG = [
  '', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ',
  'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ',
  'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ',
] as const;

export const COMMON_BATCHIM_CHOICES = ['', 'ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅇ'] as const;

export function composeHangul(
  consonant: string,
  vowel: string,
  batchim: string = '',
): string | null {
  const choIdx = CHOSEONG.indexOf(consonant as (typeof CHOSEONG)[number]);
  const jungIdx = JUNGSEONG.indexOf(vowel as (typeof JUNGSEONG)[number]);
  const jongIdx = JONGSEONG.indexOf(batchim as (typeof JONGSEONG)[number]);
  if (choIdx < 0 || jungIdx < 0 || jongIdx < 0) {
    return null;
  }
  const codePoint = 0xac00 + (choIdx * 21 + jungIdx) * 28 + jongIdx;
  return String.fromCodePoint(codePoint);
}

export const HANGUL_ENTRIES: HangulEntry[] = [
  // 10 nguyên âm cơ bản
  { char: 'ㅏ', roman: 'a', name: '아 (a)', speechText: '아', tip: 'Miệng mở rộng, gần như "a" tiếng Việt. Nét dọc, chấm sang phải.', sample: '가 (ga)', group: 'basic_vowel' },
  { char: 'ㅑ', roman: 'ya', name: '야 (ya)', speechText: '야', tip: 'Thêm 1 nét ngang từ ㅏ, đọc như "da/ya".', sample: '야구 (bóng chày)', group: 'basic_vowel' },
  { char: 'ㅓ', roman: 'eo', name: '어 (eo)', speechText: '어', tip: 'Miệng mở vừa, giữa "ơ" và "o" tiếng Việt. Chấm sang trái.', sample: '어머니 (mẹ)', group: 'basic_vowel' },
  { char: 'ㅕ', roman: 'yeo', name: '여 (yeo)', speechText: '여', tip: 'Thêm 1 nét ngang từ ㅓ, đọc nhanh "yơ".', sample: '여자 (phụ nữ)', group: 'basic_vowel' },
  { char: 'ㅗ', roman: 'o', name: '오 (o)', speechText: '오', tip: 'Tròn môi, gần như "ô". Nét ngang bên dưới, chấm chỉ lên.', sample: '오이 (dưa leo)', group: 'basic_vowel' },
  { char: 'ㅛ', roman: 'yo', name: '요 (yo)', speechText: '요', tip: 'Thêm 1 nét dọc từ ㅗ, đọc nhanh "yô".', sample: '요리 (nấu ăn)', group: 'basic_vowel' },
  { char: 'ㅜ', roman: 'u', name: '우 (u)', speechText: '우', tip: 'Chu môi như "u". Nét ngang bên trên, chấm chỉ xuống.', sample: '우유 (sữa)', group: 'basic_vowel' },
  { char: 'ㅠ', roman: 'yu', name: '유 (yu)', speechText: '유', tip: 'Thêm 1 nét dọc từ ㅜ, đọc nhanh "yu".', sample: '유리 (thuỷ tinh)', group: 'basic_vowel' },
  { char: 'ㅡ', roman: 'eu', name: '으 (eu)', speechText: '으', tip: 'Kéo khoé miệng sang ngang, gần giống "ư". Một nét ngang duy nhất.', sample: '그 (đó/anh ấy)', group: 'basic_vowel' },
  { char: 'ㅣ', roman: 'i', name: '이 (i)', speechText: '이', tip: 'Đọc rõ như "i" tiếng Việt. Một nét dọc duy nhất.', sample: '이름 (tên)', group: 'basic_vowel' },

  // 14 phụ âm cơ bản
  { char: 'ㄱ', roman: 'g/k', name: '기역 (giyeok)', speechText: '가', tip: 'Đầu từ đọc nhẹ gần "k/g", giữa từ đọc "g". Viết ngang rồi gập xuống.', sample: '가방 (cặp sách)', group: 'basic_consonant' },
  { char: 'ㄴ', roman: 'n', name: '니은 (nieun)', speechText: '나', tip: 'Đọc như "n" tiếng Việt. Viết từ trên xuống rồi sang phải.', sample: '나무 (cái cây)', group: 'basic_consonant' },
  { char: 'ㄷ', roman: 'd/t', name: '디귿 (digeut)', speechText: '다', tip: 'Đầu từ gần "t/đ" nhẹ, giữa từ đọc "đ".', sample: '다리 (cây cầu/chân)', group: 'basic_consonant' },
  { char: 'ㄹ', roman: 'r/l', name: '리을 (rieul)', speechText: '라', tip: 'Đầu âm tiết đọc nhẹ như "r/l", làm batchim đọc như "l".', sample: '라면 (mì gói)', group: 'basic_consonant' },
  { char: 'ㅁ', roman: 'm', name: '미음 (mieum)', speechText: '마', tip: 'Hình vuông như cái miệng — đọc "m".', sample: '마음 (tấm lòng)', group: 'basic_consonant' },
  { char: 'ㅂ', roman: 'b/p', name: '비읍 (bieup)', speechText: '바', tip: 'Đầu từ gần "p/b" nhẹ, giữa từ đọc "b".', sample: '바다 (biển)', group: 'basic_consonant' },
  { char: 'ㅅ', roman: 's', name: '시옷 (siot)', speechText: '사', tip: 'Đọc "s" nhẹ; đi với ㅣ/ㅑ/ㅕ/ㅛ/ㅠ đọc hơi giống "sh".', sample: '사과 (quả táo)', group: 'basic_consonant' },
  { char: 'ㅇ', roman: 'ng/câm', name: '이응 (ieung)', speechText: '아', tip: 'Đứng đầu âm tiết là ÂM CÂM (chỉ đệm trước nguyên âm); đứng cuối đọc "ng".', sample: '아이 (em bé)', group: 'basic_consonant' },
  { char: 'ㅈ', roman: 'j', name: '지읒 (jieut)', speechText: '자', tip: 'Đọc gần "ch/j" nhẹ, không bật hơi mạnh.', sample: '자전거 (xe đạp)', group: 'basic_consonant' },
  { char: 'ㅊ', roman: 'ch', name: '치읓 (chieut)', speechText: '차', tip: 'Âm bật hơi của ㅈ — đọc "ch" bật mạnh luồng hơi.', sample: '차 (trà/xe)', group: 'basic_consonant' },
  { char: 'ㅋ', roman: 'k', name: '키읔 (kieuk)', speechText: '카', tip: 'Âm bật hơi của ㄱ — đọc "kh/k" bật hơi.', sample: '카메라 (máy ảnh)', group: 'basic_consonant' },
  { char: 'ㅌ', roman: 't', name: '티읕 (tieut)', speechText: '타', tip: 'Âm bật hơi của ㄷ — đọc "th/t" bật hơi.', sample: '토마토 (cà chua)', group: 'basic_consonant' },
  { char: 'ㅍ', roman: 'p', name: '피읖 (pieup)', speechText: '파', tip: 'Âm bật hơi của ㅂ — đọc "p" bật hơi.', sample: '포도 (quả nho)', group: 'basic_consonant' },
  { char: 'ㅎ', roman: 'h', name: '히읗 (hieut)', speechText: '하', tip: 'Đọc như "h" tiếng Việt.', sample: '하늘 (bầu trời)', group: 'basic_consonant' },

  // 5 phụ âm căng (double consonants)
  { char: 'ㄲ', roman: 'kk', name: '쌍기역 (ssang-giyeok)', speechText: '까', tip: 'Căng cổ họng, không bật hơi, mạnh hơn ㄱ.', sample: '까치 (chim ác là)', group: 'double_consonant' },
  { char: 'ㄸ', roman: 'tt', name: '쌍디귿 (ssang-digeut)', speechText: '따', tip: 'Căng âm, không bật hơi, đọc chắc gọn hơn ㄷ.', sample: '딸기 (dâu tây)', group: 'double_consonant' },
  { char: 'ㅃ', roman: 'pp', name: '쌍비읍 (ssang-bieup)', speechText: '빠', tip: 'Mím môi căng rồi bật gọn không hơi.', sample: '빵 (bánh mì)', group: 'double_consonant' },
  { char: 'ㅆ', roman: 'ss', name: '쌍시옷 (ssang-siot)', speechText: '싸', tip: 'Âm "x/s" sắc và căng hơn ㅅ.', sample: '쓰다 (viết/dùng)', group: 'double_consonant' },
  { char: 'ㅉ', roman: 'jj', name: '쌍지읒 (ssang-jieut)', speechText: '짜', tip: 'Đọc căng, dứt khoát hơn ㅈ.', sample: '짜다 (mặn)', group: 'double_consonant' },

  // 11 nguyên âm ghép (compound vowels)
  { char: 'ㅐ', roman: 'ae', name: '애 (ae)', speechText: '애', tip: 'Gần giống "e" mở rộng (trong giao tiếp hiện đại gần với ㅔ).', sample: '개 (con chó)', group: 'compound_vowel' },
  { char: 'ㅒ', roman: 'yae', name: '얘 (yae)', speechText: '얘', tip: 'Ghép y + ㅐ.', sample: '얘기 (câu chuyện)', group: 'compound_vowel' },
  { char: 'ㅔ', roman: 'e', name: '에 (e)', speechText: '에', tip: 'Đọc gần "ê/e" tiếng Việt.', sample: '세수 (rửa mặt)', group: 'compound_vowel' },
  { char: 'ㅖ', roman: 'ye', name: '예 (ye)', speechText: '예', tip: 'Ghép y + ㅔ (thường dùng trong 예 = vâng).', sample: '예 (vâng)', group: 'compound_vowel' },
  { char: 'ㅘ', roman: 'wa', name: '와 (wa)', speechText: '와', tip: 'Ghép ㅗ + ㅏ, đọc liền "oa".', sample: '과일 (trái cây)', group: 'compound_vowel' },
  { char: 'ㅙ', roman: 'wae', name: '왜 (wae)', speechText: '왜', tip: 'Ghép ㅗ + ㅐ, đọc liền "oe/ue".', sample: '왜 (tại sao)', group: 'compound_vowel' },
  { char: 'ㅚ', roman: 'oe', name: '외 (oe)', speechText: '외', tip: 'Hiện đại thường đọc giống "ue/we" (tương tự ㅙ, ㅞ).', sample: '외국 (nước ngoài)', group: 'compound_vowel' },
  { char: 'ㅝ', roman: 'wo', name: '워 (wo)', speechText: '워', tip: 'Ghép ㅜ + ㅓ, đọc liền "uơ".', sample: '원 (won)', group: 'compound_vowel' },
  { char: 'ㅞ', roman: 'we', name: '웨 (we)', speechText: '웨', tip: 'Ghép ㅜ + ㅔ, đọc liền "uê".', sample: '웨딩 (đám cưới)', group: 'compound_vowel' },
  { char: 'ㅟ', roman: 'wi', name: '위 (wi)', speechText: '위', tip: 'Ghép ㅜ + ㅣ, đọc liền "uy".', sample: '위 (phía trên)', group: 'compound_vowel' },
  { char: 'ㅢ', roman: 'ui', name: '의 (ui)', speechText: '의', tip: 'Ghép ㅡ + ㅣ (làm trợ từ sở hữu hay đọc thành "ê").', sample: '의사 (bác sĩ)', group: 'compound_vowel' },
];

export const BATCHIM_RULES: BatchimRule[] = [
  { sound: 'k', consonants: 'ㄱ, ㅋ, ㄲ', exampleWord: '책', exampleMeaning: 'sách', exampleReading: 'chaek' },
  { sound: 'n', consonants: 'ㄴ', exampleWord: '산', exampleMeaning: 'núi', exampleReading: 'san' },
  { sound: 't', consonants: 'ㄷ, ㅅ, ㅆ, ㅈ, ㅊ, ㅌ, ㅎ', exampleWord: '옷', exampleMeaning: 'quần áo', exampleReading: 'ot' },
  { sound: 'l', consonants: 'ㄹ', exampleWord: '말', exampleMeaning: 'lời nói / ngựa', exampleReading: 'mal' },
  { sound: 'm', consonants: 'ㅁ', exampleWord: '밤', exampleMeaning: 'đêm / hạt dẻ', exampleReading: 'bam' },
  { sound: 'p', consonants: 'ㅂ, ㅍ', exampleWord: '집', exampleMeaning: 'nhà', exampleReading: 'jip' },
  { sound: 'ng', consonants: 'ㅇ', exampleWord: '방', exampleMeaning: 'phòng', exampleReading: 'bang' },
];

export function getHangulByGroup(group: HangulGroup | 'all'): HangulEntry[] {
  if (group === 'all') {
    return HANGUL_ENTRIES;
  }
  return HANGUL_ENTRIES.filter((item) => item.group === group);
}
