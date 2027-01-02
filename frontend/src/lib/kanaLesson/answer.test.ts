import { describe, expect, it } from 'vitest';
import { checkRomajiAnswer } from './answer';

describe('kana romaji answer checker', () => {
  it('chấp nhận các biến thể romaji theo đặc tả, không phân biệt hoa thường/khoảng trắng', () => {
    expect(checkRomajiAnswer(' SI ', 'shi')).toBe(true);
    expect(checkRomajiAnswer('ti', 'chi')).toBe(true);
    expect(checkRomajiAnswer('TU', 'tsu')).toBe(true);
    expect(checkRomajiAnswer('hu', 'fu')).toBe(true);
    expect(checkRomajiAnswer('zi', 'ji')).toBe(true);
    expect(checkRomajiAnswer('o', 'wo')).toBe(true);
    expect(checkRomajiAnswer('nn', 'n')).toBe(true);
    expect(checkRomajiAnswer('sya', 'sha')).toBe(true);
    expect(checkRomajiAnswer('tyu', 'chu')).toBe(true);
    expect(checkRomajiAnswer('zyo', 'jo')).toBe(true);
    expect(checkRomajiAnswer('jya', 'ja')).toBe(true);
  });

  it('từ chối đáp án sai hoặc rỗng', () => {
    expect(checkRomajiAnswer('', 'a')).toBe(false);
    expect(checkRomajiAnswer('ka', 'sa')).toBe(false);
    expect(checkRomajiAnswer('shi', 'chi')).toBe(false);
  });
});
