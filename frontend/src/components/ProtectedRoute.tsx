import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const SLOW_THRESHOLD_MS = 2500;

export function ProtectedRoute() {
  const { user, isLoading, error, refetch } = useAuth();
  const location = useLocation();
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    if (!isLoading) {
      setIsSlow(false);
      return;
    }
    const timer = window.setTimeout(() => setIsSlow(true), SLOW_THRESHOLD_MS);
    return () => window.clearTimeout(timer);
  }, [isLoading]);

  if (isLoading) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-hanji px-4">
        <div className="w-full max-w-sm space-y-3 rounded-2xl border border-paper-line bg-white/80 p-6 text-center">
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-ink-muted" />
          <h1 className="text-sm font-semibold text-ink">
            {isSlow ? 'Đang khởi động máy chủ...' : 'Đang kiểm tra đăng nhập...'}
          </h1>
          {isSlow && (
            <p className="text-xs leading-relaxed text-ink-muted">
              Máy chủ miễn phí trên Render có thể mất khoảng 1 phút để thức dậy sau khi ngủ.
            </p>
          )}
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-hanji px-4">
        <div className="w-full max-w-sm space-y-4 rounded-2xl border border-paper-line bg-white/80 p-6 text-center">
          <AlertCircle className="mx-auto h-6 w-6 text-vermilion" />
          <div className="space-y-1">
            <h1 className="text-sm font-semibold text-ink">Chưa kết nối được máy chủ</h1>
            <p className="text-xs leading-relaxed text-vermilion">{error.message}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              void refetch();
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-sm font-medium text-hanji transition hover:opacity-90"
          >
            <RefreshCw className="h-4 w-4" />
            Thử lại
          </button>
        </div>
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
}
