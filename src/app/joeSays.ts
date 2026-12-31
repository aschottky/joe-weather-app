// Joe's call on the home hero: template copy from the best upcoming window
// (the AI "Joe's take" comes in M5). Shape follows the handoff:
// headline, an amber highlight (when), and the rest of the sentence.

import { clock, dayName, type DayResult } from '../engine/index.js';
import { nounFor, tierFor, type TierKey } from './art.js';
import type { ScoredActivity } from './forecast.js';

export interface Pick { item: ScoredActivity; day: DayResult }

export interface JoeCall {
  headline: string;
  highlight: string;
  rest: string;
  score: number | null;
  tier: TierKey | null;
}

const LONG_DAY = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' });

/** "Today", "Tomorrow", "Sunday" within the week, else "Sat, Oct 3". */
export function relativeDay(date: string, tz: string, now = Date.now() / 1000): string {
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: tz });
  const today = fmt.format(new Date(now * 1000));
  if (date === today) return 'Today';
  if (date === fmt.format(new Date((now + 86400) * 1000))) return 'Tomorrow';
  const days = (Date.parse(`${date}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 86400000;
  return days > 0 && days < 7 ? LONG_DAY.format(new Date(`${date}T12:00:00Z`)) : dayName(date);
}

/** "7–11am", "11am–2pm". */
export function windowText(day: DayResult, tz: string): string {
  const w = day.window;
  if (!w || !day.score) return '';
  const a = clock(w.start, tz);
  const b = clock(w.end, tz);
  const sameHalf = a.slice(-2) === b.slice(-2);
  return sameHalf ? `${a.slice(0, -2)}–${b}` : `${a}–${b}`;
}

/** "Mon, Oct 5 · 3–7pm" for cards. */
export const cardWhen = (day: DayResult, tz: string) => [dayName(day.date), windowText(day, tz)].filter(Boolean).join(' · ');

/** Best scored day across the given activities (soonest wins a tie). */
export function bestPick(items: ScoredActivity[]): Pick | null {
  let best: Pick | null = null;
  for (const item of items) {
    for (const day of item.result?.days ?? []) {
      if (day.score === null) continue;
      if (!best || day.score > best.day.score! || (day.score === best.day.score && day.date < best.day.date)) best = { item, day };
    }
  }
  return best;
}

export function joeCall(pick: Pick | null, now = Date.now() / 1000): JoeCall {
  if (!pick) return { headline: 'Checking the skies for you…', highlight: '', rest: '', score: null, tier: null };
  const { item, day } = pick;
  const tz = item.forecast?.bundle?.tz ?? 'UTC';
  const when = [relativeDay(day.date, tz, now), windowText(day, tz)].filter(Boolean).join(', ');
  const noun = nounFor(item.profile.id);
  const spot = item.spot.name;
  const tier = tierFor(day.score!);
  const base = { score: day.score, tier: tier.key };
  switch (tier.key) {
    case 'send-it':
      return { ...base, headline: 'Clear your calendar.', highlight: when, rest: `is the best ${noun} at ${spot} in the next two weeks.` };
    case 'solid':
      return { ...base, headline: 'Good one coming.', highlight: when, rest: `is the best ${noun} at ${spot} in the next two weeks.` };
    case 'meh':
      return { ...base, headline: 'Slim pickings.', highlight: when, rest: `is the best ${noun} window at ${spot}, and it’s only so-so.` };
    default:
      return { ...base, headline: 'Rough stretch.', highlight: '', rest: `Nothing worth it for ${item.profile.name.toLowerCase()} at ${spot} in the next two weeks. I’ll keep watching.` };
  }
}


/** Joe's call for one day, on the activity screen's hero: the same shape as the home call. */
export function dayCall(item: ScoredActivity, day: DayResult, now = Date.now() / 1000): JoeCall {
  const tz = item.forecast?.bundle?.tz ?? 'UTC';
  const rel = relativeDay(day.date, tz, now);
  const on = rel === 'Today' || rel === 'Tomorrow' ? rel.toLowerCase() : `on ${rel}`;
  const spot = item.spot.name;
  const activity = item.profile.name.toLowerCase();
  if (day.score === null) {
    return { headline: 'No window.', highlight: '', rest: `${day.note ?? 'Nothing lines up'} ${on} at ${spot}.`, score: null, tier: null };
  }
  const tier = tierFor(day.score);
  const base = { score: day.score, tier: tier.key };
  if (day.score === 0) return { ...base, headline: 'Not happening.', highlight: '', rest: `Nothing workable for ${activity} at ${spot} ${on}.` };
  const highlight = windowText(day, tz);
  switch (tier.key) {
    case 'send-it':
      return { ...base, headline: 'Clear your calendar.', highlight, rest: `${on} at ${spot}. Go.` };
    case 'solid':
      return { ...base, headline: 'Looks solid.', highlight, rest: `${on} at ${spot} is worth it.` };
    case 'meh':
      return { ...base, headline: 'So-so.', highlight, rest: `${on} is your best shot at ${spot}, and it’s only so-so.` };
    default:
      return { ...base, headline: 'I’d skip it.', highlight, rest: `${on} is the least-bad stretch at ${spot}.` };
  }
}
