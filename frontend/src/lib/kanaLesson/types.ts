import type { KanaScript } from '../../data/kanaData';

export type ExerciseType =
  | 'INTRO'
  | 'CHAR_TO_ROMAJI'
  | 'ROMAJI_TO_CHAR'
  | 'SOUND_TO_CHAR'
  | 'MATCH_PAIRS'
  | 'TYPE_ROMAJI'
  | 'TRACE'
  | 'WRITE'
  | 'WORD_BUILD'
  | 'WORD_READ';

export type LessonStage = 'basic' | 'dakuon' | 'yoon' | 'special';
export type LessonKind =
  | 'intro'
  | 'mix'
  | 'listen_write'
  | 'word_build'
  | 'checkpoint'
  | 'special';

export interface LessonDef {
  id: string;
  script: KanaScript;
  stage: LessonStage;
  unitKey: string;
  unitTitle: string;
  title: string;
  kind: LessonKind;
  newChars: string[];
  unitChars: string[];
  priorChars: string[];
  unlockedPool: string[];
  isCheckpoint?: boolean;
  allowWrite?: boolean;
}

export interface UnitDef {
  key: string;
  title: string;
  script: KanaScript;
  stage: LessonStage;
  lessons: LessonDef[];
}

export interface ChoiceOption {
  value: string;
  label: string;
  kanaChar: string;
  romaji: string;
}

export interface MatchPairItem {
  id: string;
  left: string;
  right: string;
  kanaChar: string;
  romaji: string;
  script: KanaScript;
}

export interface IntroExercise {
  id: string;
  type: 'INTRO';
  script: KanaScript;
  kanaChar: string;
  romaji: string;
  note?: string;
  trackedChars: string[];
}

export interface ChoiceExercise {
  id: string;
  type: 'CHAR_TO_ROMAJI' | 'ROMAJI_TO_CHAR' | 'SOUND_TO_CHAR';
  script: KanaScript;
  kanaChar: string;
  romaji: string;
  prompt: string;
  options: ChoiceOption[];
  correctValue: string;
  trackedChars: string[];
}

export interface MatchPairsExercise {
  id: string;
  type: 'MATCH_PAIRS';
  script: KanaScript;
  pairMode: 'CHAR_ROMAJI' | 'HIRA_KATA';
  pairs: MatchPairItem[];
  trackedChars: string[];
}

export interface TypeRomajiExercise {
  id: string;
  type: 'TYPE_ROMAJI';
  script: KanaScript;
  kanaChar: string;
  romaji: string;
  trackedChars: string[];
}

export interface WriteExercise {
  id: string;
  type: 'TRACE' | 'WRITE';
  script: KanaScript;
  kanaChar: string;
  romaji: string;
  trackedChars: string[];
}

export interface WordTile {
  id: string;
  text: string;
}

export interface WordBuildExercise {
  id: string;
  type: 'WORD_BUILD';
  script: KanaScript;
  word: string;
  romaji: string;
  meaningVi: string;
  targetTokens: string[];
  tiles: WordTile[];
  trackedChars: string[];
}

export interface WordReadOption {
  value: string;
  label: string;
}

export interface WordReadExercise {
  id: string;
  type: 'WORD_READ';
  script: KanaScript;
  word: string;
  romaji: string;
  meaningVi: string;
  askMode: 'MEANING' | 'ROMAJI';
  options: WordReadOption[];
  correctValue: string;
  trackedChars: string[];
}

export type Exercise =
  | IntroExercise
  | ChoiceExercise
  | MatchPairsExercise
  | TypeRomajiExercise
  | WriteExercise
  | WordBuildExercise
  | WordReadExercise;

export interface ProgressLookupEntry {
  kanaChar: string;
  scriptType: KanaScript;
  masteryLevel: number;
  strength: number;
  nextReviewAt: string | null;
  correctCount: number;
  wrongCount: number;
}

export type KanaProgressMap = Map<string, ProgressLookupEntry>;

export interface SessionFeedback {
  correct: boolean;
  message: string;
  correctAnswer?: string;
  skippedAfterMaxAttempts?: boolean;
}

export interface SessionState {
  queue: Exercise[];
  originalCount: number;
  originalGradedCount: number;
  firstTryWrongIds: string[];
  completedCount: number;
  phase: 'answering' | 'feedback' | 'done';
  lastFeedback: SessionFeedback | null;
  attemptCounts: Record<string, number>;
  wrongChars: string[];
  touchedChars: string[];
}

export type SessionAction =
  | {
      type: 'SUBMIT_ANSWER';
      exerciseId: string;
      correct: boolean;
      message?: string;
      correctAnswer?: string;
      wrongTrackedChars?: string[];
    }
  | { type: 'ADVANCE_INTRO' }
  | { type: 'CONTINUE' }
  | { type: 'SKIP_EXERCISE' }
  | { type: 'RESET'; exercises: Exercise[] };
