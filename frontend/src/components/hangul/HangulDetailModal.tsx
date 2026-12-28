import { Volume2, X } from 'lucide-react';
import { useState } from 'react';
import type { HangulEntry } from '../../data/hangulData';
import type { KanaProgressItem } from '../../lib/api';
import { speakText } from '../../lib/speech';

interface HangulDetailModalProps {
  entry: HangulEntry;
  progress?: KanaProgressItem;
  onClose: () => void;
}

const MASTERY_LABELS = ['Chưa luyện', 'Đang nhớ', 'Khá chắc', 'Thành thạo'];

export function HangulDetailModal({ entry, progress, onClose }: HangulDetailModalProps) {
  const [speechError, setSpeechError] = useState<string | null>(null);
  const mastery = progress?.masteryLevel ?? 0;

  function handleSpeak() {
    const res = speakText(entry.speechText, 'ko-KR');
    setSpeechError(res.ok ? null : res.reason ?? 'Không phát được âm thanh.');
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hangul-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-3 sm:items-center sm:p-4"
    >
      <div className="max-h-[92dvh] w-full max-w-sm overflow-y-auto rounded-3xl border border-paper-line bg-hanji p-5 shadow-lg">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Hangul · {entry.name}
            </p>
            <h2 id="hangul-modal-title" className="flex items-baseline gap-2.5">
              <span className="font-kr text-3xl font-bold text-ink">{entry.char}</span>
              <span className="text-lg font-semibold text-jade">{entry.roman}</span>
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

        <div className="mb-4 flex items-center justify-center">
          <div className="relative flex h-40 w-40 items-center justify-center rounded-2xl border border-paper-line bg-white">
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full text-paper-line"
              viewBox="0 0 100 100"
            >
              <line x1="50" y1="0" x2="50" y2="100" stroke="currentColor" strokeDasharray="3 3" strokeWidth="0.8" />
              <line x1="0" y1="50" x2="100" y2="50" stroke="currentColor" strokeDasharray="3 3" strokeWidth="0.8" />
            </svg>
            <span className="relative font-kr text-7xl font-bold text-ink">{entry.char}</span>
          </div>
        </div>

        <div className="mb-3 flex items-center justify-between rounded-2xl border border-paper-line bg-white/80 px-3.5 py-2 text-xs">
          <span className="text-ink-muted">
            Âm nghe mẫu: <strong className="font-kr text-ink">{entry.speechText}</strong>
          </span>
          <div className="flex items-center gap-1.5">
            <div className="flex gap-1" aria-label={`Mức thành thạo ${mastery} trên 3`}>
              {[1, 2, 3].map((step) => (
                <span
                  key={step}
                  className={`h-2 w-2 rounded-full ${
                    mastery >= step ? 'bg-jade' : 'bg-paper-line'
                  }`}
                />
              ))}
            </div>
            <span className="font-medium text-ink-muted">{MASTERY_LABELS[mastery]}</span>
          </div>
        </div>

        <div className="mb-3 space-y-1.5 rounded-2xl bg-washi/80 px-3.5 py-3 text-xs leading-relaxed text-ink">
          <p>
            <strong>Cách phát âm &amp; viết:</strong> {entry.tip}
          </p>
          <p className="text-ink-muted">
            Ví dụ: <span className="font-kr font-semibold text-ink">{entry.sample}</span>
          </p>
          <p className="text-[11px] text-ink-muted">
            Quy tắc nét Hangul: viết từ trái sang phải, từ trên xuống dưới, nét ngang trước nét dọc sau.
          </p>
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={handleSpeak}
            className="inline-flex items-center gap-2 rounded-2xl bg-jade px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
          >
            <Volume2 className="h-4 w-4" />
            Nghe phát âm ({entry.speechText})
          </button>
        </div>

        {speechError && (
          <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-center text-xs text-amber-900">
            {speechError}
          </p>
        )}
      </div>
    </div>
  );
}
