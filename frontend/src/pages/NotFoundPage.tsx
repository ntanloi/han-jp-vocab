import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-hanji px-4">
      <div className="w-full max-w-sm space-y-4 rounded-2xl border border-paper-line bg-white/80 p-6 text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-ink-muted">404</p>
        <h1 className="text-xl font-bold text-ink">Không tìm thấy trang</h1>
        <p className="text-sm text-ink-muted">Đường dẫn này chưa tồn tại trong ứng dụng.</p>
        <Link
          to="/"
          className="inline-flex items-center justify-center rounded-xl bg-ink px-4 py-2 text-sm font-medium text-hanji transition hover:opacity-90"
        >
          Quay về trang chủ
        </Link>
      </div>
    </main>
  );
}
