import { BookOpen } from 'lucide-react';
import type { ReactNode } from 'react';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-hanji px-4 py-10">
      <div className="w-full max-w-sm space-y-6">
        <header className="space-y-3 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-paper-line bg-washi px-3.5 py-1 text-xs font-medium text-ink-muted">
            <BookOpen className="h-3.5 w-3.5 text-ink" />
            <span className="font-jp text-vermilion">あ</span>
            <span>·</span>
            <span className="font-kr text-jade">한</span>
            <span>Từ vựng Hàn – Nhật</span>
          </div>

          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-ink">{title}</h1>
            <p className="text-sm text-ink-muted">{subtitle}</p>
          </div>
        </header>

        <section className="rounded-2xl border border-paper-line bg-white/85 p-6 shadow-xs">
          {children}
        </section>

        <div className="text-center text-sm text-ink-muted">{footer}</div>
      </div>
    </main>
  );
}
