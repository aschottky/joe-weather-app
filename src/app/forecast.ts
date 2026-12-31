// Fetches one ForecastBundle per spot from /api/forecast and scores activities
// in the browser. Bundles are cached in memory and localStorage for 30 minutes
// (and kept for offline use after that).

import { useEffect, useMemo, useState } from 'react';
import {
  neededSources, PROFILE_BY_ID, scoreActivity,
  type ActivityResult, type ForecastBundle, type Profile, type SourceGroup,
} from '../engine/index.js';
import { actions, availabilityFor, type AppState, type SavedSpot, type UserActivity } from './store.js';

const FRESH_MS = 30 * 60 * 1000;

interface Stations { tideStation?: string; nwpsGauge?: string; usgsSite?: string; snotel?: string }
interface Cached { at: number; bundle: ForecastBundle; stations: Stations }

export interface SpotForecast {
  bundle?: ForecastBundle;
  loading: boolean;
  error?: string;
  /** Epoch ms of the bundle we have, fresh or not. */
  at?: number;
}

export function sourcesFor(spot: SavedSpot, activities: UserActivity[]): SourceGroup[] {
  const profiles = activities.filter((a) => a.spotId === spot.id).map((a) => PROFILE_BY_ID[a.profileId]).filter(Boolean);
  return neededSources(profiles, spot).filter((s) => s !== 'weather');
}

export function forecastUrl(spot: SavedSpot, sources: SourceGroup[]): string {
  const p = new URLSearchParams({ lat: spot.lat.toFixed(4), lon: spot.lon.toFixed(4) });
  if (spot.elevation !== undefined) p.set('elev', String(Math.round(spot.elevation)));
  if (spot.water) p.set('water', spot.water);
  if (sources.length) p.set('src', sources.join(','));
  if (spot.tideStation) p.set('tide', spot.tideStation);
  if (spot.nwpsGauge) p.set('nwps', spot.nwpsGauge);
  if (spot.usgsSite) p.set('usgs', spot.usgsSite);
  if (spot.snotel) p.set('snotel', spot.snotel);
  return `/api/forecast?${p}`;
}

const memory = new Map<string, Cached>();
const storageKey = (url: string) => `joe.fc.${url}`;

function readCache(url: string): Cached | undefined {
  const hit = memory.get(url);
  if (hit) return hit;
  try {
    const raw = localStorage.getItem(storageKey(url));
    if (raw) {
      const parsed = JSON.parse(raw) as Cached;
      memory.set(url, parsed);
      return parsed;
    }
  } catch { /* ignore */ }
  return undefined;
}

function writeCache(url: string, value: Cached) {
  memory.set(url, value);
  try {
    // Keep storage small: drop other cached forecasts older than a day.
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (!k?.startsWith('joe.fc.') || k === storageKey(url)) continue;
      const at = JSON.parse(localStorage.getItem(k) ?? '{}').at ?? 0;
      if (Date.now() - at > 86400000) localStorage.removeItem(k);
    }
    localStorage.setItem(storageKey(url), JSON.stringify(value));
  } catch { /* quota or private mode */ }
}

const RETRY_DELAYS_MS = [1500, 4000];

/** Fetch a bundle, retrying server errors and network blips before giving up. */
async function fetchForecast(url: string): Promise<Cached> {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(40000) });
      const body = await res.json().catch(() => ({}));
      if (res.ok && body.bundle) return { at: Date.now(), bundle: body.bundle, stations: body.stations ?? {} };
      const err = new Error(body.error ?? `Forecast failed (${res.status})`);
      if (res.status < 500 || attempt >= RETRY_DELAYS_MS.length) throw err;
    } catch (err) {
      if (attempt >= RETRY_DELAYS_MS.length) throw err;
    }
    await new Promise((r) => setTimeout(r, RETRY_DELAYS_MS[attempt]));
  }
}

/** Bundles for every spot that has an activity, keyed by spot id. */
export function useForecasts(state: AppState, refreshKey = 0): Record<string, SpotForecast> {
  const [out, setOut] = useState<Record<string, SpotForecast>>({});
  const spots = state.spots.filter((s) => state.activities.some((a) => a.spotId === s.id));
  const requests = spots.map((s) => ({ spot: s, url: forecastUrl(s, sourcesFor(s, state.activities)) }));
  const signature = requests.map((r) => `${r.spot.id}|${r.url}`).join('\n');

  useEffect(() => {
    let alive = true;
    for (const { spot, url } of requests) {
      const cached = readCache(url);
      if (cached) setOut((o) => ({ ...o, [spot.id]: { bundle: cached.bundle, at: cached.at, loading: false } }));
      if (cached && Date.now() - cached.at < FRESH_MS && refreshKey === 0) continue;

      setOut((o) => ({ ...o, [spot.id]: { ...o[spot.id], loading: true, error: undefined } }));
      fetchForecast(url)
        .then((value) => {
          writeCache(url, value);
          // Remember auto-attached stations so later requests are stable and quicker.
          const patch: Partial<SavedSpot> = {};
          for (const k of ['tideStation', 'nwpsGauge', 'usgsSite', 'snotel'] as const) {
            if (value.stations[k] && !spot[k]) patch[k] = value.stations[k];
          }
          if (Object.keys(patch).length) {
            const nextUrl = forecastUrl({ ...spot, ...patch }, sourcesFor(spot, state.activities));
            writeCache(nextUrl, value);
            actions.updateSpot(spot.id, patch);
          }
          if (alive) setOut((o) => ({ ...o, [spot.id]: { bundle: value.bundle, at: value.at, loading: false } }));
        })
        .catch((err: Error) => {
          if (alive) setOut((o) => ({ ...o, [spot.id]: { ...o[spot.id], loading: false, error: err.message } }));
        });
    }
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, refreshKey]);

  return out;
}

/** The current hour, refreshed every 10 minutes, so scores roll forward on their own. */
export function useNow(): number {
  const [now, setNow] = useState(() => Math.floor(Date.now() / 3600000) * 3600);
  useEffect(() => {
    const id = setInterval(() => setNow(Math.floor(Date.now() / 3600000) * 3600), 600000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export interface ScoredActivity {
  activity: UserActivity;
  profile: Profile;
  spot: SavedSpot;
  result?: ActivityResult;
  forecast?: SpotForecast;
}

export function scoreOne(activity: UserActivity, spot: SavedSpot, bundle: ForecastBundle, now: number, overrides = activity.overrides): ActivityResult {
  return scoreActivity(bundle, spot, PROFILE_BY_ID[activity.profileId], {
    skill: activity.skill,
    overrides,
    availability: availabilityFor(activity.free),
    now,
  });
}

export function useScored(state: AppState, forecasts: Record<string, SpotForecast>, now: number): ScoredActivity[] {
  return useMemo(
    () =>
      state.activities
        .map((activity): ScoredActivity | null => {
          const spot = state.spots.find((s) => s.id === activity.spotId);
          const profile = PROFILE_BY_ID[activity.profileId];
          if (!spot || !profile) return null;
          const forecast = forecasts[spot.id];
          const result = forecast?.bundle ? scoreOne(activity, spot, forecast.bundle, now) : undefined;
          return { activity, profile, spot, result, forecast };
        })
        .filter((x): x is ScoredActivity => x !== null),
    [state, forecasts, now],
  );
}
