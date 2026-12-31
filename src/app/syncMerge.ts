// Merging a device's setup with the account's copy on the server. Three-way, per item:
// anything this device added, changed or deleted since it last synced (`base`) wins;
// everything else follows the server. So two devices editing different things both keep
// their edits, and a delete on one device isn't undone by the other.

import type { AppState } from './store.js';

interface Item { id: string }

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function merge3<T extends Item>(base: T[], local: T[], server: T[]): T[] {
  const B = new Map(base.map((x) => [x.id, x]));
  const L = new Map(local.map((x) => [x.id, x]));
  const S = new Map(server.map((x) => [x.id, x]));
  // Keep this device's order, then anything new from the server.
  const ids = [...new Set([...local.map((x) => x.id), ...server.map((x) => x.id)])];
  const out: T[] = [];
  for (const id of ids) {
    const l = L.get(id);
    const pick = same(B.get(id), l) ? S.get(id) : l;
    if (pick) out.push(pick);
  }
  return out;
}

export const EMPTY_STATE: AppState = { v: 1, spots: [], activities: [] };

/** `base` is what this device last got from (or gave to) the server; empty if it never synced. */
export function mergeStates(base: AppState, local: AppState, server: AppState): AppState {
  const spots = merge3(base.spots, local.spots, server.spots);
  const ids = new Set(spots.map((s) => s.id));
  // An activity can't outlive its spot (deleted on the other device).
  const activities = merge3(base.activities, local.activities, server.activities).filter((a) => ids.has(a.spotId));
  return { v: 1, spots, activities };
}

const MAX_BYTES = 200_000;

/** Shape check for state arriving at the API (it's only ever stored and handed back). */
export function isAppState(x: unknown): x is AppState {
  if (!x || typeof x !== 'object') return false;
  const s = x as Partial<AppState>;
  const items = (a: unknown) => Array.isArray(a) && a.length <= 200 && a.every((i) => i && typeof i === 'object' && typeof (i as Item).id === 'string');
  return s.v === 1 && items(s.spots) && items(s.activities) && JSON.stringify(x).length <= MAX_BYTES;
}
