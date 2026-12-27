import { AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout';
import { useAuth } from '../hooks/useAuth';

export function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    if (!register.isPending) {
      setIsSlow(false);
      return;
    }
    const timer = window.setTimeout(() => setIsSlow(true), 2500);
    return () => window.clearTimeout(timer);
  }, [register.isPending]);

  if (user) {
    return <Navigate to="/" replace />;
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const trimmedName = displayName.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      setFormError('Vui lòng nhập tên hiển thị.');
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setFormError('Vui lòng nhập địa chỉ email hợp lệ.');
      return;
    }
    if (password.length < 8 || password.length > 72) {
      setFormError('Mật khẩu cần từ 8 đến 72 ký tự.');
      return;
    }
    if (password !== confirmPassword) {
      setFormError('Mật khẩu nhập lại không khớp.');
      return;
    }

    register.mutate(
      { displayName: trimmedName, email: trimmedEmail, password },
      {
        onSuccess: () => {
          navigate('/', { replace: true });
        },
        onError: (err) => {
          setFormError(err instanceof Error ? err.message : 'Đăng ký thất bại.');
        },
      },
    );
  }

  return (
    <AuthLayout
      title="Tạo tài khoản"
      subtitle="Lưu trữ riêng bộ từ tiếng Hàn và tiếng Nhật của bạn."
      footer={
        <>
          Đã có tài khoản?{' '}
          <Link to="/login" className="font-semibold text-ink underline underline-offset-4">
            Đăng nhập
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
          <label htmlFor="register-name" className="block text-xs font-semibold text-ink">
            Tên hiển thị
          </label>
          <input
            id="register-name"
            name="displayName"
            type="text"
            autoComplete="name"
            maxLength={100}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Ví dụ: Lan"
            className="w-full rounded-xl border border-paper-line bg-hanji/60 px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 focus:border-ink focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="register-email" className="block text-xs font-semibold text-ink">
            Email
          </label>
          <input
            id="register-email"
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
          <label htmlFor="register-password" className="block text-xs font-semibold text-ink">
            Mật khẩu (tối thiểu 8 ký tự)
          </label>
          <div className="relative">
            <input
              id="register-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Ít nhất 8 ký tự"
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

        <div className="space-y-1.5">
          <label htmlFor="register-confirm" className="block text-xs font-semibold text-ink">
            Nhập lại mật khẩu
          </label>
          <input
            id="register-confirm"
            name="confirmPassword"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Nhập lại mật khẩu"
            className="w-full rounded-xl border border-paper-line bg-hanji/60 px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 focus:border-ink focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={register.isPending}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-hanji transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {register.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {register.isPending ? 'Đang tạo tài khoản...' : 'Đăng ký'}
        </button>

        {register.isPending && isSlow && (
          <p className="text-center text-xs leading-relaxed text-ink-muted">
            Máy chủ Render đang thức dậy sau khi ngủ, vui lòng đợi thêm chút nhé...
          </p>
        )}
      </form>
    </AuthLayout>
  );
}
