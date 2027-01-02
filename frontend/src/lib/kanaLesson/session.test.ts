import { describe, expect, it } from 'vitest';
import {
  buildSessionResults,
  createInitialSessionState,
  getSessionProgressPercent,
  lessonSessionReducer,
} from './session';
import type { Exercise } from './types';

const introEx: Exercise = {
  id: 'intro-a',
  type: 'INTRO',
  script: 'HIRAGANA',
  kanaChar: 'あ',
  romaji: 'a',
  trackedChars: [],
};

const q1: Exercise = {
  id: 'q1',
  type: 'TYPE_ROMAJI',
  script: 'HIRAGANA',
  kanaChar: 'あ',
  romaji: 'a',
  trackedChars: ['あ'],
};

const q2: Exercise = {
  id: 'q2',
  type: 'TYPE_ROMAJI',
  script: 'HIRAGANA',
  kanaChar: 'っ',
  romaji: 'sokuon',
  trackedChars: ['っ'],
};

describe('lessonSessionReducer', () => {
  it('đưa câu sai xuống cuối, sai rồi đúng vẫn tính sai, không giảm tiến độ', () => {
    let state = createInitialSessionState([introEx, q1, q2]);
    expect(getSessionProgressPercent(state)).toBe(0);

    // INTRO does not produce tracked result
    state = lessonSessionReducer(state, { type: 'ADVANCE_INTRO' });
    expect(state.touchedChars).toEqual([]);
    const afterIntroProgress = getSessionProgressPercent(state);

    // Wrong on q1
    state = lessonSessionReducer(state, {
      type: 'SUBMIT_ANSWER',
      exerciseId: 'q1',
      correct: false,
      correctAnswer: 'a',
    });
    expect(getSessionProgressPercent(state)).toBe(afterIntroProgress);
    state = lessonSessionReducer(state, { type: 'CONTINUE' });
    expect(state.queue[state.queue.length - 1].id).toBe('q1');

    // Correct on q2 (special char っ should be excluded from results)
    state = lessonSessionReducer(state, {
      type: 'SUBMIT_ANSWER',
      exerciseId: 'q2',
      correct: true,
    });
    state = lessonSessionReducer(state, { type: 'CONTINUE' });

    // Correct on retry of q1
    state = lessonSessionReducer(state, {
      type: 'SUBMIT_ANSWER',
      exerciseId: 'q1',
      correct: true,
    });
    state = lessonSessionReducer(state, { type: 'CONTINUE' });

    expect(state.phase).toBe('done');
    expect(getSessionProgressPercent(state)).toBe(100);
    expect(buildSessionResults(state, 'HIRAGANA')).toEqual([
      { kanaChar: 'あ', scriptType: 'HIRAGANA', correct: false },
    ]);
  });

  it('bỏ qua sau 3 lần sai liên tiếp cho cùng một câu', () => {
    let state = createInitialSessionState([q1]);
    for (let i = 0; i < 3; i++) {
      state = lessonSessionReducer(state, {
        type: 'SUBMIT_ANSWER',
        exerciseId: 'q1',
        correct: false,
        correctAnswer: 'a',
      });
      if (i < 2) {
        state = lessonSessionReducer(state, { type: 'CONTINUE' });
      }
    }
    expect(state.lastFeedback?.skippedAfterMaxAttempts).toBe(true);
    state = lessonSessionReducer(state, { type: 'CONTINUE' });
    expect(state.phase).toBe('done');
  });
});
