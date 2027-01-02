import { Volume2, VolumeX } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ChoiceExercise } from '../../../../lib/kanaLesson/types';
import { speakJapanese } from '../../../../lib/speech';

interface ChoiceExerciseViewProps {
  exercise: ChoiceExercise;
  disabled: boolean;
  selectedValue: string | null;
  onSelect: (value: string) => void;
  onCheck: () => void;
  onDisableListening: () => void;
}

export function ChoiceExerciseView({
  exercise,
  disabled,
  selectedValue,
  onSelect,
  onCheck,
  onDisableListening,
}: ChoiceExerciseViewProps) {
  const [speechError, setSpeechError] = useState<string | null>(null);
  const isSound = exercise.type === 'SOUND_TO_CHAR';
  const isCharOptions = exercise.type !== 'CHAR_TO_ROMAJI';

  useEffect(() => {
    if (!isSound) {
      return;
    }
    const res = speakJapanese(exercise.kanaChar, 0.85);
    setSpeechError(res.ok ? null : res.reason ?? null);
  }, [exercise.id, exercise.kanaChar, isSound]);

  function play(rate: number) {
    const res = speakJapanese(exercise.kanaChar, rate);
    setSpeechError(res.ok ? null : res.reason ?? null);
  }

  return (
    <div className="space-y-5">
      <div className="space-y-1 text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
          {exercise.type === 'CHAR_TO_ROMAJI'
            ? 'Chọn âm đọc đúng'
            : exercise.type === 'ROMAJI_TO_CHAR'
              ? 'Chọn chữ tương ứng'
              : 'Nghe và chọn chữ đúng'}
        </p>
      </div>

      <section className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-paper-line bg-white/90 px-5 py-8 text-center shadow-xs">
        {isSound ? (
          <>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => play(0.85)}
                aria-label="Nghe âm"
                className="inline-flex h-18 w-18 items-center justify-center rounded-full bg-vermilion text-white shadow-sm hover:opacity-90"
              >
                <Volume2 className="h-8 w-8" />
              </button>
              <button
                type="button"
                onClick={() => play(0.55)}
                className="rounded-2xl border border-paper-line bg-washi px-4 py-2.5 text-xs font-semibold text-ink hover:bg-paper-line/60"
              >
                Nghe chậm
              </button>
            </div>
            {speechError && (
              <p className="rounded-xl bg-amber-50 px-3 py-1.5 text-xs text-amber-900">
                {speechError}
              </p>
            )}
            <button
              type="button"
              onClick={onDisableListening}
              className="inline-flex items-center gap-1 text-xs text-ink-muted underline underline-offset-2 hover:text-ink"
            >
              <VolumeX className="h-3.5 w-3.5" />
              Không nghe được lúc này
            </button>
          </>
        ) : (
          <span
            className={`font-bold text-ink ${
              exercise.type === 'CHAR_TO_ROMAJI' ? 'font-jp text-6xl' : 'text-4xl text-vermilion'
            }`}
          >
            {exercise.prompt}
          </span>
        )}
      </section>

      <div className="grid grid-cols-2 gap-2.5">
        {exercise.options.map((option, idx) => {
          const isSelected = selectedValue === option.value;
          return (
            <button
              key={option.value}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(option.value)}
              className={`relative flex min-h-18 flex-col items-center justify-center rounded-2xl border p-3 transition ${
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
              <span className={isCharOptions ? 'font-jp text-3xl font-bold' : 'text-xl font-bold'}>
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
