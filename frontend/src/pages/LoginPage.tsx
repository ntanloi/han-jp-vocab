import { AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout';
import { useAuth } from '../hooks/useAuth';

interface LocationState {
  from?: unknown;
}

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as LocationState | null;
  const redirectTo =
    typeof state?.from === 'string' && state.from.startsWith('/') ? state.from : '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    if (!login.isPending) {
      setIsSlow(false);
      return;
    }
    const timer = window.setTimeout(() => setIsSlow(true), 2500);
    return () => window.clearTimeout(timer);
  }, [login.isPending]);

  if (user) {
    return <Navigate to={redirectTo} replace />;
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setFormError('Vui lòng nhập địa chỉ email hợp lệ.');
      return;
    }
    if (!password) {
      setFormError('Vui lòng nhập mật khẩu.');
      return;
    }

    login.mutate(
      { email: trimmedEmail, password },
      {
        onSuccess: () => {
          navigate(redirectTo, { replace: true });
        },
        onError: (err) => {
          setFormError(err instanceof Error ? err.message : 'Đăng nhập thất bại.');
        },
      },
    );
  }

  return (
    <AuthLayout
      title="Đăng nhập"
      subtitle="Tiếp tục ôn tập các bộ từ Hàn – Nhật của bạn."
      footer={
        <>
          Chưa có tài khoản?{' '}
          <Link to="/register" className="font-semibold text-ink underline underline-offset-4">
            Đăng ký ngay
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-vermilion/30 bg-vermilion-soft px-3 py-2.5 text-xs leading-relaxed text-vermilion"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="login-email" className="block text-xs font-semibold text-ink">
            Email
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ban@example.com"
            className="w-full rounded-xl border border-paper-line bg-hanji/60 px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 focus:border-ink focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="login-password" className="block text-xs font-semibold text-ink">
            Mật khẩu
          </label>
          <div className="relative">
            <input
              id="login-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Nhập mật khẩu"
              className="w-full rounded-xl border border-paper-line bg-hanji/60 px-3.5 py-2.5 pr-10 text-sm text-ink placeholder:text-ink-muted/60 focus:border-ink focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              className="absolute inset-y-0 right-0 flex items-center px-3 text-ink-muted hover:text-ink"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={login.isPending}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-hanji transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {login.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {login.isPending ? 'Đang đăng nhập...' : 'Đăng nhập'}
        </button>

        {login.isPending && isSlow && (
          <p className="text-center text-xs leading-relaxed text-ink-muted">
            Máy chủ Render đang thức dậy sau khi ngủ, vui lòng đợi thêm chút nhé...
          </p>
        )}
      </form>
    </AuthLayout>
  );
}
