'use client';

import { useActionState } from 'react';
import { signIn } from '@/lib/api-client';
import { errorMessage } from '@/lib/error-message';
import { setSession } from '@/lib/session';

async function submit(_previous: string | null, form: FormData): Promise<string | null> {
  try {
    const session = await signIn({
      username: form.get('username') as string,
      password: form.get('password') as string,
    });
    if (session.user.role !== 'OPERATOR') return 'This dashboard is for operators only.';
    setSession(session);
    return null;
  } catch (error) {
    return errorMessage(error);
  }
}

const INPUT_CLASS = 'w-full rounded-md border border-line bg-raised px-3 py-2 text-ink';

export function SignInForm() {
  const [error, action, isPending] = useActionState(submit, null);

  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <form action={action} className="w-full max-w-sm space-y-4 rounded-xl bg-surface p-6">
        <h1 className="text-xl font-semibold">Road Safety Control Room</h1>
        <label className="block space-y-1 text-sm text-muted">
          <span>Username</span>
          <input name="username" autoComplete="username" required className={INPUT_CLASS} />
        </label>
        <label className="block space-y-1 text-sm text-muted">
          <span>Password</span>
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className={INPUT_CLASS}
          />
        </label>
        {error && (
          <p role="alert" className="text-sm">
            <span aria-hidden className="mr-1 text-critical">
              ●
            </span>
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={isPending}
          className="w-full rounded-md bg-accent px-3 py-2 font-medium text-page disabled:opacity-60"
        >
          {isPending ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </main>
  );
}
