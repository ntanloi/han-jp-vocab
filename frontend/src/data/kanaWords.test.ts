import { describe, expect, it } from 'vitest';
import { getOrderedLessons } from './kanaCurriculum';
import {
  KANA_WORDS,
  computeWrongWordChars,
  getAllKanaCharsForScript,
  getEligibleWords,
  getWordTrackedChars,
  isValidKanaTile,
  tokenizeKanaWord,
} from './kanaWords';

describe('kanaWords', () => {
  it('tách mọi từ thành các ô hợp lệ và ghép lại đúng chuỗi gốc', () => {
    for (const word of KANA_WORDS) {
      const tokens = tokenizeKanaWord(word.kana, word.script);
      expect(tokens.length).toBeGreaterThan(0);
      expect(tokens.join('')).toBe(word.kana);
      for (const token of tokens) {
        expect(isValidKanaTile(token, word.script)).toBe(true);
      }
    }
  });

  it('giữ âm ghép là một ô và っ/ッ/ー là ô riêng', () => {
    expect(tokenizeKanaWord('しゃしん', 'HIRAGANA')).toEqual(['しゃ', 'し', 'ん']);
    expect(tokenizeKanaWord('おちゃ', 'HIRAGANA')).toEqual(['お', 'ちゃ']);
    expect(tokenizeKanaWord('きって', 'HIRAGANA')).toEqual(['き', 'っ', 'て']);
    expect(tokenizeKanaWord('シャツ', 'KATAKANA')).toEqual(['シャ', 'ツ']);
    expect(tokenizeKanaWord('コーヒー', 'KATAKANA')).toEqual(['コ', 'ー', 'ヒ', 'ー']);
    expect(tokenizeKanaWord('ベッド', 'KATAKANA')).toEqual(['ベ', 'ッ', 'ド']);
  });

  it('loại bỏ っ/ッ/ー khỏi trackedChars', () => {
    const kitte = KANA_WORDS.find((w) => w.kana === 'きって')!;
    const coffee = KANA_WORDS.find((w) => w.kana === 'コーヒー')!;
    expect(getWordTrackedChars(kitte)).toEqual(['き', 'て']);
    expect(getWordTrackedChars(coffee)).toEqual(['コ', 'ヒ']);
  });

  it('chỉ tính sai những chữ bị đặt nhầm trong bài ghép từ', () => {
    expect(computeWrongWordChars(['さ', 'か', 'な'], ['さ', 'な', 'か'])).toEqual(['か', 'な']);
    expect(computeWrongWordChars(['き', 'っ', 'て'], ['き', 'て', 'っ'])).toEqual(['て']);
    expect(computeWrongWordChars(['す', 'し'], ['す', 'し'])).toEqual([]);
  });

  it('chỉ mở từ khi toàn bộ ô đã học và bỏ chặng không có từ phù hợp', () => {
    const hiraA = getOrderedLessons('HIRAGANA').find((l) => l.id === 'hira-basic-A-4')!;
    const aWords = getEligibleWords('HIRAGANA', hiraA.unlockedPool).map((w) => w.kana);
    expect(aWords).toEqual(expect.arrayContaining(['あい', 'いえ', 'うえ', 'あお']));

    // Katakana A and K (ケーキ needs ー) have no eligible words before special unit.
    const kataIds = getOrderedLessons('KATAKANA').map((l) => l.id);
    expect(kataIds).not.toContain('kata-basic-A-4');
    expect(kataIds).not.toContain('kata-basic-K-4');

    // Special unit unlocks ー / ッ words.
    const kataFull = [
      ...getAllKanaCharsForScript('KATAKANA'),
      'ッ',
      'ー',
    ];
    const specialKata = getEligibleWords('KATAKANA', kataFull).map((w) => w.kana);
    expect(specialKata).toEqual(
      expect.arrayContaining(['ケーキ', 'タクシー', 'ノート', 'コーヒー', 'ベッド', 'カップ']),
    );
  });
});
