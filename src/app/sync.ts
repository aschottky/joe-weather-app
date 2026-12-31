// Keeps this device's setup in step with the signed-in account (api/state.ts). Still
// local-first: the app only ever reads the local store. Sync pulls the account's copy when
// you sign in or come back to the app, and pushes your edits a moment after you make them.
// When two devices collide, syncMerge.ts merges per item.

import { useEffect, useSyncExternalStore } from 'react';
import { useSession } from './auth.js';
import { applyRemote, getState, onLocalEdit, type AppState } from './store.js';
import { EMPTY_STATE, mergeStates } from './syncMerge.js';

/** What this device last agreed with the server on, per account. Kept across sign-out. */
interface Meta { user: string; version: number; base: AppState }
interface Remote { state: AppState | null; version: number }

/** Accounts are live once sign-in emails can go out (VITE_ACCOUNTS=on); always in dev. */
export const ACCOUNTS_ON = import.meta.env.DEV || import.meta.env.VITE_ACCOUNTS === 'on';

const META_KEY = 'joe.sync';
const PUSH_DELAY_MS = 800;

// ---- status, for the account card ----

export type SyncStatus = 'off' | 'syncing' | 'synced' | 'offline' | 'error';
let snapshot: { status: SyncStatus; at: number | null } = { status: 'off', at: null };
const statusListeners = new Set<() => void>();
function setStatus(status: SyncStatus) {
  snapshot = { status, at: status === 'synced' ? Date.now() : snapshot.at };
  statusListeners.forEach((l) => l());
}
export const useSyncStatus = () =>
  useSyncExternalStore((l) => (statusListeners.add(l), () => statusListeners.delete(l)), () => snapshot);

// ---- plumbing ----

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function readMeta(): Meta | null {
  try {
    return JSON.parse(localStorage.getItem(META_KEY) ?? 'null') as Meta | null;
  } catch {
    return null;
  }
}
function writeMeta(meta: Meta) {
  try {
    localStorage.setItem(META_KEY, JSON.stringify(meta));
  } catch { /* private mode: we'll just merge from scratch next time */ }
}

class SignedOut extends Error {}

async function call(method: 'GET' | 'PUT', body?: unknown): Promise<Response> {
  const res = await fetch('/api/state', {
    method,
    credentials: 'same-origin',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401) throw new SignedOut();
  if (!res.ok && res.status !== 409) throw new Error(`Sync failed (${res.status})`);
  return res;
}

// One sync step at a time.
let queue: Promise<unknown> = Promise.resolve();
const serial = (step: () => Promise<void>) => (queue = queue.catch(() => undefined).then(step));

// ---- the two operations ----

/** Merge this device with the account's copy; save the result if the server lacks any of it. */
async function reconcile(user: string, remote: Remote, attempt = 0): Promise<void> {
  const meta = readMeta();
  const local = getState();
  const server = remote.state ?? EMPTY_STATE;
  // Last synced with a different account on this device: this account's copy wins outright.
  const merged = meta && meta.user !== user ? server : mergeStates(meta?.base ?? EMPTY_STATE, local, server);
  if (!same(merged, local)) applyRemote(merged);
  if (remote.state && same(merged, server)) {
    writeMeta({ user, version: remote.version, base: merged });
    return setStatus('synced');
  }
  const res = await call('PUT', { state: merged, baseVersion: remote.version });
  if (res.status === 409) {
    if (attempt >= 3) throw new Error('Sync kept colliding');
    return reconcile(user, (await res.json()) as Remote, attempt + 1);
  }
  const { version } = (await res.json()) as { version: number };
  writeMeta({ user, version, base: merged });
  setStatus('synced');
}

async function pull(user: string) {
  setStatus('syncing');
  const res = await call('GET');
  await reconcile(user, (await res.json()) as Remote);
}

async function push(user: string) {
  const meta = readMeta();
  if (!meta || meta.user !== user) return pull(user);
  const local = getState();
  if (same(local, meta.base)) return;
  setStatus('syncing');
  const res = await call('PUT', { state: local, baseVersion: meta.version });
  if (res.status === 409) return reconcile(user, (await res.json()) as Remote);
  const { version } = (await res.json()) as { version: number };
  writeMeta({ user, version, base: local });
  setStatus('synced');
}

/** Start syncing for a signed-in user; returns the stop function. */
export function startSync(user: string): () => void {
  const run = (step: () => Promise<void>) =>
    serial(step).catch((err) => setStatus(err instanceof SignedOut ? 'off' : navigator.onLine ? 'error' : 'offline'));
  let timer: ReturnType<typeof setTimeout> | undefined;

  run(() => pull(user));
  const stopEdits = onLocalEdit(() => {
    clearTimeout(timer);
    timer = setTimeout(() => run(() => push(user)), PUSH_DELAY_MS);
  });
  const refresh = () => {
    if (document.visibilityState === 'visible') run(() => pull(user));
  };
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('online', refresh);

  return () => {
    stopEdits();
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', refresh);
    window.removeEventListener('online', refresh);
    setStatus('off');
  };
}

/** Mount once at the app root (when ACCOUNTS_ON): syncs whenever someone is signed in. */
export function AccountSync() {
  const { data } = useSession();
  const user = data?.user.id;
  useEffect(() => (user ? startSync(user) : undefined), [user]);
  return null;
}
