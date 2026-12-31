// The signed-in user's setup (spots + activities), for syncing between devices.
//   GET → { state, version }   (state is null before the first save)
//   PUT { state, baseVersion } → { version }, or 409 { state, version } if another device
//   saved first; the client merges (src/app/syncMerge.ts) and tries again.

import { isAppState } from '../src/app/syncMerge.js';
import { auth } from './_auth.js';
import { pool } from './_db.js';
import { json } from './_lib.js';

const PRIVATE = { 'Cache-Control': 'private, no-store' };

async function userId(request: Request): Promise<string | null> {
  const session = await auth.api.getSession({ headers: request.headers });
  return session?.user.id ?? null;
}

async function current(user: string) {
  const { rows } = await pool.query('select state, version from app_state where user_id = $1', [user]);
  return { state: rows[0]?.state ?? null, version: rows[0]?.version ?? 0 };
}

export async function GET(request: Request) {
  const user = await userId(request);
  if (!user) return json({ error: 'Sign in first' }, 401, PRIVATE);
  return json(await current(user), 200, PRIVATE);
}

export async function PUT(request: Request) {
  const user = await userId(request);
  if (!user) return json({ error: 'Sign in first' }, 401, PRIVATE);
  const body = (await request.json().catch(() => null)) as { state?: unknown; baseVersion?: unknown } | null;
  if (!body || !isAppState(body.state) || !Number.isInteger(body.baseVersion)) return json({ error: 'Bad request' }, 400, PRIVATE);

  const base = body.baseVersion as number;
  const { rows } =
    base === 0
      ? await pool.query(
          `insert into app_state (user_id, state, version) values ($1, $2, 1)
           on conflict (user_id) do nothing returning version`,
          [user, body.state],
        )
      : await pool.query(
          `update app_state set state = $2, version = version + 1, updated_at = now()
           where user_id = $1 and version = $3 returning version`,
          [user, body.state, base],
        );
  if (!rows.length) return json(await current(user), 409, PRIVATE);
  return json({ version: rows[0].version }, 200, PRIVATE);
}
