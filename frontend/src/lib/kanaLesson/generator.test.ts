import { describe, expect, it } from 'vitest';
import { getOrderedLessons } from '../../data/kanaCurriculum';
import { tokenizeKanaWord } from '../../data/kanaWords';
import { areSoundsAmbiguous } from './distractors';
import { generateLesson } from './generator';
import type { KanaProgressMap } from './types';

function seededRng(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe('kana lesson generator', () => {
  it('cho kết quả giống nhau khi truyền cùng rng', () => {
    const lesson = getOrderedLessons('HIRAGANA')[0];
    const progress: KanaProgressMap = new Map();

    const first = generateLesson(lesson, progress, seededRng(42));
    const second = generateLesson(lesson, progress, seededRng(42));

    expect(first).toEqual(second);
  });

  it('đưa INTRO lên trước, luôn có đáp án đúng và không có lựa chọn trùng âm', () => {
    const lessons = getOrderedLessons('HIRAGANA');
    const dLesson = lessons.find((l) => l.id === 'hira-dakuon-Z-1')!;
    const progress: KanaProgressMap = new Map();

    const exercises = generateLesson(dLesson, progress, seededRng(7));
    const introCount = exercises.filter((e) => e.type === 'INTRO').length;
    expect(introCount).toBe(dLesson.newChars.length);
    expect(exercises.slice(0, introCount).every((e) => e.type === 'INTRO')).toBe(true);

    for (const ex of exercises) {
      if (ex.type === 'CHAR_TO_ROMAJI' || ex.type === 'ROMAJI_TO_CHAR' || ex.type === 'SOUND_TO_CHAR') {
        expect(ex.options.some((o) => o.value === ex.correctValue)).toBe(true);
        for (let i = 0; i < ex.options.length; i++) {
          for (let j = i + 1; j < ex.options.length; j++) {
            expect(
              areSoundsAmbiguous(ex.options[i].kanaChar, ex.options[j].kanaChar, ex.script),
            ).toBe(false);
          }
        }
      }

      if (ex.type === 'MATCH_PAIRS') {
        for (let i = 0; i < ex.pairs.length; i++) {
          for (let j = i + 1; j < ex.pairs.length; j++) {
            expect(
              areSoundsAmbiguous(ex.pairs[i].kanaChar, ex.pairs[j].kanaChar, ex.script),
            ).toBe(false);
          }
        }
      }
    }
  });

  it('không dùng chữ chưa mở khoá khi bài đã có từ 4 chữ trở lên', () => {
    const lesson = getOrderedLessons('HIRAGANA').find((l) => l.id === 'hira-basic-K-2')!;
    const allowed = new Set(lesson.unlockedPool);
    const exercises = generateLesson(lesson, new Map(), seededRng(99));

    for (const ex of exercises) {
      if (ex.type === 'MATCH_PAIRS') {
        for (const pair of ex.pairs) {
          expect(allowed.has(pair.kanaChar)).toBe(true);
        }
      } else if (ex.type === 'WORD_BUILD') {
        for (const tile of ex.tiles) {
          expect(allowed.has(tile.text)).toBe(true);
        }
      } else if (ex.type === 'WORD_READ') {
        for (const token of tokenizeKanaWord(ex.word, ex.script)) {
          expect(allowed.has(token)).toBe(true);
        }
      } else {
        expect(allowed.has(ex.kanaChar)).toBe(true);
        if ('options' in ex) {
          for (const option of ex.options) {
            expect(allowed.has(option.kanaChar)).toBe(true);
          }
        }
      }
    }
  });

  it('sinh câu TRACE trước WRITE cho bài nghe & viết, giữ MATCH_PAIRS trong giới hạn 18 câu', () => {
    const lesson = getOrderedLessons('HIRAGANA').find((l) => l.id === 'hira-basic-K-3')!;
    const exercises = generateLesson(lesson, new Map(), seededRng(15));

    expect(exercises.length).toBeGreaterThanOrEqual(12);
    expect(exercises.length).toBeLessThanOrEqual(18);
    expect(exercises.some((ex) => ex.type === 'MATCH_PAIRS')).toBe(true);

    for (const ch of lesson.unitChars) {
      const traceIdx = exercises.findIndex((ex) => ex.type === 'TRACE' && ex.kanaChar === ch);
      const writeIdx = exercises.findIndex((ex) => ex.type === 'WRITE' && ex.kanaChar === ch);
      expect(traceIdx).toBeGreaterThanOrEqual(0);
      expect(writeIdx).toBeGreaterThan(traceIdx);
    }
  });

  it('không sinh bài viết cho âm ghép và quy tắc đặc biệt', () => {
    const yoonLesson = getOrderedLessons('HIRAGANA').find((l) => l.stage === 'yoon')!;
    const specialLesson = getOrderedLessons('KATAKANA').find((l) => l.stage === 'special')!;

    const yoonExercises = generateLesson(yoonLesson, new Map(), seededRng(5));
    const specialExercises = generateLesson(specialLesson, new Map(), seededRng(5));

    expect(yoonExercises.some((ex) => ex.type === 'TRACE' || ex.type === 'WRITE')).toBe(false);
    expect(specialExercises.some((ex) => ex.type === 'TRACE' || ex.type === 'WRITE')).toBe(false);
  });

  it('không có từ hay ô nhiễu nào chứa chữ chưa học trong bài ghép từ', () => {
    for (const script of ['HIRAGANA', 'KATAKANA'] as const) {
      const wordLessons = getOrderedLessons(script).filter((l) => l.kind === 'word_build');
      for (const lesson of wordLessons) {
        const allowed = new Set(lesson.unlockedPool);
        const exercises = generateLesson(lesson, new Map(), seededRng(21));
        expect(exercises.some((ex) => ex.type === 'WORD_BUILD')).toBe(true);

        for (const ex of exercises) {
          if (ex.type === 'WORD_BUILD') {
            for (const token of ex.targetTokens) {
              expect(allowed.has(token)).toBe(true);
            }
            for (const tile of ex.tiles) {
              expect(allowed.has(tile.text)).toBe(true);
            }
          }
          if (ex.type === 'WORD_READ') {
            for (const token of tokenizeKanaWord(ex.word, ex.script)) {
              expect(allowed.has(token)).toBe(true);
            }
            expect(ex.options.some((o) => o.value === ex.correctValue)).toBe(true);
            expect(new Set(ex.options.map((o) => o.value)).size).toBe(4);
          }
        }
      }
    }
  });

  it('bài quy tắc đặc biệt giới thiệu thẻ trước, không đưa っ/ッ/ー vào trackedChars', () => {
    for (const script of ['HIRAGANA', 'KATAKANA'] as const) {
      const specialLesson = getOrderedLessons(script).find((l) => l.stage === 'special')!;
      const exercises = generateLesson(specialLesson, new Map(), seededRng(33));
      const intros = exercises.filter((e) => e.type === 'INTRO');
      expect(intros.length).toBeGreaterThanOrEqual(2);
      expect(exercises.slice(0, intros.length).every((e) => e.type === 'INTRO')).toBe(true);
      expect(exercises.some((e) => e.type === 'WORD_BUILD')).toBe(true);

      for (const ex of exercises) {
        expect(ex.trackedChars).not.toContain('っ');
        expect(ex.trackedChars).not.toContain('ッ');
        expect(ex.trackedChars).not.toContain('ー');
      }
    }
  });

  it('bài kiểm tra Katakana dùng ghép cặp Katakana ↔ Hiragana không trùng âm', () => {
    const checkpoint = getOrderedLessons('KATAKANA').find((l) => l.isCheckpoint)!;
    const exercises = generateLesson(checkpoint, new Map(), seededRng(11));
    const pairEx = exercises.find((e) => e.type === 'MATCH_PAIRS');
    expect(pairEx).toBeDefined();
    if (pairEx && pairEx.type === 'MATCH_PAIRS') {
      expect(pairEx.pairMode).toBe('HIRA_KATA');
      for (let i = 0; i < pairEx.pairs.length; i++) {
        for (let j = i + 1; j < pairEx.pairs.length; j++) {
          expect(
            areSoundsAmbiguous(pairEx.pairs[i].kanaChar, pairEx.pairs[j].kanaChar, 'KATAKANA'),
          ).toBe(false);
        }
      }
    }
  });
});
