import { describe, expect, it } from 'vitest';
import { ALL_KANA, KANA_ROWS, getKanaByGroup } from './kanaData';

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

  it('mỗi hàng kana trong cùng nhóm có label duy nhất (tránh lỗi trùng React key)', () => {
    const keys = KANA_ROWS.map((row) => `${row.group}-${row.label}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
