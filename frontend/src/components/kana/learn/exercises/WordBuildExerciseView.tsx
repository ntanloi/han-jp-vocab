import { RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { WordBuildExercise } from '../../../../lib/kanaLesson/types';
import { speakJapanese } from '../../../../lib/speech';

interface WordBuildExerciseViewProps {
  exercise: WordBuildExercise;
  disabled: boolean;
  forceShowRomaji: boolean;
  onCheck: (placedTokens: string[]) => void;
  onDisableListening: () => void;
}

export function WordBuildExerciseView({
  exercise,
  disabled,
  forceShowRomaji,
  onCheck,
  onDisableListening,
}: WordBuildExerciseViewProps) {
  const [placedIds, setPlacedIds] = useState<string[]>([]);
  const [speechError, setSpeechError] = useState<string | null>(null);

  useEffect(() => {
    if (forceShowRomaji) {
      return;
    }
    const res = speakJapanese(exercise.word, 0.85);
    setSpeechError(res.ok ? null : res.reason ?? null);
  }, [exercise.id, exercise.word, forceShowRomaji]);

  function play(rate: number) {
    const res = speakJapanese(exercise.word, rate);
    setSpeechError(res.ok ? null : res.reason ?? null);
  }

  function handlePlaceTile(tileId: string) {
    if (disabled || placedIds.includes(tileId) || placedIds.length >= exercise.targetTokens.length) {
      return;
    }
    setPlacedIds((prev) => [...prev, tileId]);
  }

  function handleRemoveTile(tileId: string) {
    if (disabled) {
      return;
    }
    setPlacedIds((prev) => prev.filter((id) => id !== tileId));
  }

  const tileById = new Map(exercise.tiles.map((tile) => [tile.id, tile]));
  const placedSet = new Set(placedIds);
  const canSubmit = !disabled && placedIds.length === exercise.targetTokens.length;

  return (
    <div className="space-y-4">
      <p className="text-center text-xs font-semibold uppercase tracking-wider text-ink-muted">
        {forceShowRomaji ? 'Đọc nghĩa, romaji và ghép từ' : 'Nghe và ghép thành từ đúng'}
      </p>

      <section className="flex flex-col items-center gap-3 rounded-3xl border border-paper-line bg-white/90 px-4 py-6 text-center shadow-xs">
        <span className="rounded-2xl bg-washi px-4 py-2 text-lg font-bold text-ink">
          {exercise.meaningVi}
        </span>

        {forceShowRomaji ? (
          <span className="rounded-xl bg-vermilion-soft px-3.5 py-1 text-base font-bold text-vermilion">
            {exercise.romaji}
          </span>
        ) : (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => play(0.85)}
              aria-label="Nghe từ"
              className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-vermilion text-white shadow-xs hover:opacity-90"
            >
              <Volume2 className="h-6 w-6" />
            </button>
            <button
              type="button"
              onClick={() => play(0.55)}
              className="rounded-xl border border-paper-line bg-washi px-3.5 py-2 text-xs font-semibold text-ink hover:bg-paper-line/60"
            >
              Nghe chậm
            </button>
          </div>
        )}

        {speechError && !forceShowRomaji && (
          <p className="rounded-xl bg-amber-50 px-3 py-1.5 text-xs text-amber-900">
            {speechError}
          </p>
        )}

        {!forceShowRomaji && (
          <button
            type="button"
            onClick={onDisableListening}
            className="inline-flex items-center gap-1 text-xs text-ink-muted underline underline-offset-2 hover:text-ink"
          >
            <VolumeX className="h-3.5 w-3.5" />
            Không nghe được lúc này
          </button>
        )}
      </section>

      {/* Answer tray */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between px-1 text-[11px] font-semibold text-ink-muted">
          <span>Từ của bạn</span>
          <span>
            {placedIds.length} / {exercise.targetTokens.length} ô
          </span>
        </div>
        <div className="flex min-h-18 flex-wrap items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-paper-line bg-white/80 p-3">
          {placedIds.length === 0 ? (
            <span className="text-xs text-ink-muted/75">
              Chạm các ô kana bên dưới để xếp từ
            </span>
          ) : (
            placedIds.map((id) => {
              const tile = tileById.get(id);
              if (!tile) return null;
              return (
                <button
                  key={id}
                  type="button"
                  disabled={disabled}
                  onClick={() => handleRemoveTile(id)}
                  aria-label={`Bỏ ô ${tile.text}`}
                  className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-xl border border-ink bg-ink px-3 py-1.5 font-jp text-2xl font-bold text-hanji shadow-xs hover:opacity-90 disabled:cursor-default"
                >
                  {tile.text}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Tile bank (stable positions so mobile thumbs do not miss-tap) */}
      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
        {exercise.tiles.map((tile) => {
          const isUsed = placedSet.has(tile.id);
          return (
            <button
              key={tile.id}
              type="button"
              disabled={disabled || isUsed}
              onClick={() => handlePlaceTile(tile.id)}
              aria-label={isUsed ? `Đã chọn ${tile.text}` : `Chọn ô ${tile.text}`}
              className={`inline-flex min-h-12 min-w-12 items-center justify-center rounded-2xl border px-3.5 py-2 font-jp text-2xl font-bold transition ${
                isUsed
                  ? 'border-dashed border-paper-line bg-washi/40 text-transparent'
                  : 'border-paper-line bg-white text-ink shadow-xs hover:border-ink/50 active:scale-95'
              } disabled:cursor-default`}
            >
              {tile.text}
            </button>
          );
        })}
      </div>

      {!disabled && (
        <div className="grid grid-cols-[auto_1fr] gap-2.5 pt-1">
          <button
            type="button"
            disabled={placedIds.length === 0}
            onClick={() => setPlacedIds([])}
            aria-label="Xoá hết các ô đã chọn"
            className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-2xl border border-paper-line bg-white px-4 py-3 text-sm font-semibold text-ink hover:bg-washi disabled:cursor-not-allowed disabled:opacity-45"
          >
            <RotateCcw className="h-4 w-4 text-ink-muted" />
            Xoá hết
          </button>
          <button
            type="button"
            disabled={!canSubmit}
            onClick={() => {
              const tokens = placedIds
                .map((id) => tileById.get(id)?.text)
                .filter((text): text is string => text !== undefined);
              onCheck(tokens);
            }}
            className="min-h-12 w-full rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-hanji hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
          >
            Kiểm tra
          </button>
        </div>
      )}
    </div>
  );
}
