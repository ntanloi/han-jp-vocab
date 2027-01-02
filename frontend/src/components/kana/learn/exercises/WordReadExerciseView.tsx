import { Volume2 } from 'lucide-react';
import { useState } from 'react';
import type { WordReadExercise } from '../../../../lib/kanaLesson/types';
import { speakJapanese } from '../../../../lib/speech';

interface WordReadExerciseViewProps {
  exercise: WordReadExercise;
  disabled: boolean;
  selectedValue: string | null;
  onSelect: (value: string) => void;
  onCheck: () => void;
}

export function WordReadExerciseView({
  exercise,
  disabled,
  selectedValue,
  onSelect,
  onCheck,
}: WordReadExerciseViewProps) {
  const [speechError, setSpeechError] = useState<string | null>(null);
  const isMeaning = exercise.askMode === 'MEANING';

  function play() {
    const res = speakJapanese(exercise.word, 0.85);
    setSpeechError(res.ok ? null : res.reason ?? null);
  }

  return (
    <div className="space-y-5">
      <p className="text-center text-xs font-semibold uppercase tracking-wider text-ink-muted">
        {isMeaning ? 'Chọn nghĩa tiếng Việt đúng' : 'Chọn cách đọc đúng (romaji)'}
      </p>

      <section className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-paper-line bg-white/90 px-5 py-9 text-center shadow-xs">
        <span className="font-jp text-5xl font-bold text-ink sm:text-6xl">
          {exercise.word}
        </span>

        {/* Only offer manual audio when asking meaning, never in ROMAJI reading questions */}
        {isMeaning && (
          <>
            <button
              type="button"
              onClick={play}
              aria-label="Nghe từ"
              className="inline-flex items-center gap-1.5 rounded-full border border-paper-line bg-washi px-3.5 py-1.5 text-xs font-semibold text-ink hover:bg-paper-line/60"
            >
              <Volume2 className="h-4 w-4 text-vermilion" />
              Nghe phát âm
            </button>
            {speechError && (
              <p className="rounded-xl bg-amber-50 px-3 py-1 text-xs text-amber-900">
                {speechError}
              </p>
            )}
          </>
        )}
      </section>

      <div className={`grid gap-2.5 ${isMeaning ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-2'}`}>
        {exercise.options.map((option, idx) => {
          const isSelected = selectedValue === option.value;
          return (
            <button
              key={option.value}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(option.value)}
              className={`relative flex min-h-16 flex-col items-center justify-center rounded-2xl border px-4 py-3 text-center transition ${
                isSelected
                  ? 'border-ink bg-ink text-hanji'
                  : 'border-paper-line bg-white text-ink hover:border-ink/40'
              } disabled:cursor-default disabled:opacity-80`}
            >
              <span
                aria-hidden="true"
                className={`absolute top-2 left-2.5 text-[10px] font-semibold ${
                  isSelected ? 'text-hanji/75' : 'text-ink-muted'
                }`}
              >
                {idx + 1}
              </span>
              <span className={isMeaning ? 'text-base font-bold' : 'text-lg font-bold'}>
                {option.label}
              </span>
            </button>
          );
        })}
      </div>

      {!disabled && (
        <button
          type="button"
          onClick={onCheck}
          disabled={selectedValue === null}
          className="w-full rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-hanji hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
        >
          Kiểm tra
        </button>
      )}
    </div>
  );
}
