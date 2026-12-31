// Sun, moon and solunar values for each forecast hour, computed locally with
// astronomy-engine. Values are taken at the middle of each hour.

import {
  Body, Equator, Horizon, Illumination, MoonPhase, Observer, SearchHourAngle, SearchRiseSet,
} from 'astronomy-engine';

export interface AstroHours {
  sunAlt: number[];
  moonAlt: number[];
  /** Fraction of the moon's disc lit, 0–1. */
  moonIllum: number[];
  /** Moon phase angle: 0 new, 90 first quarter, 180 full, 270 last quarter. */
  moonPhase: number[];
  /** 1 in a major period, 0.75 in a minor, 0.5 near a major, else 0.25. */
  solunar: number[];
  sunrises: number[];
  sunsets: number[];
  moonTransits: number[];
  moonRiseSets: number[];
}

const DAY = 86400;
const toDate = (t: number) => new Date(t * 1000);
const toUnix = (d: Date) => Math.round(d.getTime() / 1000);

function altitude(body: Body, date: Date, obs: Observer): number {
  const eq = Equator(body, date, obs, true, true);
  return Horizon(date, obs, eq.ra, eq.dec, 'normal').altitude;
}

function riseSets(body: Body, obs: Observer, direction: 1 | -1, from: number, to: number): number[] {
  const out: number[] = [];
  let t = from;
  while (t < to) {
    const ev = SearchRiseSet(body, obs, direction, toDate(t), (to - t) / DAY + 1);
    if (!ev) break;
    const u = toUnix(ev.date);
    if (u > to) break;
    out.push(u);
    t = u + 60;
  }
  return out;
}

function transits(obs: Observer, hourAngle: 0 | 12, from: number, to: number): number[] {
  const out: number[] = [];
  let t = from;
  while (t < to) {
    const u = toUnix(SearchHourAngle(Body.Moon, obs, hourAngle, toDate(t)).time.date);
    if (u > to) break;
    out.push(u);
    t = u + 60;
  }
  return out;
}

const nearest = (t: number, events: number[]) =>
  events.reduce((best, e) => Math.min(best, Math.abs(e - t)), Infinity);

export function solunarValue(mid: number, majors: number[], minors: number[]): number {
  const dMajor = nearest(mid, majors);
  if (dMajor <= 3600) return 1;
  if (nearest(mid, minors) <= 1800) return 0.75;
  if (dMajor <= 7200) return 0.5;
  return 0.25;
}

export function computeAstro(time: number[], lat: number, lon: number, elevationFt = 0): AstroHours {
  const obs = new Observer(lat, lon, elevationFt * 0.3048);
  const from = (time[0] ?? 0) - DAY;
  const to = (time[time.length - 1] ?? 0) + 2 * DAY;

  const sunrises = riseSets(Body.Sun, obs, 1, from, to);
  const sunsets = riseSets(Body.Sun, obs, -1, from, to);
  const moonTransits = [...transits(obs, 0, from, to), ...transits(obs, 12, from, to)].sort((a, b) => a - b);
  const moonRiseSets = [...riseSets(Body.Moon, obs, 1, from, to), ...riseSets(Body.Moon, obs, -1, from, to)].sort((a, b) => a - b);

  const out: AstroHours = {
    sunAlt: [], moonAlt: [], moonIllum: [], moonPhase: [], solunar: [],
    sunrises, sunsets, moonTransits, moonRiseSets,
  };
  for (const t of time) {
    const mid = t + 1800;
    const d = toDate(mid);
    out.sunAlt.push(altitude(Body.Sun, d, obs));
    out.moonAlt.push(altitude(Body.Moon, d, obs));
    out.moonIllum.push(Illumination(Body.Moon, d).phase_fraction);
    out.moonPhase.push(MoonPhase(d));
    out.solunar.push(solunarValue(mid, moonTransits, moonRiseSets));
  }
  return out;
}

/** Is `t` between (sunrise - minutes) and (sunset + minutes) of the same day? */
export function inLegalLight(t: number, sunrises: number[], sunsets: number[], minutes: number): boolean {
  const pad = minutes * 60;
  for (const rise of sunrises) {
    const set = sunsets.find((s) => s > rise);
    if (set === undefined) continue;
    if (t >= rise - pad && t <= set + pad) return true;
  }
  return false;
}

/**
 * Approximate geomagnetic latitude from a centred dipole (pole ~80.8°N, 72.7°W).
 * Good to a degree or two across the US, which is plenty for aurora odds.
 */
export function geomagneticLatitude(lat: number, lon: number): number {
  const r = Math.PI / 180;
  const poleLat = 80.8 * r;
  const poleLon = -72.7 * r;
  const s = Math.sin(lat * r) * Math.sin(poleLat) + Math.cos(lat * r) * Math.cos(poleLat) * Math.cos(lon * r - poleLon);
  return Math.asin(s) / r;
}

/**
 * Kp needed to see aurora low on the northern horizon, after NOAA's viewline:
 * Kp 5 reaches about 56° geomagnetic (northern MN), and each Kp step moves it ~2° south.
 */
export const kpNeeded = (geomagLat: number) => Math.max(0, (66 - geomagLat) / 2);
