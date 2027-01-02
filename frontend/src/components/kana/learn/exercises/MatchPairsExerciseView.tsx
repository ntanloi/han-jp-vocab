import { Check } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { MatchPairsExercise } from '../../../../lib/kanaLesson/types';
import { shuffleArray } from '../../../../lib/practice';

interface MatchPairsExerciseViewProps {
  exercise: MatchPairsExercise;
  disabled: boolean;
  onComplete: (wrongTrackedChars: string[]) => void;
}

export function MatchPairsExerciseView({
  exercise,
  disabled,
  onComplete,
}: MatchPairsExerciseViewProps) {
  const leftItems = useMemo(() => shuffleArray(exercise.pairs), [exercise.id, exercise.pairs]);
  const rightItems = useMemo(() => shuffleArray(exercise.pairs), [exercise.id, exercise.pairs]);

  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [selectedRight, setSelectedRight] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [mismatchPair, setMismatchPair] = useState<{ leftId: string; rightId: string } | null>(null);
  const [wrongChars, setWrongChars] = useState<string[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setSelectedLeft(null);
    setSelectedRight(null);
    setMatchedIds([]);
    setMismatchPair(null);
    setWrongChars([]);
  }, [exercise.id]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  function evaluate(leftId: string, rightId: string) {
    if (leftId === rightId) {
      const nextMatched = [...matchedIds, leftId];
      setMatchedIds(nextMatched);
      setSelectedLeft(null);
      setSelectedRight(null);

      if (nextMatched.length >= exercise.pairs.length) {
        const finalWrong = wrongChars;
        if (timerRef.current !== null) {
          window.clearTimeout(timerRef.current);
        }
        timerRef.current = window.setTimeout(() => {
          onComplete(finalWrong);
        }, 250);
      }
      return;
    }

    const leftPair = exercise.pairs.find((p) => p.id === leftId);
    const rightPair = exercise.pairs.find((p) => p.id === rightId);
    setWrongChars((prev) => {
      const next = new Set(prev);
      if (leftPair) next.add(leftPair.kanaChar);
      if (rightPair) next.add(rightPair.kanaChar);
      return Array.from(next);
    });
    setMismatchPair({ leftId, rightId });
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setMismatchPair(null);
      setSelectedLeft(null);
      setSelectedRight(null);
    }, 420);
  }

  return (
    <div className="space-y-5">
      <div className="space-y-1 text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
          {exercise.pairMode === 'HIRA_KATA'
            ? `Ghép cặp Katakana ↔ Hiragana (${matchedIds.length}/${exercise.pairs.length})`
            : `Ghép các cặp tương ứng (${matchedIds.length}/${exercise.pairs.length})`}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2.5">
          {leftItems.map((item) => {
            const matched = matchedIds.includes(item.id);
            const selected = selectedLeft === item.id;
            const mismatched = mismatchPair?.leftId === item.id;
            const style = matched
              ? 'border-jade/30 bg-jade-soft text-jade opacity-70'
              : mismatched
                ? 'border-vermilion bg-vermilion-soft text-vermilion'
                : selected
                  ? 'border-ink bg-ink text-hanji'
                  : 'border-paper-line bg-white text-ink hover:border-ink/40';
            return (
              <button
                key={`l-${item.id}`}
                type="button"
                disabled={disabled || matched}
                onClick={() => {
                  if (mismatchPair) return;
                  if (selectedLeft === item.id) {
                    setSelectedLeft(null);
                    return;
                  }
                  setSelectedLeft(item.id);
                  if (selectedRight) evaluate(item.id, selectedRight);
                }}
                className={`flex h-14 w-full items-center justify-center gap-1.5 rounded-2xl border font-jp text-2xl font-bold transition ${style}`}
              >
                {item.left}
                {matched && <Check className="h-4 w-4" />}
              </button>
            );
          })}
        </div>

        <div className="space-y-2.5">
          {rightItems.map((item) => {
            const matched = matchedIds.includes(item.id);
            const selected = selectedRight === item.id;
            const mismatched = mismatchPair?.rightId === item.id;
            const style = matched
              ? 'border-jade/30 bg-jade-soft text-jade opacity-70'
              : mismatched
                ? 'border-vermilion bg-vermilion-soft text-vermilion'
                : selected
                  ? 'border-ink bg-ink text-hanji'
                  : 'border-paper-line bg-white text-ink hover:border-ink/40';
            return (
              <button
                key={`r-${item.id}`}
                type="button"
                disabled={disabled || matched}
                onClick={() => {
                  if (mismatchPair) return;
                  if (selectedRight === item.id) {
                    setSelectedRight(null);
                    return;
                  }
                  setSelectedRight(item.id);
                  if (selectedLeft) evaluate(selectedLeft, item.id);
                }}
                className={`flex h-14 w-full items-center justify-center gap-1.5 rounded-2xl border font-bold transition ${
                  exercise.pairMode === 'HIRA_KATA' ? 'font-jp text-2xl' : 'text-lg'
                } ${style}`}
              >
                {item.right}
                {matched && <Check className="h-4 w-4" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
