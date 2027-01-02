import type { KanaScript } from '../../data/kanaData';
import type { KanaResultPayload } from '../api';
import type { Exercise, SessionAction, SessionState } from './types';

export const MAX_ATTEMPTS_PER_EXERCISE = 3;
export const EXCLUDED_PROGRESS_CHARS = new Set(['っ', 'ッ', 'ー']);

export function createInitialSessionState(exercises: Exercise[]): SessionState {
  const originalGradedCount = exercises.filter((ex) => ex.type !== 'INTRO').length;
  return {
    queue: [...exercises],
    originalCount: exercises.length,
    originalGradedCount,
    firstTryWrongIds: [],
    completedCount: 0,
    phase: exercises.length === 0 ? 'done' : 'answering',
    lastFeedback: null,
    attemptCounts: {},
    wrongChars: [],
    touchedChars: [],
  };
}

function mergeUnique(current: string[], additions: string[]): string[] {
  if (additions.length === 0) {
    return current;
  }
  const next = new Set(current);
  for (const item of additions) {
    if (item && !EXCLUDED_PROGRESS_CHARS.has(item)) {
      next.add(item);
    }
  }
  return Array.from(next);
}

export function lessonSessionReducer(state: SessionState, action: SessionAction): SessionState {
  if (action.type === 'RESET') {
    return createInitialSessionState(action.exercises);
  }

  if (state.queue.length === 0 || state.phase === 'done') {
    return state;
  }

  const [current, ...rest] = state.queue;

  if (action.type === 'ADVANCE_INTRO') {
    if (current.type !== 'INTRO') {
      return state;
    }
    const completedCount = Math.min(state.originalCount, state.completedCount + 1);
    return {
      ...state,
      queue: rest,
      completedCount,
      lastFeedback: null,
      phase: rest.length === 0 ? 'done' : 'answering',
    };
  }

  if (action.type === 'SKIP_EXERCISE') {
    const completedCount = Math.min(state.originalCount, state.completedCount + 1);
    return {
      ...state,
      queue: rest,
      completedCount,
      lastFeedback: null,
      phase: rest.length === 0 ? 'done' : 'answering',
    };
  }

  if (action.type === 'SUBMIT_ANSWER') {
    if (state.phase !== 'answering' || current.id !== action.exerciseId) {
      return state;
    }

    const attempts = (state.attemptCounts[current.id] ?? 0) + 1;
    const touchedChars = mergeUnique(state.touchedChars, current.trackedChars);

    if (action.correct) {
      return {
        ...state,
        attemptCounts: { ...state.attemptCounts, [current.id]: attempts },
        touchedChars,
        completedCount: Math.min(state.originalCount, state.completedCount + 1),
        phase: 'feedback',
        lastFeedback: {
          correct: true,
          message: action.message ?? 'Chính xác!',
        },
      };
    }

    const wrongTracked = action.wrongTrackedChars ?? current.trackedChars;
    const wrongChars = mergeUnique(state.wrongChars, wrongTracked);
    const firstTryWrongIds = state.firstTryWrongIds.includes(current.id)
      ? state.firstTryWrongIds
      : [...state.firstTryWrongIds, current.id];
    const skippedAfterMaxAttempts = attempts >= MAX_ATTEMPTS_PER_EXERCISE;

    return {
      ...state,
      attemptCounts: { ...state.attemptCounts, [current.id]: attempts },
      touchedChars,
      wrongChars,
      firstTryWrongIds,
      completedCount: skippedAfterMaxAttempts
        ? Math.min(state.originalCount, state.completedCount + 1)
        : state.completedCount,
      phase: 'feedback',
      lastFeedback: {
        correct: false,
        message: skippedAfterMaxAttempts
          ? 'Đã thử 3 lần — xem đáp án rồi mình tiếp tục nhé.'
          : (action.message ?? 'Chưa đúng, câu này sẽ quay lại cuối bài.'),
        correctAnswer: action.correctAnswer,
        skippedAfterMaxAttempts,
      },
    };
  }

  if (action.type === 'CONTINUE') {
    if (state.phase !== 'feedback' || !state.lastFeedback) {
      return state;
    }
    const shouldAdvance =
      state.lastFeedback.correct || Boolean(state.lastFeedback.skippedAfterMaxAttempts);
    const nextQueue = shouldAdvance ? rest : [...rest, current];
    return {
      ...state,
      queue: nextQueue,
      lastFeedback: null,
      phase: nextQueue.length === 0 ? 'done' : 'answering',
    };
  }

  return state;
}

export function getSessionProgressPercent(state: SessionState): number {
  if (state.originalCount <= 0) {
    return 100;
  }
  return Math.min(100, Math.round((state.completedCount / state.originalCount) * 100));
}

export function calculateSessionAccuracy(state: SessionState): number {
  if (state.originalGradedCount <= 0) {
    return 100;
  }
  const correctFirstTry = Math.max(0, state.originalGradedCount - state.firstTryWrongIds.length);
  return Math.round((correctFirstTry / state.originalGradedCount) * 100);
}

export function buildSessionResults(
  state: SessionState,
  script: KanaScript,
): KanaResultPayload[] {
  const wrongSet = new Set(state.wrongChars);
  return state.touchedChars
    .filter((ch) => ch && !EXCLUDED_PROGRESS_CHARS.has(ch))
    .map((kanaChar) => ({
      kanaChar,
      scriptType: script,
      correct: !wrongSet.has(kanaChar),
    }));
}
