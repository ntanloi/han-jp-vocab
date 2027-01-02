import { AlertCircle, CheckCircle2, Loader2, Trophy, Volume2, VolumeX, X } from 'lucide-react';
import { useEffect, useReducer, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { KanaScript } from '../../../data/kanaData';
import { computeWrongWordChars } from '../../../data/kanaWords';
import type { KanaResultPayload } from '../../../lib/api';
import { checkRomajiAnswer } from '../../../lib/kanaLesson/answer';
import {
  buildSessionResults,
  calculateSessionAccuracy,
  createInitialSessionState,
  getSessionProgressPercent,
  lessonSessionReducer,
} from '../../../lib/kanaLesson/session';
import type {
  ChoiceExercise,
  Exercise,
  WordBuildExercise,
  WordReadExercise,
} from '../../../lib/kanaLesson/types';
import {
  isSfxMuted,
  playCompleteSfx,
  playCorrectSfx,
  playWrongSfx,
  toggleSfxMuted,
} from '../../../lib/sfx';
import { ConfettiBurst } from '../../ConfettiBurst';
import { FeedbackBar } from './FeedbackBar';
import { ChoiceExerciseView } from './exercises/ChoiceExerciseView';
import { IntroExerciseView } from './exercises/IntroExerciseView';
import { MatchPairsExerciseView } from './exercises/MatchPairsExerciseView';
import { TypeRomajiExerciseView } from './exercises/TypeRomajiExerciseView';
import { WordBuildExerciseView } from './exercises/WordBuildExerciseView';
import { WordReadExerciseView } from './exercises/WordReadExerciseView';
import { WriteExerciseView } from './exercises/WriteExerciseView';

export interface LessonCompletePayload {
  sessionId: string;
  accuracyPercent: number;
  results: KanaResultPayload[];
}

interface LessonPlayerProps {
  title: string;
  script: KanaScript;
  exercises: Exercise[];
  hasJapaneseVoice?: boolean;
  voiceNotice?: string | null;
  onDismissVoiceNotice?: () => void;
  saveState: 'idle' | 'saving' | 'saved' | 'error';
  savedXp: number | null;
  saveError: string | null;
  onComplete: (payload: LessonCompletePayload) => void;
  onRetrySave: () => void;
  onExit: () => void;
  onDisableListening: () => void;
}

function createUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function LessonPlayer({
  title,
  script,
  exercises,
  hasJapaneseVoice = true,
  voiceNotice = null,
  onDismissVoiceNotice,
  saveState,
  savedXp,
  saveError,
  onComplete,
  onRetrySave,
  onExit,
  onDisableListening,
}: LessonPlayerProps) {
  const [state, dispatch] = useReducer(lessonSessionReducer, exercises, createInitialSessionState);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [romajiInput, setRomajiInput] = useState('');
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [listeningMuted, setListeningMuted] = useState(false);
  const [sfxMuted, setSfxMuted] = useState<boolean>(() => isSfxMuted());
  const [turnKey, setTurnKey] = useState(0);

  const sessionIdRef = useRef<string>(createUuid());
  const submittedRef = useRef(false);
  const lastFeedbackRef = useRef(state.lastFeedback);

  const effectiveNoListening = listeningMuted || !hasJapaneseVoice;
  const rawCurrent = state.queue[0] ?? null;
  const current: Exercise | null =
    effectiveNoListening && rawCurrent && rawCurrent.type === 'SOUND_TO_CHAR'
      ? { ...rawCurrent, type: 'ROMAJI_TO_CHAR', prompt: rawCurrent.romaji }
      : rawCurrent;
  const progressPercent = getSessionProgressPercent(state);
  const accuracy = calculateSessionAccuracy(state);

  useEffect(() => {
    setSelectedChoice(null);
    setRomajiInput('');
  }, [current?.id, state.queue.length, turnKey]);

  useEffect(() => {
    if (
      state.phase === 'feedback' &&
      state.lastFeedback &&
      state.lastFeedback !== lastFeedbackRef.current
    ) {
      if (state.lastFeedback.correct) {
        playCorrectSfx();
      } else {
        playWrongSfx();
      }
    }
    lastFeedbackRef.current = state.lastFeedback;
  }, [state.phase, state.lastFeedback]);

  useEffect(() => {
    if (state.phase === 'done' && !submittedRef.current) {
      submittedRef.current = true;
      playCompleteSfx();
      onComplete({
        sessionId: sessionIdRef.current,
        accuracyPercent: accuracy,
        results: buildSessionResults(state, script),
      });
    }
  }, [state, script, accuracy, onComplete]);

  function handleCheckChoice(exercise: ChoiceExercise) {
    if (!selectedChoice || state.phase !== 'answering') {
      return;
    }
    const isCorrect = selectedChoice === exercise.correctValue;
    dispatch({
      type: 'SUBMIT_ANSWER',
      exerciseId: exercise.id,
      correct: isCorrect,
      correctAnswer:
        exercise.type === 'CHAR_TO_ROMAJI'
          ? `${exercise.kanaChar} = ${exercise.romaji}`
          : `${exercise.romaji} = ${exercise.kanaChar}`,
    });
  }

  function handleCheckWordBuild(exercise: WordBuildExercise, placedTokens: string[]) {
    if (state.phase !== 'answering') {
      return;
    }
    const isCorrect =
      placedTokens.length === exercise.targetTokens.length &&
      placedTokens.every((token, idx) => token === exercise.targetTokens[idx]);
    const wrongTrackedChars = isCorrect
      ? []
      : computeWrongWordChars(exercise.targetTokens, placedTokens);

    dispatch({
      type: 'SUBMIT_ANSWER',
      exerciseId: exercise.id,
      correct: isCorrect,
      wrongTrackedChars,
      correctAnswer: `${exercise.word} (${exercise.romaji}) — ${exercise.meaningVi}`,
      message: isCorrect
        ? `Chính xác! ${exercise.word} (${exercise.romaji})`
        : 'Chưa đúng thứ tự hoặc thiếu âm, câu này sẽ quay lại cuối bài.',
    });
  }

  function handleCheckWordRead(exercise: WordReadExercise) {
    if (!selectedChoice || state.phase !== 'answering') {
      return;
    }
    const isCorrect = selectedChoice === exercise.correctValue;
    dispatch({
      type: 'SUBMIT_ANSWER',
      exerciseId: exercise.id,
      correct: isCorrect,
      correctAnswer: `${exercise.word} (${exercise.romaji}) — ${exercise.meaningVi}`,
    });
  }

  function handleCheckRomaji() {
    if (!current || current.type !== 'TYPE_ROMAJI' || state.phase !== 'answering') {
      return;
    }
    const isCorrect = checkRomajiAnswer(romajiInput, current.romaji);
    dispatch({
      type: 'SUBMIT_ANSWER',
      exerciseId: current.id,
      correct: isCorrect,
      correctAnswer: `${current.kanaChar} = ${current.romaji}`,
    });
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (showExitConfirm) {
        if (event.key === 'Escape') {
          event.preventDefault();
          setShowExitConfirm(false);
        }
        return;
      }

      if (state.phase === 'done') {
        return;
      }

      if (state.phase === 'feedback' && event.key === 'Enter') {
        event.preventDefault();
        setTurnKey((prev) => prev + 1);
        dispatch({ type: 'CONTINUE' });
        return;
      }

      if (state.phase !== 'answering' || !current) {
        return;
      }

      if (current.type === 'INTRO' && event.key === 'Enter') {
        event.preventDefault();
        setTurnKey((prev) => prev + 1);
        dispatch({ type: 'ADVANCE_INTRO' });
        return;
      }

      if (
        current.type === 'CHAR_TO_ROMAJI' ||
        current.type === 'ROMAJI_TO_CHAR' ||
        current.type === 'SOUND_TO_CHAR' ||
        current.type === 'WORD_READ'
      ) {
        const digit = Number(event.key);
        if (digit >= 1 && digit <= current.options.length) {
          event.preventDefault();
          setSelectedChoice(current.options[digit - 1].value);
          return;
        }
        if (event.key === 'Enter' && selectedChoice !== null) {
          event.preventDefault();
          if (current.type === 'WORD_READ') {
            handleCheckWordRead(current);
          } else {
            handleCheckChoice(current);
          }
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  if (state.phase === 'done') {
    const wrongUnique = state.wrongChars;
    return (
      <main className="min-h-dvh bg-hanji px-4 py-10">
        {accuracy === 100 && state.originalGradedCount > 0 && <ConfettiBurst />}
        <div className="mx-auto flex w-full max-w-md flex-col gap-5">
          <section className="space-y-4 rounded-3xl border border-paper-line bg-white/90 p-6 text-center shadow-xs">
            <div
              className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl ${
                accuracy >= 80 ? 'bg-jade-soft text-jade' : 'bg-vermilion-soft text-vermilion'
              }`}
            >
              <Trophy className="h-8 w-8" />
            </div>

            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Hoàn thành bài học
              </p>
              <h1 className="text-xl font-bold text-ink">{title}</h1>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="rounded-2xl bg-washi/80 p-3.5">
                <p className="text-[11px] font-medium text-ink-muted">Độ chính xác</p>
                <p className="mt-0.5 text-2xl font-bold text-ink">{accuracy}%</p>
              </div>
              <div className="rounded-2xl bg-jade-soft/75 p-3.5">
                <p className="text-[11px] font-medium text-jade">XP nhận được</p>
                <p className="mt-0.5 text-2xl font-bold text-jade">
                  {savedXp !== null ? `+${savedXp}` : '...'}
                </p>
              </div>
            </div>

            <div className="text-xs">
              {saveState === 'saving' && (
                <span className="inline-flex items-center gap-1.5 text-ink-muted">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Đang lưu tiến độ phiên học...
                </span>
              )}
              {saveState === 'saved' && (
                <span className="inline-flex items-center gap-1.5 text-jade">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Đã lưu tiến độ &amp; XP
                </span>
              )}
              {saveState === 'error' && (
                <div className="flex flex-col items-center gap-2 rounded-xl bg-vermilion-soft px-3.5 py-2.5 text-vermilion">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {saveError ?? 'Chưa lưu được kết quả lên máy chủ.'}
                  </span>
                  <button
                    type="button"
                    onClick={onRetrySave}
                    className="rounded-xl bg-vermilion px-4 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                  >
                    Thử lại
                  </button>
                </div>
              )}
            </div>
          </section>

          {wrongUnique.length > 0 && (
            <section className="space-y-2.5 rounded-2xl border border-paper-line bg-white/85 p-4">
              <h2 className="text-sm font-bold text-ink">
                Chữ cần ôn thêm ({wrongUnique.length})
              </h2>
              <div className="flex flex-wrap gap-2">
                {wrongUnique.map((ch) => (
                  <span
                    key={ch}
                    className="inline-flex items-center justify-center rounded-xl bg-vermilion-soft px-3.5 py-1.5 font-jp text-2xl font-bold text-vermilion"
                  >
                    {ch}
                  </span>
                ))}
              </div>
            </section>
          )}

          <Link
            to="/kana"
            className="inline-flex w-full items-center justify-center rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-hanji hover:opacity-90"
          >
            Quay về lộ trình
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-dvh bg-hanji px-4 pt-5 pb-36">
      <div className="mx-auto flex w-full max-w-lg flex-col gap-5">
        <header className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowExitConfirm(true)}
            aria-label="Thoát bài học"
            className="rounded-xl p-2 text-ink-muted hover:bg-washi hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>

          <div
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Tiến độ bài học"
            className="h-3 flex-1 overflow-hidden rounded-full bg-paper-line/80"
          >
            <div
              className="h-full rounded-full bg-jade transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <span className="w-10 text-right text-xs font-bold text-ink-muted">
            {progressPercent}%
          </span>

          <button
            type="button"
            onClick={() => setSfxMuted(toggleSfxMuted())}
            aria-label={sfxMuted ? 'Bật âm hiệu ứng đúng/sai' : 'Tắt âm hiệu ứng đúng/sai'}
            aria-pressed={sfxMuted}
            title={sfxMuted ? 'Bật hiệu ứng âm thanh' : 'Tắt hiệu ứng âm thanh'}
            className="rounded-xl p-2 text-ink-muted hover:bg-washi hover:text-ink"
          >
            {sfxMuted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>
        </header>

        {voiceNotice && (
          <div
            role="note"
            className="flex items-start justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900"
          >
            <p>{voiceNotice}</p>
            {onDismissVoiceNotice && (
              <button
                type="button"
                onClick={onDismissVoiceNotice}
                aria-label="Đã hiểu thông báo giọng đọc"
                className="shrink-0 rounded-lg px-2 py-0.5 text-[11px] font-semibold text-amber-900 underline hover:bg-amber-100"
              >
                Đã hiểu
              </button>
            )}
          </div>
        )}

        {current && current.type === 'INTRO' && (
          <IntroExerciseView
            exercise={current}
            onContinue={() => {
              setTurnKey((prev) => prev + 1);
              dispatch({ type: 'ADVANCE_INTRO' });
            }}
          />
        )}

        {current &&
          (current.type === 'CHAR_TO_ROMAJI' ||
            current.type === 'ROMAJI_TO_CHAR' ||
            current.type === 'SOUND_TO_CHAR') && (
            <ChoiceExerciseView
              exercise={current}
              disabled={state.phase === 'feedback'}
              selectedValue={selectedChoice}
              onSelect={setSelectedChoice}
              onCheck={() => handleCheckChoice(current)}
              onDisableListening={() => {
                setListeningMuted(true);
                setSelectedChoice(null);
                onDisableListening();
              }}
            />
          )}

        {current && current.type === 'MATCH_PAIRS' && (
          <MatchPairsExerciseView
            key={`${current.id}-${turnKey}`}
            exercise={current}
            disabled={state.phase === 'feedback'}
            onComplete={(wrongChars) =>
              dispatch({
                type: 'SUBMIT_ANSWER',
                exerciseId: current.id,
                correct: wrongChars.length === 0,
                wrongTrackedChars: wrongChars,
                message:
                  wrongChars.length === 0
                    ? 'Ghép đúng tất cả các cặp!'
                    : 'Có cặp ghép nhầm, bài này sẽ quay lại cuối lượt.',
              })
            }
          />
        )}

        {current && current.type === 'TYPE_ROMAJI' && (
          <TypeRomajiExerciseView
            exercise={current}
            value={romajiInput}
            disabled={state.phase === 'feedback'}
            onChange={setRomajiInput}
            onCheck={handleCheckRomaji}
          />
        )}

        {current && (current.type === 'TRACE' || current.type === 'WRITE') && (
          <WriteExerciseView
            key={`${current.id}-${turnKey}`}
            exercise={current}
            disabled={state.phase === 'feedback'}
            onComplete={(correct) =>
              dispatch({
                type: 'SUBMIT_ANSWER',
                exerciseId: current.id,
                correct,
                correctAnswer: `${current.kanaChar} (${current.romaji})`,
                message: correct
                  ? 'Viết đúng thứ tự nét!'
                  : 'Có nét cần tự điền — chữ này sẽ quay lại để luyện thêm.',
              })
            }
            onSvgError={() => {
              setTurnKey((prev) => prev + 1);
              dispatch({ type: 'SKIP_EXERCISE' });
            }}
          />
        )}

        {current && current.type === 'WORD_BUILD' && (
          <WordBuildExerciseView
            key={`${current.id}-${turnKey}`}
            exercise={current}
            disabled={state.phase === 'feedback'}
            forceShowRomaji={listeningMuted || !hasJapaneseVoice}
            onCheck={(placedTokens) => handleCheckWordBuild(current, placedTokens)}
            onDisableListening={() => {
              setListeningMuted(true);
              onDisableListening();
            }}
          />
        )}

        {current && current.type === 'WORD_READ' && (
          <WordReadExerciseView
            exercise={current}
            disabled={state.phase === 'feedback'}
            selectedValue={selectedChoice}
            onSelect={setSelectedChoice}
            onCheck={() => handleCheckWordRead(current)}
          />
        )}
      </div>

      {state.phase === 'feedback' && state.lastFeedback && (
        <FeedbackBar
          feedback={state.lastFeedback}
          onContinue={() => {
            setTurnKey((prev) => prev + 1);
            dispatch({ type: 'CONTINUE' });
          }}
        />
      )}

      {showExitConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="exit-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
        >
          <div className="w-full max-w-xs space-y-4 rounded-3xl border border-paper-line bg-hanji p-5 text-center shadow-lg">
            <h2 id="exit-confirm-title" className="text-base font-bold text-ink">
              Thoát bài học?
            </h2>
            <p className="text-xs leading-relaxed text-ink-muted">
              Nếu thoát giữa chừng, tiến độ và XP của phiên này sẽ không được lưu.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                autoFocus
                onClick={() => setShowExitConfirm(false)}
                className="rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-hanji hover:opacity-90"
              >
                Học tiếp
              </button>
              <button
                type="button"
                onClick={onExit}
                className="rounded-xl border border-vermilion/40 bg-vermilion-soft px-4 py-2.5 text-sm font-semibold text-vermilion hover:opacity-90"
              >
                Thoát
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
