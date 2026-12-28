import { describe, expect, it } from 'vitest';
import { HANGUL_ENTRIES, composeHangul, getHangulByGroup } from './hangulData';

describe('hangulData', () => {
  it('có đủ 40 jamo tiếng Hàn chuẩn không trùng lặp', () => {
    expect(getHangulByGroup('basic_vowel')).toHaveLength(10);
    expect(getHangulByGroup('basic_consonant')).toHaveLength(14);
    expect(getHangulByGroup('double_consonant')).toHaveLength(5);
    expect(getHangulByGroup('compound_vowel')).toHaveLength(11);
    expect(HANGUL_ENTRIES).toHaveLength(40);
    expect(new Set(HANGUL_ENTRIES.map((item) => item.char)).size).toBe(40);
  });

  it('ghép âm tiết Hangul đúng theo công thức Unicode', () => {
    expect(composeHangul('ㄱ', 'ㅏ')).toBe('가');
    expect(composeHangul('ㅎ', 'ㅏ', 'ㄴ')).toBe('한');
    expect(composeHangul('ㄱ', 'ㅡ', 'ㄹ')).toBe('글');
    expect(composeHangul('ㅇ', 'ㅏ', 'ㅇ')).toBe('앙');
  });
});
