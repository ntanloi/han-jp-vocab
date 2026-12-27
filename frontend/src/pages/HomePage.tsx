import { BookOpen } from 'lucide-react';
import { ServerStatusCard } from '../components/ServerStatusCard';
import { useHealthCheck } from '../hooks/useHealthCheck';

export function HomePage() {
  const { data, error, isPending, isFetching, isWakingSlowly, refetch } = useHealthCheck();

  return (
    <main className="min-h-dvh bg-hanji px-4 py-10 sm:py-16">
      <div className="mx-auto flex w-full max-w-lg flex-col gap-6">
        <header className="space-y-4 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-paper-line bg-washi px-3.5 py-1 text-xs font-medium text-ink-muted">
            <BookOpen className="h-3.5 w-3.5 text-ink" />
            <span>Bản dựng Tuần 1 · Kiểm tra kết nối</span>
          </div>

          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              Từ vựng Hàn – Nhật
            </h1>
            <p className="text-sm leading-relaxed text-ink-muted sm:text-base">
              Ghi chép bộ từ cá nhân theo lesson hoặc chủ đề, sau đó luyện tập bằng flashcard,
              trắc nghiệm, điền từ và ghép cặp.
            </p>
          </div>
        </header>

        <section aria-label="Ngôn ngữ sắp hỗ trợ" className="grid grid-cols-2 gap-3">
          <article className="flex flex-col items-center gap-2 rounded-2xl border border-paper-line bg-vermilion-soft/60 p-5 text-center">
            <span className="font-jp text-3xl font-bold tracking-wide text-vermilion">
              あ・ア
            </span>
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-ink">Tiếng Nhật</p>
              <p className="text-xs text-ink-muted">Sắp có (Tuần 3 &amp; 6)</p>
            </div>
          </article>

          <article className="flex flex-col items-center gap-2 rounded-2xl border border-paper-line bg-jade-soft/70 p-5 text-center">
            <span className="font-kr text-3xl font-bold tracking-wide text-jade">
              한・글
            </span>
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-ink">Tiếng Hàn</p>
              <p className="text-xs text-ink-muted">Sắp có (Tuần 3)</p>
            </div>
          </article>
        </section>

        <ServerStatusCard
          data={data}
          error={error instanceof Error ? error : null}
          isLoading={isPending || isFetching}
          isWakingSlowly={isWakingSlowly}
          onRetry={() => {
            void refetch();
          }}
        />
      </div>
    </main>
  );
}
