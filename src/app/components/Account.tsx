// Settings' account card: sign in with an emailed code, then see what's syncing.

import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { deleteAccount, sendCode, signInWithCode, signOut, useSession } from '../auth.js';
import { useSyncStatus } from '../sync.js';

export function AccountCard() {
  const { data, isPending } = useSession();
  if (isPending) {
    return (
      <section className="card">
        <h3>Your account</h3>
        <p className="small muted" style={{ marginBottom: 0 }}>Checking…</p>
      </section>
    );
  }
  if (!data?.user) return <SignIn />;
  return (
    <section className="card stack" style={{ gap: 12 }}>
      <div className="spread">
        <h3>Your account</h3>
        <SyncBadge />
      </div>
      <p className="small" style={{ margin: 0, lineHeight: 1.55 }}>
        Signed in as <strong>{data.user.email}</strong>. Your activities and spots follow you to any device you sign in on.
      </p>
      <div className="row">
        <button className="btn btn-outline btn-sm" onClick={() => signOut()}>Sign out</button>
        <DeleteAccount />
      </div>
    </section>
  );
}

function DeleteAccount() {
  const [error, setError] = useState<string | null>(null);
  const remove = async () => {
    if (!confirm('Delete your Joe Weather account? Your email and the synced copy of your activities are deleted. This device keeps its own copy.')) return;
    setError(null);
    try {
      await deleteAccount();
    } catch (err) {
      setError((err as Error).message);
    }
  };
  return (
    <>
      <button className="btn btn-danger btn-sm" onClick={remove}>Delete my account</button>
      {error && <p className="small signin-error" role="alert" style={{ flexBasis: '100%' }}>{error}</p>}
    </>
  );
}

const SYNC_TEXT = {
  off: '',
  syncing: 'Syncing…',
  synced: 'Synced',
  offline: 'Offline: will sync when you’re back',
  error: 'Couldn’t sync. Trying again soon',
} as const;

function SyncBadge() {
  const { status } = useSyncStatus();
  if (status === 'off') return null;
  return <span className={`sync-badge sync-${status}`} role="status">{SYNC_TEXT[status]}</span>;
}

function SignIn() {
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (e: FormEvent, action: () => Promise<void>) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card stack" style={{ gap: 12 }} aria-labelledby="signin-h">
      <h3 id="signin-h">Sync across your devices</h3>
      <p className="small muted" style={{ margin: 0, lineHeight: 1.55 }}>
        Sign in with your email and your activities follow you from phone to laptop. No password: Joe emails you a code.{' '}
        <Link to="/privacy">How your data is handled</Link>.
      </p>

      {step === 'email' ? (
        <form className="signin-form" onSubmit={(e) => run(e, async () => { await sendCode(email.trim()); setStep('code'); })}>
          <label className="stack" style={{ gap: 6 }}>
            <span className="tiny muted">Email</span>
            <input className="text-input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </label>
          <button className="btn btn-primary btn-sm" disabled={busy || !email.includes('@')}>{busy ? 'Sending…' : 'Email me a code'}</button>
        </form>
      ) : (
        <form className="signin-form" onSubmit={(e) => run(e, () => signInWithCode(email.trim(), code))}>
          <label className="stack" style={{ gap: 6 }}>
            <span className="tiny muted">The 6-digit code sent to {email.trim()}</span>
            <input
              className="text-input code-input"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              autoFocus
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            />
          </label>
          <button className="btn btn-primary btn-sm" disabled={busy || code.length !== 6}>{busy ? 'Signing in…' : 'Sign in'}</button>
          <button type="button" className="link-muted" onClick={() => { setStep('email'); setCode(''); setError(null); }}>
            Use a different email
          </button>
        </form>
      )}
      {error && <p className="small signin-error" role="alert">{error}</p>}
    </section>
  );
}
