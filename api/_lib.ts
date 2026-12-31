// Shared helpers for the API routes (files starting with _ aren't routes on Vercel).

export function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers },
  });
}

const STATION_ID = /^[A-Za-z0-9:_-]{1,32}$/;

/** A station id from the query string, or undefined if missing or malformed. */
export const stationParam = (q: URLSearchParams, key: string) => {
  const v = q.get(key);
  return v && STATION_ID.test(v) ? v : undefined;
};

export const numParam = (q: URLSearchParams, key: string) => {
  const v = q.get(key);
  if (v === null || v === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
};
