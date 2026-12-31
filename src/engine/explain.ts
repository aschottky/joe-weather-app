// "Why" chips for a window: the factors that helped most and hurt most.

import { FACTORS, type Ctx } from './factors.js';
import { clock } from './time.js';
import type { Chip, FactorKey, FactorSpec, HourScore, Profile, Window } from './types.js';
import { SHARED_VETO_ALERTS } from './alerts.js';

/** Factors that are only worth mentioning when they're a problem. */
const QUIET_WHEN_GOOD = new Set<FactorKey>([
  'precip', 'precipProb', 'rain', 'lightning', 'gust', 'gustSpreadKt', 'dewSpread', 'jetWind',
  'visibility', 'uv', 'aqi', 'humidity', 'feels', 'dewpoint',
]);

const GOOD = 0.95;
const BAD = 0.7;

export function explain(
  ctx: Ctx, specs: FactorSpec[], hours: HourScore[], peak: number[], win: Window, profile: Profile,
  applies: boolean[] = specs.map(() => true),
): Chip[] {
  const mid = peak[Math.floor(peak.length / 2)];
  const stats = specs.map((spec, k) => {
    const ss = peak.filter((i) => hours[i].factors[k].value !== null).map((i) => hours[i].factors[k].s!);
    const s = ss.length ? ss.reduce((a, b) => a + b, 0) / ss.length : null;
    // Describe the worst hour for problems and the best hour for strengths.
    const sAt = (i: number) => (hours[i].factors[k].value === null ? null : hours[i].factors[k].s);
    const at = s !== null && s < BAD
      ? peak.reduce((w, i) => ((sAt(i) ?? 1) < (sAt(w) ?? 1) ? i : w), mid)
      : peak.reduce((b, i) => ((sAt(i) ?? 0) > (sAt(b) ?? 0) ? i : b), mid);
    return { spec, s, value: hours[at].factors[k].value, at };
  });

  const chips: Chip[] = [];
  const veto = hours[mid].veto;
  if (veto) {
    chips.push({ key: 'alert', text: veto, tone: 'bad' });
    if (win.score === 0) return chips;
  }

  const good = stats
    .filter((x) => x.s !== null && x.s >= GOOD && x.value !== null && !QUIET_WHEN_GOOD.has(x.spec.key))
    .sort((a, b) => b.spec.weight - a.spec.weight)
    .slice(0, 3);
  const bad = stats
    .filter((x) => x.s !== null && x.s < BAD && x.value !== null)
    .sort((a, b) => (1 - b.s!) * b.spec.weight - (1 - a.s!) * a.spec.weight)
    .slice(0, 2);

  for (const x of good) chips.push({ key: x.spec.key, text: FACTORS[x.spec.key].describe(x.value!, ctx, x.at), tone: 'good' });
  for (const x of bad) {
    const text = FACTORS[x.spec.key].describe(x.value!, ctx, x.at);
    if (text === veto) continue;
    const when = x.at === mid ? '' : ` at ${clock(hours[x.at].t, ctx.bundle.tz)}`;
    chips.push({ key: x.spec.key, text: text + when, tone: 'bad' });
  }
  // Heavily weighted factors with no data this far out (e.g. river flow past its forecast).
  const totalWeight = specs.reduce((a, s, k) => a + (applies[k] ? s.weight : 0), 0);
  for (const [k, x] of stats.entries()) {
    if (applies[k] && x.s === null && x.spec.weight / totalWeight >= 0.2) {
      chips.push({ key: x.spec.key, text: `${FACTORS[x.spec.key].label} unknown this far out`, tone: 'caution' });
    }
  }

  const vetoes = new Set([...SHARED_VETO_ALERTS, ...(profile.vetoAlerts ?? [])]);
  for (const a of ctx.bundle.alerts ?? []) {
    if (a.onset < win.end && a.ends > win.start && !vetoes.has(a.event)) chips.push({ key: 'alert', text: a.event, tone: 'caution' });
  }
  return chips;
}
