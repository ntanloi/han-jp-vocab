import { Volume2 } from 'lucide-react';
import { useState } from 'react';
import type { WriteExercise } from '../../../../lib/kanaLesson/types';
import { speakJapanese } from '../../../../lib/speech';
import { DrawingCanvas } from '../DrawingCanvas';

interface WriteExerciseViewProps {
  exercise: WriteExercise;
  disabled: boolean;
  onComplete: (correct: boolean) => void;
  onSvgError: () => void;
}

export function WriteExerciseView({
  exercise,
  disabled,
  onComplete,
  onSvgError,
}: WriteExerciseViewProps) {
  const [speechError, setSpeechError] = useState<string | null>(null);
  const isTrace = exercise.type === 'TRACE';

  function play(rate: number) {
    const res = speakJapanese(exercise.kanaChar, rate);
    setSpeechError(res.ok ? null : res.reason ?? null);
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1 text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
          {isTrace ? 'Tô theo nét mẫu' : 'Viết lại theo trí nhớ'}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          {isTrace && (
            <span className="font-jp text-3xl font-bold text-ink">{exercise.kanaChar}</span>
          )}
          <span className="rounded-xl bg-vermilion-soft px-3 py-1 text-lg font-bold text-vermilion">
            {exercise.romaji}
          </span>
          <button
            type="button"
            onClick={() => play(0.85)}
            aria-label="Nghe phát âm"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-vermilion text-white shadow-xs hover:opacity-90"
          >
            <Volume2 className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => play(0.55)}
            className="rounded-xl border border-paper-line bg-washi px-3 py-2 text-xs font-semibold text-ink hover:bg-paper-line/60"
          >
            Nghe chậm
          </button>
        </div>

        {speechError && (
          <p className="mx-auto max-w-xs rounded-xl bg-amber-50 px-3 py-1 text-xs text-amber-900">
            {speechError}
          </p>
        )}
      </div>

      <DrawingCanvas
        key={exercise.id}
        kanaChar={exercise.kanaChar}
        mode={exercise.type}
        disabled={disabled}
        onComplete={onComplete}
        onSvgError={onSvgError}
      />
    </div>
  );
}
