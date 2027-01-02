import { SPECIAL_RULES } from '../../data/kanaCurriculum';
import { type KanaScript, getKanaChar } from '../../data/kanaData';
import {
  type KanaWord,
  SPECIAL_TILES_BY_SCRIPT,
  getEligibleWords,
  getWordTrackedChars,
  tokenizeKanaWord,
} from '../../data/kanaWords';
import { shuffleArray } from '../practice';
import { areSoundsAmbiguous, findKanaEntry, pickDistractors } from './distractors';
import type {
  ChoiceExercise,
  Exercise,
  IntroExercise,
  KanaProgressMap,
  LessonDef,
  MatchPairItem,
  MatchPairsExercise,
  TypeRomajiExercise,
  WordBuildExercise,
  WordReadExercise,
  WordTile,
  WriteExercise,
} from './types';

export interface GeneratorOptions {
  hasJapaneseVoice?: boolean;
  disableListening?: boolean;
  nowMs?: number;
}

const TARGET_MIN_GRADED = 12;
const TARGET_MAX_GRADED = 18;

function getRomaji(kanaChar: string, script: KanaScript): string {
  return findKanaEntry(kanaChar, script)?.romaji ?? kanaChar;
}

function makeChoiceExercise(
  id: string,
  type: 'CHAR_TO_ROMAJI' | 'ROMAJI_TO_CHAR' | 'SOUND_TO_CHAR',
  kanaChar: string,
  script: KanaScript,
  unlockedPool: string[],
  unitChars: string[],
  rng: () => number,
): ChoiceExercise {
  const romaji = getRomaji(kanaChar, script);
  const distractors = pickDistractors(kanaChar, script, unlockedPool, unitChars, rng, 3, true);
  const allChars = shuffleArray([kanaChar, ...distractors], rng);

  const options = allChars.map((ch) => {
    const r = getRomaji(ch, script);
    if (type === 'CHAR_TO_ROMAJI') {
      return { value: r, label: r, kanaChar: ch, romaji: r };
    }
    return { value: ch, label: ch, kanaChar: ch, romaji: r };
  });

  return {
    id,
    type,
    script,
    kanaChar,
    romaji,
    prompt: type === 'CHAR_TO_ROMAJI' ? kanaChar : type === 'ROMAJI_TO_CHAR' ? romaji : kanaChar,
    options,
    correctValue: type === 'CHAR_TO_ROMAJI' ? romaji : kanaChar,
    trackedChars: [kanaChar],
  };
}

function makeTypeRomajiExercise(
  id: string,
  kanaChar: string,
  script: KanaScript,
): TypeRomajiExercise {
  return {
    id,
    type: 'TYPE_ROMAJI',
    script,
    kanaChar,
    romaji: getRomaji(kanaChar, script),
    trackedChars: [kanaChar],
  };
}

function makeWriteExercise(
  id: string,
  type: 'TRACE' | 'WRITE',
  kanaChar: string,
  script: KanaScript,
): WriteExercise {
  return {
    id,
    type,
    script,
    kanaChar,
    romaji: getRomaji(kanaChar, script),
    trackedChars: [kanaChar],
  };
}

function makeWordBuildExercise(
  id: string,
  word: KanaWord,
  poolChars: string[],
  rng: () => number,
): WordBuildExercise {
  const targetTokens = tokenizeKanaWord(word.kana, word.script);
  const targetSet = new Set(targetTokens);
  const distractorTarget = targetTokens.length <= 2 ? 2 : 3;

  const uniquePool = Array.from(new Set(poolChars));
  const preferredDistractors = shuffleArray(
    uniquePool.filter((ch) => !targetSet.has(ch)),
    rng,
  );
  const distractors = preferredDistractors.slice(0, distractorTarget);

  const tiles: WordTile[] = shuffleArray(
    [...targetTokens, ...distractors].map((text, idx) => ({
      id: `${id}-tile-${idx}`,
      text,
    })),
    rng,
  );

  return {
    id,
    type: 'WORD_BUILD',
    script: word.script,
    word: word.kana,
    romaji: word.romaji,
    meaningVi: word.meaningVi,
    targetTokens,
    tiles,
    trackedChars: getWordTrackedChars(word),
  };
}

function makeWordReadExercise(
  id: string,
  word: KanaWord,
  eligibleWords: KanaWord[],
  askMode: 'MEANING' | 'ROMAJI',
  rng: () => number,
): WordReadExercise | null {
  if (eligibleWords.length < 4) {
    return null;
  }

  const targetValue = askMode === 'MEANING' ? word.meaningVi : word.romaji;
  const seenValues = new Set<string>([targetValue]);
  const distractors: string[] = [];

  for (const candidate of shuffleArray(eligibleWords, rng)) {
    if (candidate.kana === word.kana) {
      continue;
    }
    const candidateValue = askMode === 'MEANING' ? candidate.meaningVi : candidate.romaji;
    if (seenValues.has(candidateValue)) {
      continue;
    }
    seenValues.add(candidateValue);
    distractors.push(candidateValue);
    if (distractors.length === 3) {
      break;
    }
  }

  if (distractors.length < 3) {
    return null;
  }

  const options = shuffleArray(
    [targetValue, ...distractors].map((val) => ({ value: val, label: val })),
    rng,
  );

  return {
    id,
    type: 'WORD_READ',
    script: word.script,
    word: word.kana,
    romaji: word.romaji,
    meaningVi: word.meaningVi,
    askMode,
    options,
    correctValue: targetValue,
    trackedChars: getWordTrackedChars(word),
  };
}

function makeMatchPairsExercise(
  id: string,
  candidates: string[],
  script: KanaScript,
  pairMode: 'CHAR_ROMAJI' | 'HIRA_KATA',
  rng: () => number,
): MatchPairsExercise | null {
  const picked: string[] = [];
  for (const ch of shuffleArray(candidates, rng)) {
    if (picked.includes(ch)) {
      continue;
    }
    const entry = findKanaEntry(ch, script);
    if (!entry) {
      continue;
    }
    if (picked.some((existing) => areSoundsAmbiguous(existing, ch, script))) {
      continue;
    }
    picked.push(ch);
    if (picked.length === 5) {
      break;
    }
  }

  if (picked.length < 3) {
    return null;
  }

  const pairs: MatchPairItem[] = picked.map((ch) => {
    const entry = findKanaEntry(ch, script)!;
    const otherScript: KanaScript = script === 'HIRAGANA' ? 'KATAKANA' : 'HIRAGANA';
    return {
      id: `${id}-${ch}`,
      left: ch,
      right: pairMode === 'HIRA_KATA' ? getKanaChar(entry, otherScript) : entry.romaji,
      kanaChar: ch,
      romaji: entry.romaji,
      script,
    };
  });

  return {
    id,
    type: 'MATCH_PAIRS',
    script,
    pairMode,
    pairs,
    trackedChars: picked,
  };
}

function prioritizeReviewChars(
  priorChars: string[],
  script: KanaScript,
  progressMap: KanaProgressMap,
  nowMs: number,
  rng: () => number,
): string[] {
  const unique = Array.from(new Set(priorChars));
  const shuffled = shuffleArray(unique, rng);
  return shuffled.sort((a, b) => {
    const pa = progressMap.get(`${script}:${a}`);
    const pb = progressMap.get(`${script}:${b}`);

    const aDue = !pa || !pa.nextReviewAt || Date.parse(pa.nextReviewAt) <= nowMs ? 1 : 0;
    const bDue = !pb || !pb.nextReviewAt || Date.parse(pb.nextReviewAt) <= nowMs ? 1 : 0;
    if (aDue !== bDue) {
      return bDue - aDue;
    }

    const aErr = (pa?.wrongCount ?? 0) - (pa?.correctCount ?? 0);
    const bErr = (pb?.wrongCount ?? 0) - (pb?.correctCount ?? 0);
    if (aErr !== bErr) {
      return bErr - aErr;
    }

    return (pa?.strength ?? 0) - (pb?.strength ?? 0);
  });
}

function getPrimaryChar(exercise: Exercise): string {
  if (exercise.type === 'MATCH_PAIRS') {
    return `__pairs_${exercise.id}`;
  }
  if (exercise.type === 'WORD_BUILD' || exercise.type === 'WORD_READ') {
    return `__word_${exercise.word}`;
  }
  return exercise.kanaChar;
}

function arrangeExercises(graded: Exercise[], rng: () => number): Exercise[] {
  const remaining = shuffleArray(graded, rng);
  const result: Exercise[] = [];

  while (remaining.length > 0) {
    const last = result[result.length - 1];
    const secondLast = result[result.length - 2];
    const lastChar = last ? getPrimaryChar(last) : null;
    const forbidType = last && secondLast && last.type === secondLast.type ? last.type : null;

    // Ensure TRACE for a character always appears before WRITE for the same character.
    const pendingTraceChars = new Set<string>();
    for (const item of remaining) {
      if (item.type === 'TRACE') {
        pendingTraceChars.add(item.kanaChar);
      }
    }
    const isOrderEligible = (item: Exercise): boolean =>
      item.type !== 'WRITE' || !pendingTraceChars.has(item.kanaChar);

    let chosenIndex = remaining.findIndex(
      (item) =>
        isOrderEligible(item) && getPrimaryChar(item) !== lastChar && item.type !== forbidType,
    );
    if (chosenIndex < 0) {
      chosenIndex = remaining.findIndex(
        (item) => isOrderEligible(item) && getPrimaryChar(item) !== lastChar,
      );
    }
    if (chosenIndex < 0) {
      chosenIndex = remaining.findIndex(
        (item) => isOrderEligible(item) && item.type !== forbidType,
      );
    }
    if (chosenIndex < 0) {
      chosenIndex = remaining.findIndex(isOrderEligible);
    }
    if (chosenIndex < 0) {
      chosenIndex = 0;
    }

    result.push(remaining.splice(chosenIndex, 1)[0]);
  }

  return result;
}

export function generateLesson(
  lesson: LessonDef,
  progressMap: KanaProgressMap,
  rng: () => number = Math.random,
  options: GeneratorOptions = {},
): Exercise[] {
  if (lesson.stage === 'special') {
    const cards = SPECIAL_RULES.filter((item) => item.script === lesson.script);
    const intros: IntroExercise[] = cards.map((card, idx) => ({
      id: `${lesson.id}-special-${idx}`,
      type: 'INTRO',
      script: card.script,
      kanaChar: card.kanaChar,
      romaji: card.romaji,
      note: `${card.title}. ${card.note}`,
      trackedChars: [],
    }));

    const specialTiles = new Set(SPECIAL_TILES_BY_SCRIPT[lesson.script]);
    const eligible = getEligibleWords(lesson.script, lesson.unlockedPool);
    const specialWords = shuffleArray(
      eligible.filter((word) =>
        tokenizeKanaWord(word.kana, word.script).some((token) => specialTiles.has(token)),
      ),
      rng,
    );
    const otherWords = shuffleArray(
      eligible.filter(
        (word) =>
          !tokenizeKanaWord(word.kana, word.script).some((token) => specialTiles.has(token)),
      ),
      rng,
    );
    const prioritized = [...specialWords, ...otherWords];

    const specialGraded: Exercise[] = [];
    let counter = 0;
    const nextId = (tag: string) => `${lesson.id}-${tag}-${counter++}`;

    for (const word of prioritized.slice(0, 6)) {
      specialGraded.push(makeWordBuildExercise(nextId('wb'), word, lesson.unlockedPool, rng));
    }

    const readPool = shuffleArray(prioritized, rng).slice(0, 5);
    readPool.forEach((word, idx) => {
      const readEx = makeWordReadExercise(
        nextId('wr'),
        word,
        eligible,
        idx % 2 === 0 ? 'MEANING' : 'ROMAJI',
        rng,
      );
      if (readEx) {
        specialGraded.push(readEx);
      }
    });

    const capped = specialGraded.slice(0, Math.max(0, TARGET_MAX_GRADED - intros.length));
    return [...intros, ...arrangeExercises(capped, rng)];
  }

  const allowListening = (options.hasJapaneseVoice ?? true) && !(options.disableListening ?? false);
  const nowMs = options.nowMs ?? Date.now();
  const soundOrRomaji = (): 'SOUND_TO_CHAR' | 'ROMAJI_TO_CHAR' =>
    allowListening ? 'SOUND_TO_CHAR' : 'ROMAJI_TO_CHAR';

  let counter = 0;
  const nextId = (tag: string) => `${lesson.id}-${tag}-${counter++}`;

  const intros: IntroExercise[] = lesson.newChars.map((ch) => ({
    id: nextId('intro'),
    type: 'INTRO',
    script: lesson.script,
    kanaChar: ch,
    romaji: getRomaji(ch, lesson.script),
    note: findKanaEntry(ch, lesson.script)?.note,
    trackedChars: [],
  }));

  const graded: Exercise[] = [];

  if (lesson.newChars.length > 0) {
    // New chars appear at least 4 times, progressing easy -> recall.
    for (const ch of lesson.newChars) {
      graded.push(
        makeChoiceExercise(nextId('c2r'), 'CHAR_TO_ROMAJI', ch, lesson.script, lesson.unlockedPool, lesson.unitChars, rng),
        makeChoiceExercise(nextId('r2c'), 'ROMAJI_TO_CHAR', ch, lesson.script, lesson.unlockedPool, lesson.unitChars, rng),
        makeChoiceExercise(nextId('s2c'), soundOrRomaji(), ch, lesson.script, lesson.unlockedPool, lesson.unitChars, rng),
        makeTypeRomajiExercise(nextId('type'), ch, lesson.script),
      );
    }
  } else if (lesson.kind === 'listen_write' && lesson.allowWrite) {
    // Listening + guided trace + memory write for every char in the row.
    for (const ch of lesson.unitChars) {
      graded.push(
        makeChoiceExercise(nextId('lw-s'), soundOrRomaji(), ch, lesson.script, lesson.unlockedPool, lesson.unitChars, rng),
        makeWriteExercise(nextId('trace'), 'TRACE', ch, lesson.script),
        makeWriteExercise(nextId('write'), 'WRITE', ch, lesson.script),
      );
    }
  } else if (lesson.kind === 'word_build') {
    const eligible = getEligibleWords(lesson.script, lesson.unlockedPool);
    const unitSet = new Set(lesson.unitChars);
    const unitWords = shuffleArray(
      eligible.filter((word) =>
        tokenizeKanaWord(word.kana, word.script).some((token) => unitSet.has(token)),
      ),
      rng,
    );
    const olderWords = shuffleArray(
      eligible.filter(
        (word) => !tokenizeKanaWord(word.kana, word.script).some((token) => unitSet.has(token)),
      ),
      rng,
    );
    const prioritizedWords = [...unitWords, ...olderWords];

    for (const word of prioritizedWords.slice(0, 5)) {
      graded.push(makeWordBuildExercise(nextId('wb'), word, lesson.unlockedPool, rng));
    }

    if (eligible.length >= 4) {
      const readTargets = shuffleArray(prioritizedWords, rng).slice(0, 4);
      readTargets.forEach((word, idx) => {
        const readEx = makeWordReadExercise(
          nextId('wr'),
          word,
          eligible,
          idx % 2 === 0 ? 'MEANING' : 'ROMAJI',
          rng,
        );
        if (readEx) {
          graded.push(readEx);
        }
      });
    }
  } else {
    const basePool = lesson.isCheckpoint
      ? prioritizeReviewChars(lesson.unlockedPool, lesson.script, progressMap, nowMs, rng)
      : shuffleArray(lesson.unitChars, rng);
    const chosenTargets = basePool.slice(0, Math.min(basePool.length, lesson.isCheckpoint ? 4 : 5));

    chosenTargets.forEach((ch, idx) => {
      const types: ('CHAR_TO_ROMAJI' | 'ROMAJI_TO_CHAR' | 'SOUND_TO_CHAR' | 'TYPE_ROMAJI')[] = [
        'CHAR_TO_ROMAJI',
        soundOrRomaji(),
        'TYPE_ROMAJI',
        'ROMAJI_TO_CHAR',
      ];
      const firstType = types[idx % types.length];
      const secondType = types[(idx + 2) % types.length];
      graded.push(
        firstType === 'TYPE_ROMAJI'
          ? makeTypeRomajiExercise(nextId('type'), ch, lesson.script)
          : makeChoiceExercise(nextId('ch'), firstType, ch, lesson.script, lesson.unlockedPool, lesson.unitChars, rng),
        secondType === 'TYPE_ROMAJI'
          ? makeTypeRomajiExercise(nextId('type'), ch, lesson.script)
          : makeChoiceExercise(nextId('ch'), secondType, ch, lesson.script, lesson.unlockedPool, lesson.unitChars, rng),
      );
    });

    if (lesson.isCheckpoint) {
      const eligible = getEligibleWords(lesson.script, lesson.unlockedPool);
      const pickedWords = shuffleArray(eligible, rng);
      for (const word of pickedWords.slice(0, 2)) {
        graded.push(makeWordBuildExercise(nextId('cp-wb'), word, lesson.unlockedPool, rng));
      }
      if (eligible.length >= 4) {
        pickedWords.slice(0, 2).forEach((word, idx) => {
          const readEx = makeWordReadExercise(
            nextId('cp-wr'),
            word,
            eligible,
            idx % 2 === 0 ? 'MEANING' : 'ROMAJI',
            rng,
          );
          if (readEx) {
            graded.push(readEx);
          }
        });
      }
    }
  }

  // Mix 20-30% review questions from prior learned chars (due/wrong prioritized).
  const priorAvailable = lesson.priorChars.filter((ch) => !lesson.newChars.includes(ch));
  const reviewTargetCount = Math.min(
    priorAvailable.length,
    Math.max(0, Math.min(4, TARGET_MAX_GRADED - graded.length - 1)),
  );
  if (priorAvailable.length > 0 && reviewTargetCount > 0) {
    const desired = Math.max(2, Math.round(graded.length * 0.25));
    const count = Math.min(desired, reviewTargetCount);
    const prioritized = prioritizeReviewChars(priorAvailable, lesson.script, progressMap, nowMs, rng);
    for (let i = 0; i < count; i++) {
      const ch = prioritized[i];
      const useSound = i % 2 === 0;
      graded.push(
        useSound
          ? makeChoiceExercise(nextId('rev-s'), soundOrRomaji(), ch, lesson.script, lesson.unlockedPool, lesson.unitChars, rng)
          : makeChoiceExercise(nextId('rev-c'), 'CHAR_TO_ROMAJI', ch, lesson.script, lesson.unlockedPool, lesson.unitChars, rng),
      );
    }
  }

  // Ensure lesson has at least TARGET_MIN_GRADED exercises when pool allows.
  if (graded.length < TARGET_MIN_GRADED) {
    const fillPool = shuffleArray(lesson.unlockedPool, rng);
    let safety = 0;
    while (graded.length < TARGET_MIN_GRADED - 1 && fillPool.length > 0 && safety < 10) {
      const ch = fillPool[safety % fillPool.length];
      graded.push(
        safety % 2 === 0
          ? makeChoiceExercise(nextId('fill-c'), 'CHAR_TO_ROMAJI', ch, lesson.script, lesson.unlockedPool, lesson.unitChars, rng)
          : makeChoiceExercise(nextId('fill-r'), 'ROMAJI_TO_CHAR', ch, lesson.script, lesson.unlockedPool, lesson.unitChars, rng),
      );
      safety++;
    }
  }

  // Add a MATCH_PAIRS exercise (non-ambiguous sounds only) and keep it inside the cap.
  const pairCandidates =
    lesson.unlockedPool.length >= 5 ? lesson.unlockedPool : [...lesson.unlockedPool, ...lesson.unitChars];
  const pairMode =
    lesson.isCheckpoint && lesson.script === 'KATAKANA' ? 'HIRA_KATA' : 'CHAR_ROMAJI';
  const matchExercise = makeMatchPairsExercise(nextId('pairs'), pairCandidates, lesson.script, pairMode, rng);

  const maxBeforePairs = matchExercise ? TARGET_MAX_GRADED - 1 : TARGET_MAX_GRADED;
  const capped = graded.slice(0, maxBeforePairs);
  if (matchExercise) {
    capped.push(matchExercise);
  }
  return [...intros, ...arrangeExercises(capped, rng)];
}

export function generateReviewLesson(
  script: KanaScript,
  dueChars: string[],
  allLearnedChars: string[],
  rng: () => number = Math.random,
  options: GeneratorOptions = {},
): Exercise[] {
  const allowListening = (options.hasJapaneseVoice ?? true) && !(options.disableListening ?? false);
  const soundOrRomaji = (): 'SOUND_TO_CHAR' | 'ROMAJI_TO_CHAR' =>
    allowListening ? 'SOUND_TO_CHAR' : 'ROMAJI_TO_CHAR';

  const targets = dueChars.slice(0, 15);
  if (targets.length === 0) {
    return [];
  }

  const pool = allLearnedChars.length >= 4 ? allLearnedChars : targets;
  const exercises: Exercise[] = [];
  targets.forEach((ch, idx) => {
    const modeIndex = idx % 3;
    const id = `review-${script.toLowerCase()}-${idx}`;
    if (modeIndex === 0) {
      exercises.push(makeChoiceExercise(id, 'CHAR_TO_ROMAJI', ch, script, pool, pool, rng));
    } else if (modeIndex === 1) {
      exercises.push(makeChoiceExercise(id, soundOrRomaji(), ch, script, pool, pool, rng));
    } else {
      exercises.push(makeTypeRomajiExercise(id, ch, script));
    }
  });

  if (targets.length >= 3) {
    const pairs = makeMatchPairsExercise(`review-${script.toLowerCase()}-pairs`, targets, script, 'CHAR_ROMAJI', rng);
    if (pairs) {
      exercises.push(pairs);
    }
  }

  return arrangeExercises(exercises, rng);
}
