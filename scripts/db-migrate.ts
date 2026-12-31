// Brings the Neon database up to date: Better Auth's tables, generated from api/_auth.ts so
// they always match the config, then the app's own (db/app-schema.sql). Safe to re-run.
//   npm run db:migrate        (reads DATABASE_URL and friends from .env.local)

import { readFileSync } from 'node:fs';
import { getMigrations } from 'better-auth/db/migration';
import { auth } from '../api/_auth.js';
import { pool } from '../api/_db.js';

const plan = await getMigrations(auth.options);
if (plan.unsafeChanges.length) throw new Error(`Refusing unsafe auth migration:\n${plan.unsafeChanges.join('\n')}`);
const sql = await plan.compileMigrations();
if (sql.replace(/;/g, '').trim()) {
  console.log(`Auth tables:\n${sql}`);
  await plan.runMigrations();
} else {
  console.log('Auth tables: up to date');
}

await pool.query(readFileSync('db/app-schema.sql', 'utf8'));
console.log('App tables: up to date');
await pool.end();
