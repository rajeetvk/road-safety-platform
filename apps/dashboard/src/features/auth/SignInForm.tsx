'use client';

import { useActionState } from 'react';
import { signIn } from '@/lib/api-client';
import { errorMessage } from '@/lib/error-message';
import { setSession } from '@/lib/session';

interface FormState {
  /** React empties the form after a submit, so the username is put back. */
  username: string;
  error: string | null;
}

async function submit(_previous: FormState, form: FormData): Promise<FormState> {
  const username = form.get('username') as string;
  try {
    const session = await signIn({ username, password: form.get('password') as string });
    if (session.user.role !== 'OPERATOR') {
      return { username, error: 'This dashboard is for operators only.' };
    }
    setSession(session);
    return { username, error: null };
  } catch (error) {
    return { username, error: errorMessage(error) };
  }
}

const INPUT_CLASS = 'w-full rounded-md border border-line bg-raised px-3 py-2 text-ink';

export function SignInForm() {
  const [{ username, error }, action, isPending] = useActionState(submit, {
    username: '',
    error: null,
  });

  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <form action={action} className="w-full max-w-sm space-y-4 rounded-xl bg-surface p-6">
        <h1 className="text-xl font-semibold">Road Safety Control Room</h1>
        <label className="block space-y-1 text-sm text-muted">
          <span>Username</span>
          <input
            name="username"
            defaultValue={username}
            autoComplete="username"
            required
            className={INPUT_CLASS}
          />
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
