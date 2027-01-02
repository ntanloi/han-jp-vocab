import { type FormEvent } from 'react';
import type { TypeRomajiExercise } from '../../../../lib/kanaLesson/types';

interface TypeRomajiExerciseViewProps {
  exercise: TypeRomajiExercise;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
  onCheck: () => void;
}

export function TypeRomajiExerciseView({
  exercise,
  value,
  disabled,
  onChange,
  onCheck,
}: TypeRomajiExerciseViewProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!disabled && value.trim()) {
      onCheck();
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <p className="text-center text-xs font-semibold uppercase tracking-wider text-ink-muted">
        Gõ cách đọc (romaji)
      </p>

      <section className="rounded-3xl border border-paper-line bg-white/90 px-5 py-10 text-center shadow-xs">
        <span className="font-jp text-6xl font-bold text-ink">{exercise.kanaChar}</span>
      </section>

      <input
        type="text"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        autoFocus
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        placeholder="Nhập romaji (vd: a, ka, shi...)"
        aria-label="Cách đọc romaji"
        className="w-full rounded-2xl border border-paper-line bg-white px-4 py-3.5 text-center text-xl font-bold text-ink placeholder:text-sm placeholder:font-normal placeholder:text-ink-muted/60 focus:border-ink focus:outline-none disabled:opacity-75"
      />

      {!disabled && (
        <button
          type="submit"
          disabled={!value.trim()}
          className="w-full rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-hanji hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
        >
          Kiểm tra
        </button>
      )}
    </form>
  );
}
