import type { Availability } from './types.js';

const DAY_NAMES = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const GROUPS: Record<string, number[]> = {
  weekends: [0, 6],
  weekend: [0, 6],
  weekdays: [1, 2, 3, 4, 5],
  everyday: [0, 1, 2, 3, 4, 5, 6],
  daily: [0, 1, 2, 3, 4, 5, 6],
};

function parseDays(text: string): number[] {
  const out = new Set<number>();
  for (const part of text.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)) {
    if (GROUPS[part]) GROUPS[part].forEach((d) => out.add(d));
    else if (part.includes('-')) {
      const [a, b] = part.split('-').map((p) => DAY_NAMES.indexOf(p.slice(0, 3)));
      if (a < 0 || b < 0) throw new Error(`Unknown days "${part}"`);
      for (let d = a; ; d = (d + 1) % 7) {
        out.add(d);
        if (d === b) break;
      }
    } else {
      const d = DAY_NAMES.indexOf(part.slice(0, 3));
      if (d < 0) throw new Error(`Unknown day "${part}"`);
      out.add(d);
    }
  }
  return [...out].sort();
}

/**
 * Parse availability like "weekends", "mon-fri 17-21; sat,sun", "evenings".
 * Rules are separated by ";". Hours are local, [from, to), 0–24.
 */
export function parseAvailability(text: string): Availability {
  return text.split(';').map((rule) => {
    const r = rule.trim().toLowerCase();
    if (r === 'evenings') return { days: GROUPS.weekdays, from: 17, to: 24 };
    const m = r.match(/^(.*?)(?:\s+(\d{1,2})-(\d{1,2}))?$/);
    if (!m) throw new Error(`Can't read availability "${rule}"`);
    return { days: parseDays(m[1]), from: m[2] ? Number(m[2]) : 0, to: m[3] ? Number(m[3]) : 24 };
  });
}
