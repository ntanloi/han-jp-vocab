import { AlertCircle, CheckCircle2, Loader2, RotateCcw, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Language, WordItem } from '../../lib/api';
import { ConfettiBurst } from '../ConfettiBurst';

interface PracticeResultProps {
  collectionId: number;
  language: Language;
  score: number;
  totalQuestions: number;
  durationSeconds: number;
  wrongWords: WordItem[];
  saveState: 'saving' | 'saved' | 'error';
  saveError?: string | null;
  onRetrySave: () => void;
  onRetryWrong: () => void;
  onRestartAll: () => void;
}

export function PracticeResult({
  collectionId,
  language,
  score,
  totalQuestions,
  durationSeconds,
  wrongWords,
  saveState,
  saveError,
  onRetrySave,
  onRetryWrong,
  onRestartAll,
}: PracticeResultProps) {
  const percent = totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0;
  const isJa = language === 'JA';

  return (
    <div className="space-y-5">
      {totalQuestions > 0 && percent === 100 && <ConfettiBurst />}
      <section className="space-y-3 rounded-3xl border border-paper-line bg-white/90 p-6 text-center shadow-xs">
        <div
          className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${
            percent >= 80 ? 'bg-jade-soft text-jade' : 'bg-vermilion-soft text-vermilion'
          }`}
        >
          <Trophy className="h-7 w-7" />
        </div>

        <div className="space-y-1">
          <h2 className="text-xl font-bold text-ink">Hoàn thành lượt luyện!</h2>
          <p className="text-3xl font-bold text-ink">
            {score} / {totalQuestions}{' '}
            <span className="text-base font-medium text-ink-muted">({percent}%)</span>
          </p>
          <p className="text-xs text-ink-muted">Thời gian: {durationSeconds} giây</p>
        </div>

        <div className="pt-1 text-xs">
          {saveState === 'saving' && (
            <span className="inline-flex items-center gap-1.5 text-ink-muted">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Đang lưu kết quả...
            </span>
          )}
          {saveState === 'saved' && (
            <span className="inline-flex items-center gap-1.5 text-jade">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Đã lưu kết quả vào lịch sử
            </span>
          )}
          {saveState === 'error' && (
            <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-xl bg-vermilion-soft px-3 py-1.5 text-vermilion">
              <AlertCircle className="h-3.5 w-3.5" />
              <span>{saveError ?? 'Chưa lưu được kết quả lên máy chủ.'}</span>
              <button
                type="button"
                onClick={onRetrySave}
                className="font-semibold underline underline-offset-2"
              >
                Lưu lại
              </button>
            </div>
          )}
        </div>
      </section>

      {wrongWords.length > 0 && (
        <section className="space-y-2.5 rounded-2xl border border-paper-line bg-white/85 p-4">
          <h3 className="text-sm font-bold text-ink">
            Các từ cần ôn lại ({wrongWords.length})
          </h3>
          <ul className="divide-y divide-paper-line/70">
            {wrongWords.map((word) => (
              <li key={word.id} className="flex items-baseline justify-between gap-3 py-2 text-sm">
                <div className="min-w-0">
                  <span className={`font-bold text-ink ${isJa ? 'font-jp' : 'font-kr'}`}>
                    {word.term}
                  </span>
                  {word.reading && (
                    <span className={`ml-1.5 text-xs text-ink-muted ${isJa ? 'font-jp' : ''}`}>
                      ({word.reading})
                    </span>
                  )}
                </div>
                <span className="shrink-0 text-right text-xs text-ink-muted">{word.meaning}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="space-y-2.5">
        {wrongWords.length > 0 && (
          <button
            type="button"
            onClick={onRetryWrong}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-vermilion px-5 py-3 text-sm font-semibold text-white hover:opacity-90"
          >
            <RotateCcw className="h-4 w-4" />
            Luyện lại từ sai ({wrongWords.length} từ)
          </button>
        )}

        <button
          type="button"
          onClick={onRestartAll}
          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-hanji hover:opacity-90"
        >
          Làm lại cả bộ
        </button>

        <Link
          to={`/collections/${collectionId}`}
          className="inline-flex w-full items-center justify-center rounded-2xl border border-paper-line bg-washi px-5 py-3 text-sm font-semibold text-ink hover:bg-paper-line/60"
        >
          Quay về bộ từ
        </Link>
      </div>
    </div>
  );
}
