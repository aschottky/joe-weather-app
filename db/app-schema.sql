-- Joe Weather's own tables. Better Auth's (user, session, account, verification,
-- rateLimit) come from its config via scripts/db-migrate.ts. Safe to re-run.

-- Each account's setup (spots + activities), synced between devices. `version` goes up
-- by one on every save so a device writing from a stale copy is refused and merges first.
create table if not exists app_state (
  user_id text primary key references "user" (id) on delete cascade,
  state jsonb not null,
  version integer not null default 1,
  updated_at timestamptz not null default now()
);
