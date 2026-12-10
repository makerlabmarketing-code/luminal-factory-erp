'use client';

import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { ButtonLoadingState } from '@/component/GlobalLoading';
import { LuminalLogo } from '@/component/LuminalLogo';
import { supabase } from '@/utils/supabase/client';
import {
  getPasswordRecoveryConfigurationError,
  PASSWORD_RECOVERY_RATE_LIMIT_MESSAGE,
  PASSWORD_RECOVERY_UNAVAILABLE_MESSAGE,
  sendPasswordRecoveryEmail,
} from '@/utils/auth/password-recovery';

const neutralMessage =
  'Nếu email tồn tại trong hệ thống, hướng dẫn đặt lại mật khẩu sẽ được gửi.';

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ message: string; tone: 'error' | 'success' } | null>(
    null
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    const configurationError = getPasswordRecoveryConfigurationError();
    if (configurationError) {
      setFeedback({ message: configurationError, tone: 'error' });
      setSubmitting(false);
      return;
    }

    const outcome = await sendPasswordRecoveryEmail(supabase.auth, email);

    if (outcome.ok) {
      setFeedback({ message: neutralMessage, tone: 'success' });
    } else {
      setFeedback({
        message:
          outcome.reason === 'rate_limited'
            ? PASSWORD_RECOVERY_RATE_LIMIT_MESSAGE
            : PASSWORD_RECOVERY_UNAVAILABLE_MESSAGE,
        tone: 'error',
      });
    }
    setSubmitting(false);
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 p-4 font-sans text-white">
      <form
        onSubmit={handleSubmit}
        className="admin-card luminal-brand-rim w-full max-w-sm space-y-5 p-6 sm:p-8"
      >
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <LuminalLogo size={64} />
          </div>
          <h1 className="text-xl font-bold tracking-tight">Quên mật khẩu</h1>
          <p className="text-xs text-slate-400">Nhập email để nhận hướng dẫn đặt lại mật khẩu.</p>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-300" htmlFor="reset-email">
            Email
          </label>
          <input
            id="reset-email"
            type="email"
            className="admin-field"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={submitting}
            autoComplete="email"
            required
          />
        </div>

        {feedback && (
          <p
            role={feedback.tone === 'error' ? 'alert' : 'status'}
            aria-live="polite"
            className={`text-[11px] text-center font-bold ${
              feedback.tone === 'error' ? 'text-red-400' : 'text-emerald-400'
            }`}
          >
            {feedback.message}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="admin-button-primary w-full"
        >
          <ButtonLoadingState loading={submitting} loadingText="Đang gửi..." idleText="Gửi hướng dẫn" />
        </button>

        <Link href="/login" className="block text-center text-xs text-slate-400 hover:text-slate-100">
          Quay lại đăng nhập
        </Link>
      </form>
    </main>
  );
}
