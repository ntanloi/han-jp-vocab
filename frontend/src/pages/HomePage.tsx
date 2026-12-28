import { ArrowRight, BarChart3, BookOpen, Compass, Loader2, LogOut } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { FloatingKanaBackdrop } from '../components/FloatingKanaBackdrop';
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
    <main className="relative min-h-dvh overflow-x-hidden bg-hanji px-4 py-8 sm:py-14">
      <FloatingKanaBackdrop />
      <div className="relative z-10 mx-auto flex w-full max-w-lg flex-col gap-6">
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
            <span>Tuần 8 · Bản hoàn chỉnh</span>
          </div>

          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              Từ vựng Hàn – Nhật
            </h1>
            <p className="text-sm leading-relaxed text-ink-muted sm:text-base">
              Ghi chép bộ từ cá nhân theo lesson hoặc chủ đề, dán nhanh nhiều dòng và quản lý từ
              vựng trước khi luyện tập.
            </p>
          </div>
        </header>

        <section aria-label="Chọn ngôn ngữ" className="grid grid-cols-2 gap-3">
          <Link
            to="/collections?language=JA"
            className="flex flex-col items-center gap-2 rounded-2xl border border-paper-line bg-vermilion-soft/70 p-5 text-center transition hover:border-vermilion/50"
          >
            <span className="font-jp text-3xl font-bold tracking-wide text-vermilion">
              あ・ア
            </span>
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-ink">Tiếng Nhật</p>
              <p className="text-xs text-ink-muted">Xem bộ từ tiếng Nhật</p>
            </div>
          </Link>

          <Link
            to="/collections?language=KO"
            className="flex flex-col items-center gap-2 rounded-2xl border border-paper-line bg-jade-soft/80 p-5 text-center transition hover:border-jade/50"
          >
            <span className="font-kr text-3xl font-bold tracking-wide text-jade">
              한・글
            </span>
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-ink">Tiếng Hàn</p>
              <p className="text-xs text-ink-muted">Xem bộ từ tiếng Hàn</p>
            </div>
          </Link>
        </section>

        <div className="space-y-2.5">
          <Link
            to="/collections"
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-hanji transition hover:opacity-90"
          >
            Mở tất cả bộ từ
            <ArrowRight className="h-4 w-4" />
          </Link>

          <Link
            to="/alphabet"
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-paper-line bg-white/90 px-5 py-3 text-sm font-semibold text-ink shadow-xs transition hover:border-ink/40"
          >
            <Compass className="h-4 w-4 text-vermilion" />
            Mới bắt đầu? Học bảng chữ cái từ đâu
          </Link>

          <div className="grid grid-cols-2 gap-2.5">
            <Link
              to="/kana"
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-vermilion/35 bg-vermilion-soft/75 px-3 py-3 text-xs font-semibold text-vermilion transition hover:border-vermilion/60 sm:text-sm"
            >
              <span className="font-jp font-bold">あ・ア</span>
              Bảng chữ Nhật
            </Link>

            <Link
              to="/hangul"
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-jade/35 bg-jade-soft/75 px-3 py-3 text-xs font-semibold text-jade transition hover:border-jade/60 sm:text-sm"
            >
              <span className="font-kr font-bold">한・글</span>
              Bảng chữ Hàn
            </Link>
          </div>

          <Link
            to="/progress"
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-jade/35 bg-jade-soft/75 px-5 py-3 text-sm font-semibold text-jade transition hover:border-jade/60"
          >
            <BarChart3 className="h-4 w-4" />
            Tiến độ, lịch sử &amp; ôn từ sai
          </Link>
        </div>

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
