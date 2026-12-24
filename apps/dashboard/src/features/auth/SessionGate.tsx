'use client';

import { Dashboard } from '@/features/overview/Dashboard';
import { useSession } from '@/lib/session';
import { SignInForm } from './SignInForm';

/** Shows the sign-in form until an operator has signed in. */
export function SessionGate() {
  const session = useSession();
  if (session === undefined) return null;
  return session ? <Dashboard session={session} /> : <SignInForm />;
}
