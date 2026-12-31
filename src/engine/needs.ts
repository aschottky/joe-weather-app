import { FACTOR_SOURCE, type SourceGroup } from './sources-map.js';
import type { FactorKey, Profile, Spot } from './types.js';

/** The data sources a spot needs for these activities, including factors its prefs add. */
export function neededSources(profiles: Profile[], spot: Spot): SourceGroup[] {
  const keys = profiles.flatMap((p) => [...p.factors.map((f) => f.key), ...(Object.keys(spot.prefs?.[p.id] ?? {}) as FactorKey[])]);
  return [...new Set<SourceGroup>(['weather', ...keys.map((k) => FACTOR_SOURCE[k])])].sort();
}
