import { describe, expect, it } from 'vitest';
import { ALL_KANA, getKanaByGroup } from './kanaData';

describe('kanaData', () => {
  it('có đủ số lượng âm cơ bản, âm đục/bán đục và âm ghép', () => {
    expect(getKanaByGroup('basic')).toHaveLength(46);
    expect(getKanaByGroup('dakuon')).toHaveLength(25);
    expect(getKanaByGroup('yoon')).toHaveLength(33);
    expect(ALL_KANA).toHaveLength(104);
  });

  it('không trùng ký tự trong cùng bảng Hiragana hoặc Katakana', () => {
    expect(new Set(ALL_KANA.map((k) => k.hiragana)).size).toBe(104);
    expect(new Set(ALL_KANA.map((k) => k.katakana)).size).toBe(104);
  });
});
