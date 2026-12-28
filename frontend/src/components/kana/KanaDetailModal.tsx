import { Volume2, X } from 'lucide-react';
import { useState } from 'react';
import { type KanaEntry, type KanaScript, getKanaChar } from '../../data/kanaData';
import type { KanaProgressItem } from '../../lib/api';
import { speakJapanese } from '../../lib/speech';
import { KanaStrokeViewer } from './KanaStrokeViewer';

interface KanaDetailModalProps {
  entry: KanaEntry;
  script: KanaScript;
  progress?: KanaProgressItem;
  onClose: () => void;
}

const MASTERY_LABELS = ['Chưa luyện', 'Đang nhớ', 'Khá chắc', 'Thành thạo'];

export function KanaDetailModal({ entry, script, progress, onClose }: KanaDetailModalProps) {
  const [speechError, setSpeechError] = useState<string | null>(null);
  const currentChar = getKanaChar(entry, script);
  const counterpartScript: KanaScript = script === 'HIRAGANA' ? 'KATAKANA' : 'HIRAGANA';
  const counterpartChar = getKanaChar(entry, counterpartScript);
  const mastery = progress?.masteryLevel ?? 0;

  function handleSpeak() {
    const result = speakJapanese(currentChar);
    setSpeechError(result.ok ? null : result.reason ?? 'Không phát được âm thanh.');
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="kana-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-3 sm:items-center sm:p-4"
    >
      <div className="max-h-[92dvh] w-full max-w-sm overflow-y-auto rounded-3xl border border-paper-line bg-hanji p-5 shadow-lg">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              {script === 'HIRAGANA' ? 'Hiragana' : 'Katakana'}
            </p>
            <h2 id="kana-modal-title" className="flex items-baseline gap-2.5">
              <span className="font-jp text-3xl font-bold text-ink">{currentChar}</span>
              <span className="text-lg font-semibold text-vermilion">{entry.romaji}</span>
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-lg p-1 text-ink-muted hover:bg-washi hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-paper-line bg-white/80 px-3.5 py-2.5 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-ink-muted">
              {counterpartScript === 'HIRAGANA' ? 'Hiragana:' : 'Katakana:'}
            </span>
            <span className="font-jp text-base font-bold text-ink">{counterpartChar}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="flex gap-1" aria-label={`Mức thành thạo ${mastery} trên 3`}>
              {[1, 2, 3].map((step) => (
                <span
                  key={step}
                  className={`h-2 w-2 rounded-full ${
                    mastery >= step
                      ? mastery === 3
                        ? 'bg-jade'
                        : 'bg-vermilion'
                      : 'bg-paper-line'
                  }`}
                />
              ))}
            </div>
            <span className="font-medium text-ink-muted">{MASTERY_LABELS[mastery]}</span>
          </div>
        </div>

        {entry.note && (
          <p className="mb-3 rounded-xl bg-washi/80 px-3 py-2 text-xs text-ink-muted">
            {entry.note}
          </p>
        )}

        <div className="mb-4 flex justify-center">
          <button
            type="button"
            onClick={handleSpeak}
            className="inline-flex items-center gap-2 rounded-2xl bg-vermilion px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
          >
            <Volume2 className="h-4 w-4" />
            Nghe phát âm
          </button>
        </div>

        {speechError && (
          <p className="mb-3 rounded-xl bg-amber-50 px-3 py-2 text-center text-xs text-amber-900">
            {speechError}
          </p>
        )}

        <KanaStrokeViewer text={currentChar} />
      </div>
    </div>
  );
}
