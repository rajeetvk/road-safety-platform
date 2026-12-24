import type { TokenResponse } from '@road-safety/contracts';
import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'road-safety.session';
const listeners = new Set<() => void>();
let cache: { raw: string | null; session: TokenResponse | null } = { raw: null, session: null };

function read(): TokenResponse | null {
  const raw = sessionStorage.getItem(STORAGE_KEY);
  if (raw !== cache.raw) {
    cache = { raw, session: raw ? (JSON.parse(raw) as TokenResponse) : null };
  }
  return cache.session;
}

/** Saves the session for this browser tab. Pass null to sign out. */
export function setSession(session: TokenResponse | null): void {
  if (session) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  else sessionStorage.removeItem(STORAGE_KEY);
  for (const notify of listeners) notify();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The signed-in session, null when signed out, undefined on the server. */
export function useSession(): TokenResponse | null | undefined {
  return useSyncExternalStore(subscribe, read, () => undefined);
}
