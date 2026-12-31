// One small Postgres pool per function instance, on Neon's pooled connection string.

import pg from 'pg';

// bigint columns (Better Auth's rate-limit timestamps) as numbers, not strings. Safe below 2^53.
pg.types.setTypeParser(20, Number);

export const pool = new pg.Pool({
  // Neon's URLs say sslmode=require, which pg already treats as verify-full; say so.
  connectionString: process.env.DATABASE_URL?.replace('sslmode=require', 'sslmode=verify-full'),
  max: 3,
  idleTimeoutMillis: 10_000,
});
