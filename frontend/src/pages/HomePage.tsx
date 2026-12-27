import { BookOpen, Loader2, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ServerStatusCard } from '../components/ServerStatusCard';
import { useAuth } from '../hooks/useAuth';
import { useHealthCheck } from '../hooks/useHealthCheck';

export function HomePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { data, error, isPending, isFetching, isWakingSlowly, refetch } = useHealthCheck();

  function handleLogout() {
    logout.mutate(undefined, {
      onSuccess: () => {
        navigate('/login', { replace: true });
      },
    });
  }

  return (
    <main className="min-h-dvh bg-hanji px-4 py-8 sm:py-14">
      <div className="mx-auto flex w-full max-w-lg flex-col gap-6">
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-paper-line bg-white/80 px-4 py-3 shadow-xs">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-ink">
              Xin chào, {user?.displayName ?? 'bạn'}
            </p>
            {user?.email && (
              <p className="truncate text-xs text-ink-muted">{user.email}</p>
            )}
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={logout.isPending}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-paper-line bg-washi px-3 py-1.5 text-xs font-medium text-ink transition hover:bg-paper-line/60 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {logout.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <LogOut className="h-3.5 w-3.5" />
            )}
            Đăng xuất
          </button>
        </div>

        <header className="space-y-4 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-paper-line bg-washi px-3.5 py-1 text-xs font-medium text-ink-muted">
            <BookOpen className="h-3.5 w-3.5 text-ink" />
            <span>Bản dựng Tuần 2 · Đăng nhập &amp; bảo mật</span>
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
