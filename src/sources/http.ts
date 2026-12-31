// Shared fetch helpers for the (server-side) data adapters.

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

/** NWS asks every client to identify itself with contact info: JOE_CONTACT, else the site's URL. */
const contact = process.env.JOE_CONTACT
  ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'dev build');
export const USER_AGENT = `JoeWeather/0.1 (${contact})`;

export class HttpError extends Error {
  constructor(public status: number, public url: string) {
    super(`HTTP ${status} for ${url}`);
  }
}

interface FetchOpts { headers?: Record<string, string>; timeoutMs?: number; retries?: number }

async function request(url: string, { headers = {}, timeoutMs = 20000, retries = 2 }: FetchOpts = {}): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT, Accept: 'application/json, text/plain, */*', ...headers },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (res.ok) return res;
      if (attempt < retries && (res.status === 429 || res.status >= 500)) {
        await new Promise((r) => setTimeout(r, res.status === 429 ? 5000 : 1000 * (attempt + 1)));
        continue;
      }
      throw new HttpError(res.status, url);
    } catch (err) {
      if (err instanceof HttpError || attempt >= retries) throw err;
      await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
    }
  }
}

export async function getJson<T>(url: string, opts?: FetchOpts & { hedgeAfterMs?: number }): Promise<T> {
  if (opts?.hedgeAfterMs) return hedgedJson<T>(url, opts.hedgeAfterMs, opts);
  return (await request(url, opts)).json() as Promise<T>;
}

/**
 * For calls a page can't do without (the weather): if the first request hasn't answered after
 * `hedgeAfterMs`, send an identical second one; the first full answer wins and the other is
 * cancelled. Open-Meteo's free API is sometimes slow from shared serverless IPs (a request can
 * take 20 s while the next takes 2), and hedging beats waiting out a timeout and retrying.
 */
async function hedgedJson<T>(url: string, hedgeAfterMs: number, { headers = {}, timeoutMs = 20000 }: FetchOpts): Promise<T> {
  const ctrls: AbortController[] = [];
  const timers: ReturnType<typeof setTimeout>[] = [];
  const go = async (): Promise<T> => {
    const ctrl = new AbortController();
    ctrls.push(ctrl);
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json, text/plain, */*', ...headers },
      signal: ctrl.signal,
    });
    if (!res.ok) throw new HttpError(res.status, url);
    return (await res.json()) as T;
  };
  const second = new Promise<T>((resolve, reject) => timers.push(setTimeout(() => go().then(resolve, reject), hedgeAfterMs)));
  const timeout = new Promise<never>((_, reject) => timers.push(setTimeout(() => reject(new Error('The operation was aborted due to timeout')), timeoutMs)));
  try {
    return await Promise.race([Promise.any([go(), second]), timeout]);
  } catch (err) {
    throw err instanceof AggregateError ? err.errors[0] : err;
  } finally {
    timers.forEach(clearTimeout);
    ctrls.forEach((c) => c.abort());
  }
}

export async function getText(url: string, opts?: FetchOpts): Promise<string> {
  return (await request(url, opts)).text();
}

const memo = new Map<string, { at: number; value: unknown }>();
const CACHE_DIR = process.env.JOE_CACHE_DIR ?? (process.env.VERCEL ? '/tmp/joe-cache' : '.cache');

/**
 * Memoise slow-changing lookups (station lists) in memory and, when the
 * filesystem allows it, on disk. Serverless read-only disks just skip the file.
 */
export async function cached<T>(key: string, ttlSeconds: number, load: () => Promise<T>): Promise<T> {
  const now = Date.now() / 1000;
  const hit = memo.get(key);
  if (hit && now - hit.at < ttlSeconds) return hit.value as T;

  const file = join(CACHE_DIR, `${key}.json`);
  try {
    const disk = JSON.parse(await readFile(file, 'utf8')) as { at: number; value: T };
    if (now - disk.at < ttlSeconds) {
      memo.set(key, disk);
      return disk.value;
    }
  } catch { /* no cache yet */ }

  const value = await load();
  memo.set(key, { at: now, value });
  try {
    await mkdir(CACHE_DIR, { recursive: true });
    await writeFile(file, JSON.stringify({ at: now, value }));
  } catch { /* read-only filesystem */ }
  return value;
}

export const qs = (params: Record<string, string | number | undefined>) =>
  Object.entries(params)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
    .join('&');
