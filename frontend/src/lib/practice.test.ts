import { describe, expect, it } from 'vitest';
import type { WordItem } from './api';
import {
  buildMultipleChoiceQuestions,
  checkFillBlankAnswer,
  getModeAvailability,
  splitMatchingRounds,
} from './practice';

function makeWord(id: number, term: string, reading: string | null, meaning: string): WordItem {
  return {
    id,
    collectionId: 1,
    term,
    reading,
    meaning,
    exampleSentence: null,
    note: null,
    duplicate: false,
    createdAt: '2026-12-27T04:00:00Z',
    updatedAt: '2026-12-27T04:00:00Z',
  };
}

describe('practice engine', () => {
  it('kiểm tra điều kiện mở khoá cho từng chế độ luyện tập', () => {
    const twoWords = [makeWord(1, '学生', 'がくせい', 'học sinh'), makeWord(2, '先生', 'せんせい', 'giáo viên')];
    expect(getModeAvailability('FLASHCARD', twoWords).unlocked).toBe(true);
    expect(getModeAvailability('FILL_BLANK', twoWords).unlocked).toBe(false);
    expect(getModeAvailability('FILL_BLANK', twoWords).reason).toContain('2 từ');

    const dupMeanings = [
      makeWord(1, '学生', null, 'học sinh'),
      makeWord(2, '生徒', null, 'học sinh'),
      makeWord(3, '先生', null, 'giáo viên'),
      makeWord(4, '学校', null, 'trường học'),
    ];
    expect(getModeAvailability('MATCHING', dupMeanings).unlocked).toBe(true);
    expect(getModeAvailability('MULTIPLE_CHOICE', dupMeanings).unlocked).toBe(false);
    expect(getModeAvailability('MULTIPLE_CHOICE', dupMeanings).reason).toContain('4 nghĩa khác nhau');
  });

  it('sinh câu trắc nghiệm 4 đáp án không trùng nghĩa cả hai chiều', () => {
    const pool = [
      makeWord(1, '学生', 'がくせい', 'học sinh'),
      makeWord(2, '先生', 'せんせい', 'giáo viên'),
      makeWord(3, '学校', 'がっこう', 'trường học'),
      makeWord(4, '本', 'ほん', 'sách'),
      makeWord(5, '水', 'みず', 'nước'),
    ];

    const questionsToMeaning = buildMultipleChoiceQuestions([pool[0]], pool, 'TERM_TO_MEANING', () => 0.3);
    expect(questionsToMeaning).toHaveLength(1);
    expect(questionsToMeaning[0].options).toHaveLength(4);
    expect(questionsToMeaning[0].options.filter((o) => o.isCorrect)).toHaveLength(1);
    expect(new Set(questionsToMeaning[0].options.map((o) => o.label)).size).toBe(4);

    const questionsToTerm = buildMultipleChoiceQuestions([pool[0]], pool, 'MEANING_TO_TERM', () => 0.7);
    expect(questionsToTerm[0].prompt).toBe('học sinh');
    expect(questionsToTerm[0].options).toHaveLength(4);
    expect(new Set(questionsToTerm[0].options.map((o) => o.label)).size).toBe(4);
  });

  it('chấm điền từ chấp nhận kanji hoặc kana với tiếng Nhật, chỉ Hangul với tiếng Hàn', () => {
    const jaWord = makeWord(1, '学生', 'がくせい', 'học sinh');
    const koWord = makeWord(2, '학생', 'haksaeng', 'học sinh');

    expect(checkFillBlankAnswer(' 学生 ', jaWord, 'JA')).toBe(true);
    expect(checkFillBlankAnswer('がくせい'.normalize('NFD'), jaWord, 'JA')).toBe(true);
    expect(checkFillBlankAnswer('せんせい', jaWord, 'JA')).toBe(false);

    expect(checkFillBlankAnswer('학생', koWord, 'KO')).toBe(true);
    expect(checkFillBlankAnswer('haksaeng', koWord, 'KO')).toBe(false);
  });

  it('chia lượt ghép từ cân đối 4-6 cặp', () => {
    const makeList = (n: number) => Array.from({ length: n }, (_, i) => makeWord(i + 1, `t${i}`, null, `m${i}`));

    expect(splitMatchingRounds(makeList(5)).map((r) => r.length)).toEqual([5]);
    expect(splitMatchingRounds(makeList(10)).map((r) => r.length)).toEqual([5, 5]);
    expect(splitMatchingRounds(makeList(11)).map((r) => r.length)).toEqual([6, 5]);
    expect(splitMatchingRounds(makeList(13)).map((r) => r.length)).toEqual([5, 4, 4]);
  });
});
