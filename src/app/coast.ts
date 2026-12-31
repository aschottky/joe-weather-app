// Is a spot on the ocean? Asks /api/coast for the nearest tide station; NOAA's tide stations
// line every US coast, so a spot more than ~25 miles from one is inland.

import { useEffect, useState } from 'react';

export const COAST_KM = 40;

export interface Coast { km: number; name: string; state: string }

/** undefined while checking (or with no spot); null if the check failed (so treat as unknown). */
export function useCoast(spot: { lat: number; lon: number } | null): Coast | null | undefined {
  const [coast, setCoast] = useState<Coast | null | undefined>();
  const key = spot ? `${spot.lat.toFixed(3)},${spot.lon.toFixed(3)}` : '';
  useEffect(() => {
    setCoast(undefined);
    if (!spot) return;
    const ctrl = new AbortController();
    fetch(`/api/coast?lat=${spot.lat.toFixed(3)}&lon=${spot.lon.toFixed(3)}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? (r.json() as Promise<Coast>) : null))
      .then(setCoast)
      .catch((e: Error) => e.name !== 'AbortError' && setCoast(null));
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return coast;
}

/** "about 480 miles" */
export const milesAway = (km: number) => `about ${Math.max(10, Math.round((km * 0.621) / 10) * 10)} miles`;
