import { Volume2 } from 'lucide-react';
import { useState } from 'react';
import type { IntroExercise } from '../../../../lib/kanaLesson/types';
import { speakJapanese } from '../../../../lib/speech';
import { KanaStrokeViewer } from '../../KanaStrokeViewer';

interface IntroExerciseViewProps {
  exercise: IntroExercise;
  onContinue: () => void;
}

export function IntroExerciseView({ exercise, onContinue }: IntroExerciseViewProps) {
  const [speechNote, setSpeechNote] = useState<string | null>(null);
  const isSpecialMulti = Array.from(exercise.kanaChar).length > 1 && exercise.romaji.includes(' ');

  function play(rate: number) {
    const res = speakJapanese(exercise.kanaChar, rate);
    setSpeechNote(res.ok ? null : res.reason ?? null);
  }

  return (
    <div className="space-y-5">
      <div className="text-center">
        <span className="inline-block rounded-full bg-vermilion-soft px-3 py-1 text-xs font-semibold text-vermilion">
          Chữ mới · Làm quen
        </span>
      </div>

      <section className="space-y-4 rounded-3xl border border-paper-line bg-white/90 p-5 text-center shadow-xs">
        <div className="space-y-1">
          <p className="font-jp text-6xl font-bold text-ink">{exercise.kanaChar}</p>
          <p className="text-xl font-bold text-vermilion">{exercise.romaji}</p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => play(0.85)}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-vermilion px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
          >
            <Volume2 className="h-4 w-4" />
            Nghe
          </button>
          <button
            type="button"
            onClick={() => play(0.55)}
            className="inline-flex items-center gap-1.5 rounded-2xl border border-paper-line bg-washi px-4 py-2 text-sm font-semibold text-ink hover:bg-paper-line/60"
          >
            Nghe chậm
          </button>
        </div>

        {speechNote && (
          <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900">{speechNote}</p>
        )}

        {exercise.note && (
          <p className="rounded-xl bg-washi/80 px-3.5 py-2.5 text-left text-xs leading-relaxed text-ink-muted">
            {exercise.note}
          </p>
        )}

        {!isSpecialMulti && exercise.kanaChar !== 'ー' && (
          <div className="pt-1">
            <KanaStrokeViewer text={exercise.kanaChar} />
          </div>
        )}
      </section>

      <button
        type="button"
        onClick={onContinue}
        className="w-full rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-hanji hover:opacity-90"
      >
        Đã xem, tiếp tục
      </button>
    </div>
  );
}
