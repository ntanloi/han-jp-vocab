import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  Clock,
  RotateCcw,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { WrongWordReview } from '../components/progress/WrongWordReview';
import { type AttemptQuizType, fetchProgressOverview } from '../lib/api';

const QUIZ_LABELS: Record<AttemptQuizType, string> = {
  FLASHCARD: 'Flashcard',
  MULTIPLE_CHOICE: 'Trắc nghiệm',
  FILL_BLANK: 'Điền từ',
  MATCHING: 'Ghép từ',
  LISTENING: 'Nghe',
};

export function ProgressPage() {
  const [tab, setTab] = useState<'due' | 'history' | 'wrong'>('due');
  const [reviewMode, setReviewMode] = useState<'due' | 'wrong' | null>(null);

  const overviewQuery = useQuery({
    queryKey: ['progress-overview'],
    queryFn: ({ signal }) => fetchProgressOverview(signal),
    staleTime: 15_000,
  });

  if (overviewQuery.isPending) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-hanji px-4">
        <p className="text-sm text-ink-muted">Đang tải thống kê tiến độ...</p>
      </main>
    );
  }

  if (overviewQuery.isError || !overviewQuery.data) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-hanji px-4">
        <div
          role="alert"
          className="space-y-3 rounded-2xl border border-vermilion/30 bg-vermilion-soft p-6 text-center text-sm text-vermilion"
        >
          <AlertCircle className="mx-auto h-6 w-6" />
          <p>
            {overviewQuery.error instanceof Error
              ? overviewQuery.error.message
              : 'Không thể tải tiến độ cá nhân.'}
          </p>
          <Link to="/" className="inline-block font-semibold text-ink underline">
            Quay về trang chủ
          </Link>
        </div>
      </main>
    );
  }

  const { summary, recentAttempts, wrongWords, dueWords } = overviewQuery.data;
  const activeReviewWords = reviewMode === 'due' ? dueWords : reviewMode === 'wrong' ? wrongWords : null;

  return (
    <main className="min-h-dvh bg-hanji px-4 py-6 sm:py-10">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
        <header className="space-y-1">
          <Link
            to="/"
            className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Trang chủ
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Tiến độ &amp; ôn từ sai</h1>
          <p className="text-xs text-ink-muted">
            Theo dõi lịch sử làm bài, độ chính xác và ôn lại các từ bạn hay nhầm.
          </p>
        </header>

        {activeReviewWords ? (
          <WrongWordReview words={activeReviewWords} onClose={() => setReviewMode(null)} />
        ) : (
          <>
            <section aria-label="Tổng quan tiến độ" className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-2xl border border-paper-line bg-white/85 p-3.5">
                <p className="text-[11px] font-medium text-ink-muted">Bộ từ / Tổng từ</p>
                <p className="mt-1 text-xl font-bold text-ink">
                  {summary.totalCollections}{' '}
                  <span className="text-xs font-medium text-ink-muted">
                    / {summary.totalWords} từ
                  </span>
                </p>
              </div>
              <div className="rounded-2xl border border-paper-line bg-white/85 p-3.5">
                <p className="text-[11px] font-medium text-ink-muted">Lượt luyện</p>
                <p className="mt-1 text-xl font-bold text-ink">{summary.totalAttempts}</p>
              </div>
              <div className="rounded-2xl border border-paper-line bg-white/85 p-3.5">
                <p className="text-[11px] font-medium text-ink-muted">Độ chính xác</p>
                <p className="mt-1 text-xl font-bold text-jade">{summary.accuracyPercent}%</p>
              </div>
              <div className="rounded-2xl border border-paper-line bg-white/85 p-3.5">
                <p className="text-[11px] font-medium text-ink-muted">Bảng chữ cái</p>
                <p className="mt-1 text-sm font-bold leading-tight text-ink">
                  <span className="text-vermilion">
                    あ {summary.kanaMasteredCount}/{summary.kanaTotalCount}
                  </span>
                  <span className="mt-0.5 block text-jade">
                    한 {summary.hangulMasteredCount}/{summary.hangulTotalCount}
                  </span>
                </p>
              </div>
            </section>

            <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-paper-line bg-washi/80 p-1">
              <button
                type="button"
                onClick={() => setTab('due')}
                className={`rounded-xl px-2 py-2 text-xs font-semibold transition sm:text-sm ${
                  tab === 'due' ? 'bg-white text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
                }`}
              >
                Đến hạn ({summary.dueWordsCount})
              </button>
              <button
                type="button"
                onClick={() => setTab('history')}
                className={`rounded-xl px-2 py-2 text-xs font-semibold transition sm:text-sm ${
                  tab === 'history'
                    ? 'bg-white text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                Lịch sử ({recentAttempts.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('wrong')}
                className={`rounded-xl px-2 py-2 text-xs font-semibold transition sm:text-sm ${
                  tab === 'wrong' ? 'bg-white text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
                }`}
              >
                Từ sai ({wrongWords.length})
              </button>
            </div>

            {tab === 'due' ? (
              dueWords.length === 0 ? (
                <div className="space-y-2 rounded-2xl border border-dashed border-paper-line bg-white/60 p-8 text-center">
                  <p className="text-sm font-medium text-ink">
                    Hôm nay không còn từ nào đến hạn ôn tập ngắt quãng (SRS).
                  </p>
                  <p className="text-xs text-ink-muted">
                    Các từ sai sẽ tự quay lại sau 4 giờ; từ nhớ tốt giãn dần 1 → 3 → 7 → 14 → 30
                    ngày.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => setReviewMode('due')}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-jade px-5 py-3 text-sm font-semibold text-white hover:opacity-90"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Ôn {dueWords.length} từ đến hạn hôm nay (SRS)
                  </button>

                  <ul className="space-y-2.5">
                    {dueWords.map((word) => {
                      const isJa = word.language === 'JA';
                      return (
                        <li
                          key={`due-${word.wordId}`}
                          className="flex items-start justify-between gap-3 rounded-2xl border border-paper-line bg-white/85 p-4 shadow-xs"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-baseline gap-2">
                              <span
                                className={`text-lg font-bold text-ink ${
                                  isJa ? 'font-jp' : 'font-kr'
                                }`}
                              >
                                {word.term}
                              </span>
                              {word.reading && (
                                <span
                                  className={`text-xs text-ink-muted ${isJa ? 'font-jp' : ''}`}
                                >
                                  ({word.reading})
                                </span>
                              )}
                            </div>
                            <p className="text-sm font-medium text-ink">{word.meaning}</p>
                            <p className="text-xs text-ink-muted">
                              {isJa ? 'あ' : '한'} {word.collectionTitle}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-full bg-jade-soft px-2.5 py-0.5 text-[11px] font-semibold text-jade">
                            Cần ôn
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )
            ) : tab === 'history' ? (
              recentAttempts.length === 0 ? (
                <div className="space-y-2 rounded-2xl border border-dashed border-paper-line bg-white/60 p-8 text-center">
                  <p className="text-sm font-medium text-ink">Bạn chưa có lượt luyện tập nào.</p>
                  <Link
                    to="/collections"
                    className="inline-flex items-center justify-center rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-hanji hover:opacity-90"
                  >
                    Mở bộ từ để bắt đầu
                  </Link>
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {recentAttempts.map((item) => {
                    const percent =
                      item.totalQuestions > 0
                        ? Math.round((item.score / item.totalQuestions) * 100)
                        : 0;
                    const isJa = item.language === 'JA';
                    const scoreStyle =
                      percent >= 80
                        ? 'bg-jade-soft text-jade'
                        : percent >= 50
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-vermilion-soft text-vermilion';

                    return (
                      <li
                        key={item.id}
                        className="rounded-2xl border border-paper-line bg-white/85 p-4 shadow-xs"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                              <span
                                className={`rounded-full px-2 py-0.5 ${
                                  isJa
                                    ? 'bg-vermilion-soft text-vermilion'
                                    : 'bg-jade-soft text-jade'
                                }`}
                              >
                                {isJa ? 'Nhật' : 'Hàn'}
                              </span>
                              <span className="rounded-full bg-washi px-2 py-0.5 text-ink-muted">
                                {QUIZ_LABELS[item.quizType]}
                              </span>
                            </div>

                            <Link
                              to={`/collections/${item.collectionId}`}
                              className="block truncate text-sm font-bold text-ink hover:underline"
                            >
                              {item.collectionTitle}
                            </Link>

                            <p className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {item.durationSeconds}s
                              </span>
                              <span>·</span>
                              <span>{new Date(item.completedAt).toLocaleString('vi-VN')}</span>
                              {item.wrongCount > 0 && (
                                <>
                                  <span>·</span>
                                  <span className="font-medium text-vermilion">
                                    Sai {item.wrongCount}
                                  </span>
                                </>
                              )}
                            </p>
                          </div>

                          <span
                            className={`shrink-0 rounded-xl px-3 py-1.5 text-right text-xs font-bold ${scoreStyle}`}
                          >
                            {item.score}/{item.totalQuestions}
                            <span className="block text-[10px] font-medium opacity-85">
                              {percent}%
                            </span>
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )
            ) : wrongWords.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-paper-line bg-white/60 p-8 text-center">
                <p className="text-sm font-medium text-ink">
                  Tuyệt vời! Chưa có từ nào bị đánh dấu sai.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => setReviewMode('wrong')}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-vermilion px-5 py-3 text-sm font-semibold text-white hover:opacity-90"
                >
                  <RotateCcw className="h-4 w-4" />
                  Ôn lại tất cả từ sai ({wrongWords.length} từ)
                </button>

                <ul className="space-y-2.5">
                  {wrongWords.map((word) => {
                    const isJa = word.language === 'JA';
                    const improved = word.correctCount > word.wrongCount;

                    return (
                      <li
                        key={word.wordId}
                        className="rounded-2xl border border-paper-line bg-white/85 p-4 shadow-xs"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-baseline gap-2">
                              <span
                                className={`text-lg font-bold text-ink ${
                                  isJa ? 'font-jp' : 'font-kr'
                                }`}
                              >
                                {word.term}
                              </span>
                              {word.reading && (
                                <span
                                  className={`text-xs text-ink-muted ${isJa ? 'font-jp' : ''}`}
                                >
                                  ({word.reading})
                                </span>
                              )}
                            </div>
                            <p className="text-sm font-medium text-ink">{word.meaning}</p>
                            <Link
                              to={`/collections/${word.collectionId}`}
                              className="inline-block text-xs text-ink-muted hover:text-ink hover:underline"
                            >
                              {isJa ? 'あ' : '한'} {word.collectionTitle}
                            </Link>
                          </div>

                          <div className="flex shrink-0 flex-col items-end gap-1 text-[11px] font-semibold">
                            <span className="rounded-full bg-vermilion-soft px-2.5 py-0.5 text-vermilion">
                              Sai {word.wrongCount}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 ${
                                improved
                                  ? 'bg-jade-soft text-jade'
                                  : 'bg-washi text-ink-muted'
                              }`}
                            >
                              Đúng {word.correctCount}
                            </span>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
