import type { Language, WordItem } from './api';
import { normalizeKey } from './text';

export type QuizType =
  | 'FLASHCARD'
  | 'MULTIPLE_CHOICE'
  | 'FILL_BLANK'
  | 'MATCHING'
  | 'LISTENING';
export type QuizDirection = 'TERM_TO_MEANING' | 'MEANING_TO_TERM';

export interface MultipleChoiceOption {
  id: string;
  label: string;
  sublabel: string | null;
  isCorrect: boolean;
}

export interface MultipleChoiceQuestion {
  word: WordItem;
  prompt: string;
  promptSublabel: string | null;
  options: MultipleChoiceOption[];
}

export const MIN_WORDS_FOR_QUIZ = 4;

export function shuffleArray<T>(items: T[], rng: () => number = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function countDistinctMeanings(words: WordItem[]): number {
  const keys = new Set<string>();
  for (const word of words) {
    const key = normalizeKey(word.meaning);
    if (key) {
      keys.add(key);
    }
  }
  return keys.size;
}

export function countDistinctTerms(words: WordItem[]): number {
  const keys = new Set<string>();
  for (const word of words) {
    const key = normalizeKey(word.term);
    if (key) {
      keys.add(key);
    }
  }
  return keys.size;
}

export function getModeAvailability(mode: QuizType, collectionWords: WordItem[]): {
  unlocked: boolean;
  reason: string | null;
} {
  if (collectionWords.length === 0) {
    return { unlocked: false, reason: 'Bộ từ chưa có từ nào.' };
  }
  if (mode === 'FLASHCARD') {
    return { unlocked: true, reason: null };
  }
  if (collectionWords.length < MIN_WORDS_FOR_QUIZ) {
    const missing = MIN_WORDS_FOR_QUIZ - collectionWords.length;
    return { unlocked: false, reason: `Còn thiếu ${missing} từ để mở khoá.` };
  }
  if (mode === 'MULTIPLE_CHOICE' || mode === 'LISTENING') {
    const distinctMeanings = countDistinctMeanings(collectionWords);
    if (distinctMeanings < MIN_WORDS_FOR_QUIZ) {
      return {
        unlocked: false,
        reason: `Cần ít nhất 4 nghĩa khác nhau (hiện có ${distinctMeanings}).`,
      };
    }
  }
  return { unlocked: true, reason: null };
}

export function buildMultipleChoiceQuestions(
  targetWords: WordItem[],
  poolWords: WordItem[],
  direction: QuizDirection,
  rng: () => number = Math.random,
): MultipleChoiceQuestion[] {
  const orderedTargets = shuffleArray(targetWords, rng);

  return orderedTargets.map((word) => {
    const usedKeys = new Set<string>();
    const correctKey =
      direction === 'TERM_TO_MEANING' ? normalizeKey(word.meaning) : normalizeKey(word.term);
    usedKeys.add(correctKey);

    const distractors: WordItem[] = [];
    for (const candidate of shuffleArray(poolWords, rng)) {
      if (candidate.id === word.id) {
        continue;
      }
      const key =
        direction === 'TERM_TO_MEANING'
          ? normalizeKey(candidate.meaning)
          : normalizeKey(candidate.term);
      if (!key || usedKeys.has(key)) {
        continue;
      }
      usedKeys.add(key);
      distractors.push(candidate);
      if (distractors.length === 3) {
        break;
      }
    }

    const toOption = (item: WordItem, isCorrect: boolean): MultipleChoiceOption =>
      direction === 'TERM_TO_MEANING'
        ? {
            id: `${word.id}-${item.id}`,
            label: item.meaning,
            sublabel: null,
            isCorrect,
          }
        : {
            id: `${word.id}-${item.id}`,
            label: item.term,
            sublabel: item.reading,
            isCorrect,
          };

    const options = shuffleArray(
      [toOption(word, true), ...distractors.map((item) => toOption(item, false))],
      rng,
    );

    return {
      word,
      prompt: direction === 'TERM_TO_MEANING' ? word.term : word.meaning,
      promptSublabel: direction === 'TERM_TO_MEANING' ? word.reading : null,
      options,
    };
  });
}

export function checkFillBlankAnswer(
  input: string,
  word: WordItem,
  language: Language,
): boolean {
  const normalizedInput = normalizeKey(input);
  if (!normalizedInput) {
    return false;
  }
  if (normalizedInput === normalizeKey(word.term)) {
    return true;
  }
  if (language === 'JA' && word.reading) {
    return normalizedInput === normalizeKey(word.reading);
  }
  return false;
}

export function splitMatchingRounds(
  words: WordItem[],
  rng: () => number = Math.random,
): WordItem[][] {
  if (words.length === 0) {
    return [];
  }
  const shuffled = shuffleArray(words, rng);
  if (shuffled.length <= 6) {
    return [shuffled];
  }

  const roundCount = Math.ceil(shuffled.length / 6);
  const baseSize = Math.floor(shuffled.length / roundCount);
  const remainder = shuffled.length % roundCount;

  const rounds: WordItem[][] = [];
  let cursor = 0;
  for (let i = 0; i < roundCount; i++) {
    const size = baseSize + (i < remainder ? 1 : 0);
    rounds.push(shuffled.slice(cursor, cursor + size));
    cursor += size;
  }
  return rounds;
}
