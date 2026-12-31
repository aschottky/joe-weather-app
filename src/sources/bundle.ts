// Builds a ForecastBundle for a spot by calling only the sources its activities need.
// Every source except the base weather forecast is optional: a failure becomes a
// note on the bundle and the engine scores without that factor.

import type { SourceGroup } from '../engine/sources-map.js';
import { neededSources } from '../engine/needs.js';
import type { ForecastBundle, Profile, SeriesKey, Spot } from '../engine/types.js';
import { fetchTides, nearestTideStation } from './coops.js';
import { nearestBuoy } from './ndbc.js';
import { fetchNwpsFlow, fetchUsgsFlow, flowSeries, nearestNwpsGauge, nwpsGauge, type FlowPoint } from './rivers.js';
import { fetchAlerts } from './nws.js';
import { alignTo, fetchAir, fetchMarine, fetchWeather, type OmResult } from './openmeteo.js';
import { fetchKp, fetchSnowDepth, kpSeries, nearestSnotel } from './sky-snow.js';

/** How long optional sources (tides, rivers, snow, alerts…) may take after the base forecast. */
const OPTIONAL_BUDGET_MS = 10_000;

export interface BuildResult {
  bundle: ForecastBundle;
  /** The spot with any auto-attached station ids filled in. */
  spot: Spot;
}

/** `want` is either the activities to score or an explicit list of source groups. */
export async function buildBundle(
  spot: Spot,
  want: Profile[] | SourceGroup[],
  opts: { days?: number; now?: number; budgetMs?: number } = {},
): Promise<BuildResult> {
  const needs = new Set<SourceGroup>(
    want.length && typeof want[0] === 'object' ? neededSources(want as Profile[], spot) : ['weather', ...(want as SourceGroup[])],
  );
  const now = opts.now ?? Math.floor(Date.now() / 1000);
  const days = opts.days ?? 16;
  const { lat, lon } = spot;

  // 18 s for the weather (hedged after 4 s) + the 10 s budget for the rest stays under the 30 s limit.
  const weather = await fetchWeather(lat, lon, { elevationFt: spot.elevation, days, timeoutMs: 18000 });
  const { time } = weather;
  const bundle: ForecastBundle = {
    lat,
    lon,
    elevation: spot.elevation ?? weather.elevation,
    tz: weather.tz,
    generatedAt: now,
    time,
    series: { ...weather.series },
    sources: {},
    notes: [],
  };
  for (const k of Object.keys(weather.series) as SeriesKey[]) bundle.sources[k] = 'Open-Meteo';
  const resolved: Spot = { ...spot };

  const merge = (res: OmResult, label: string) => {
    for (const [k, v] of Object.entries(res.series) as [SeriesKey, (number | null)[]][]) {
      bundle.series[k] = alignTo(time, res.time, v);
      bundle.sources[k] = label;
    }
  };

  const tasks: Record<string, () => Promise<void>> = {
    alerts: async () => {
      bundle.alerts = await fetchAlerts(lat, lon);
      bundle.sources.alerts = 'NWS';
    },
  };

  const coastal = spot.water !== 'river' && spot.water !== 'lake';
  if (needs.has('marine') && coastal) {
    tasks.marine = async () => {
      merge(await fetchMarine(lat, lon, Math.min(days, 16)), 'Open-Meteo Marine');
      if (!bundle.series.swellHeight?.some((v) => v !== null)) bundle.notes!.push('No wave model data at this spot');
    };
    tasks.buoy = async () => {
      bundle.buoy = (await nearestBuoy(lat, lon)) ?? undefined;
    };
  }

  if (needs.has('air')) tasks.air = async () => merge(await fetchAir(lat, lon), 'Open-Meteo Air Quality (CAMS)');

  if (needs.has('tides')) {
    tasks.tides = async () => {
      const station = spot.tideStation ?? (await nearestTideStation(lat, lon))?.id;
      if (!station) {
        bundle.notes!.push('No NOAA tide station within 40 km');
        return;
      }
      resolved.tideStation = station;
      bundle.tides = await fetchTides(station, time[0] - 12 * 3600, (time[time.length - 1] - time[0]) / 3600 + 36);
      bundle.sources.tides = `NOAA CO-OPS ${station}`;
    };
  }

  if (needs.has('river')) {
    tasks.river = async () => {
      const gauge = spot.nwpsGauge ? await nwpsGauge(spot.nwpsGauge) : spot.usgsSite ? null : await nearestNwpsGauge(lat, lon);
      const usgsSite = spot.usgsSite ?? gauge?.usgsId;
      resolved.nwpsGauge = gauge?.lid;
      resolved.usgsSite = usgsSite;

      const [obs, nwps] = await Promise.all([
        usgsSite ? fetchUsgsFlow(usgsSite).catch((e) => (bundle.notes!.push(`USGS ${usgsSite} unavailable: ${e.message}`), [] as FlowPoint[])) : [],
        gauge ? fetchNwpsFlow(gauge.lid).catch((e) => (bundle.notes!.push(`NWPS ${gauge.lid} unavailable: ${e.message}`), null)) : null,
      ]);
      const lastObs = obs.length ? obs[obs.length - 1].t : -Infinity;
      const points = obs.length
        ? [...obs, ...(nwps?.forecast ?? []).filter((p) => p.t > lastObs)]
        : [...(nwps?.observed ?? []), ...(nwps?.forecast ?? [])];
      if (!points.length) {
        bundle.notes!.push('No river gauge data near this spot');
        return;
      }
      const { series, persistedFrom } = flowSeries(time, points);
      bundle.series.riverFlow = series;
      bundle.sources.riverFlow = [usgsSite && obs.length && `USGS ${usgsSite}`, nwps?.forecast.length && `NWPS ${gauge!.lid} forecast`]
        .filter(Boolean)
        .join(' + ');
      if (persistedFrom) bundle.notes!.push(`River flow held steady after ${new Date(persistedFrom * 1000).toISOString().slice(0, 16)}Z (end of forecast)`);
    };
  }

  if (needs.has('kp')) {
    tasks.kp = async () => {
      bundle.series.kp = kpSeries(time, await fetchKp());
      bundle.sources.kp = 'NOAA SWPC';
    };
  }

  if (needs.has('snotel')) {
    tasks.snotel = async () => {
      const station = spot.snotel ? { triplet: spot.snotel, name: spot.snotel } : await nearestSnotel(lat, lon);
      if (!station) return;
      resolved.snotel = station.triplet;
      const depth = await fetchSnowDepth(station.triplet, now);
      if (depth) {
        bundle.snowBase = { depthIn: depth.depthIn, station: `SNOTEL ${station.name}`, date: depth.date };
        bundle.sources.snowBase = `NRCS SNOTEL ${station.triplet}`;
      }
    };
  }

  // Optional sources get a shared time budget so a slow agency API can't sink the
  // whole forecast (serverless functions time out); late ones become a note.
  const budget = opts.budgetMs ?? OPTIONAL_BUDGET_MS;
  await Promise.all(
    Object.entries(tasks).map(([name, run]) => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const late = new Promise<void>((resolve) => {
        timer = setTimeout(() => { bundle.notes!.push(`${name} timed out`); resolve(); }, budget);
      });
      const work = run()
        .catch((e: Error) => { bundle.notes!.push(`${name} unavailable: ${e.message}`); })
        .finally(() => clearTimeout(timer));
      return Promise.race([work, late]);
    }),
  );
  // Snapshot: anything still running past the budget can't change what we return.
  return { bundle: structuredClone(bundle), spot: resolved };
}
