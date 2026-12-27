import { AlertCircle, CheckCircle2, Database, Loader2, RefreshCw, Server } from 'lucide-react';
import type { HealthResponse } from '../lib/api';

interface ServerStatusCardProps {
  data?: HealthResponse;
  error?: Error | null;
  isLoading: boolean;
  isWakingSlowly: boolean;
  onRetry: () => void;
}

export function ServerStatusCard({
  data,
  error,
  isLoading,
  isWakingSlowly,
  onRetry,
}: ServerStatusCardProps) {
  const formattedTime = data?.timestamp
    ? new Date(data.timestamp).toLocaleTimeString('vi-VN')
    : null;

  return (
    <section
      aria-label="Trạng thái kết nối máy chủ"
      className="rounded-2xl border border-paper-line bg-white/80 p-5 shadow-xs"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          {isLoading ? (
            <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-ink-muted" />
          ) : data?.status === 'UP' ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-jade" />
          ) : (
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-vermilion" />
          )}

          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-ink">
              {isLoading
                ? 'Đang khởi động máy chủ...'
                : data?.status === 'UP'
                  ? 'Kết nối máy chủ thành công'
                  : 'Chưa kết nối được máy chủ'}
            </h2>

            {isLoading && (
              <p className="text-xs leading-relaxed text-ink-muted">
                {isWakingSlowly
                  ? 'Máy chủ miễn phí trên Render có thể mất khoảng 1 phút để thức dậy sau khi ngủ.'
                  : 'Đang kiểm tra API /api/health...'}
              </p>
            )}

            {!isLoading && data?.status === 'UP' && (
              <div className="space-y-2 pt-1">
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 rounded-full bg-jade-soft px-2.5 py-0.5 font-medium text-jade">
                    <Server className="h-3.5 w-3.5" />
                    API: {data.status}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-jade-soft px-2.5 py-0.5 font-medium text-jade">
                    <Database className="h-3.5 w-3.5" />
                    DB: {data.database}
                  </span>
                </div>
                <p className="text-xs text-ink-muted">
                  Dịch vụ: <span className="font-medium text-ink">{data.service}</span>
                  {formattedTime ? ` · Cập nhật lúc ${formattedTime}` : ''}
                </p>
              </div>
            )}

            {!isLoading && error && (
              <p className="text-xs leading-relaxed text-vermilion">{error.message}</p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onRetry}
          disabled={isLoading}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-paper-line bg-washi px-3 py-1.5 text-xs font-medium text-ink transition hover:bg-paper-line/60 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          Thử lại
        </button>
      </div>
    </section>
  );
}
