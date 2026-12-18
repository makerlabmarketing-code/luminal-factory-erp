'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { ButtonLoadingState } from '@/component/GlobalLoading';
import { LuminalLogo } from '@/component/LuminalLogo';
import { supabase } from '@/utils/supabase/client';
import { NO_WORKSPACE_PATH, validateNewPassword } from '@/utils/auth/flow';
import {
  cleanUpdatePasswordUrl,
  resolveUpdatePasswordViewState,
  type RecoverySessionStatus,
  type UpdatePasswordUrlState,
} from '@/utils/auth/update-password-state';

interface UpdatePasswordFormProps {
  initialUrlState?: UpdatePasswordUrlState;
}

export default function UpdatePasswordForm({ initialUrlState = {} }: UpdatePasswordFormProps) {
  const router = useRouter();
  const initialError = initialUrlState.error;
  const initialErrorCode = initialUrlState.errorCode;
  const mode = initialUrlState.mode === 'invite' ? 'invite' : 'recovery';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [sessionStatus, setSessionStatus] = useState<RecoverySessionStatus>('checking');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const viewState = resolveUpdatePasswordViewState(
    { error: initialError, errorCode: initialErrorCode, mode },
    sessionStatus
  );

  useEffect(() => {
    let isMounted = true;

    async function checkSession() {
      const initialViewState = resolveUpdatePasswordViewState(
        { error: initialError, errorCode: initialErrorCode, mode },
        'checking'
      );
      if (initialViewState.shouldCleanUrl) {
        window.history.replaceState(null, '', cleanUpdatePasswordUrl(mode));
      }

      if (initialViewState.status === 'invalid') {
        setSessionStatus('invalid');
        return;
      }

      const { data, error: userError } = await supabase.auth.getUser();
      if (!isMounted) return;

      if (userError || !data.user) {
        setSessionStatus('invalid');
        return;
      }

      setSessionStatus('valid');
    }

    checkSession();

    return () => {
      isMounted = false;
    };
  }, [initialError, initialErrorCode, mode]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    const validation = validateNewPassword(password, confirmPassword);
    if (!validation.ok) {
      setError(validation.message || 'Mật khẩu chưa hợp lệ.');
      return;
    }

    setSaving(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });

    if (updateError) {
      setError('Không thể đặt mật khẩu. Vui lòng dùng lại link trong email.');
      setSaving(false);
      return;
    }

    setPassword('');
    setConfirmPassword('');
    setSuccess('Đặt mật khẩu thành công.');
    setSaving(false);

    window.setTimeout(async () => {
      try {
        const response = await fetch('/api/auth/workspaces', {
          method: 'POST',
          headers: { Accept: 'application/json' },
          credentials: 'include',
          cache: 'no-store',
        });
        const payload = (await response.json().catch(() => ({}))) as { redirectPath?: string };
        router.replace(payload.redirectPath || NO_WORKSPACE_PATH);
        router.refresh();
      } catch (_error) {
        router.replace(NO_WORKSPACE_PATH);
      }
    }, 700);
  };

  const disabled = saving;

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 p-4 font-sans text-white">
      <section className="admin-card luminal-brand-rim w-full max-w-sm space-y-5 p-6 sm:p-8">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <LuminalLogo size={64} />
          </div>
          <h1 className="text-xl font-bold tracking-tight">
            {mode === 'invite' ? 'Đặt mật khẩu lần đầu' : 'Đặt mật khẩu'}
          </h1>
          {viewState.status === 'valid' && (
            <p className="text-xs text-slate-400">Mật khẩu cần có ít nhất 8 ký tự.</p>
          )}
        </div>

        {viewState.status === 'checking' && (
          <p role="status" className="text-xs text-slate-400 text-center">Đang kiểm tra phiên đặt mật khẩu.</p>
        )}

        {viewState.status === 'invalid' && (
          <div className="space-y-3">
            <p role="alert" className="text-xs text-red-400 text-center font-semibold">
              {viewState.message}
            </p>
            <Link
              href={viewState.resendHref}
              className="admin-button-primary w-full"
            >
              {mode === 'invite' ? 'Quay lại đăng nhập' : 'Gửi lại hướng dẫn'}
            </Link>
            {mode === 'recovery' && (
              <Link
                href={viewState.loginHref}
                className="block text-center text-xs text-slate-400 hover:text-slate-100"
              >
                Quay lại đăng nhập
              </Link>
            )}
          </div>
        )}

        {viewState.showForm && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-300" htmlFor="new-password">
                Mật khẩu mới
              </label>
              <div className="relative">
                <input
                  id="new-password"
                  type={showPassword ? 'text' : 'password'}
                  className="admin-field pr-10"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  disabled={disabled}
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-2 text-slate-400 hover:text-slate-100"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-300" htmlFor="confirm-password">
                Nhập lại mật khẩu
              </label>
              <input
                id="confirm-password"
                type={showPassword ? 'text' : 'password'}
                className="admin-field"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                disabled={disabled}
                autoComplete="new-password"
                required
              />
            </div>

            {error && <p role="alert" className="text-xs text-red-400 text-center font-semibold">{error}</p>}
            {success && <p role="status" className="text-xs text-emerald-400 text-center font-semibold">{success}</p>}

            <button
              type="submit"
              disabled={disabled}
              className="admin-button-primary w-full"
            >
              <ButtonLoadingState loading={saving} loadingText="Đang lưu..." idleText="Lưu mật khẩu" />
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
