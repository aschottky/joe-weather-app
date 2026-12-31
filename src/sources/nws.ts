// NWS active alerts for a point (free, User-Agent required).

import type { WeatherAlert } from '../engine/types.js';
import { getJson } from './http.js';

interface AlertFeature {
  properties: {
    event: string; severity: string; status: string; messageType: string; headline?: string;
    onset?: string | null; effective?: string; ends?: string | null; expires?: string;
  };
}

const unix = (s?: string | null) => (s ? Date.parse(s) / 1000 : NaN);

export async function fetchAlerts(lat: number, lon: number): Promise<WeatherAlert[]> {
  const res = await getJson<{ features: AlertFeature[] }>(
    `https://api.weather.gov/alerts/active?point=${lat.toFixed(4)},${lon.toFixed(4)}`,
    { headers: { Accept: 'application/geo+json' } },
  );
  return res.features
    .map((f) => f.properties)
    .filter((p) => p.status === 'Actual' && p.messageType !== 'Cancel')
    .map((p) => ({
      event: p.event,
      severity: p.severity,
      headline: p.headline,
      onset: unix(p.onset ?? p.effective),
      ends: unix(p.ends ?? p.expires),
    }))
    .filter((a) => Number.isFinite(a.onset) && Number.isFinite(a.ends));
}
