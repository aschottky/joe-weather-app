// Is there a lake at a spot? Asks /api/water (a bundled snapshot of US lakes of 2 km²+), so
// kiting in Springfield, MO gets a heads-up and the shore question can name the lake.

import { useEffect, useState } from 'react';

export interface Lake { name: string | null; areaKm2: number; km: number }
export interface Water { lake: Lake | null; bigLake: Lake | null }

/** undefined while checking (or with no spot); null if the check failed (treat as unknown). */
export function useWater(spot: { lat: number; lon: number } | null): Water | null | undefined {
  const [water, setWater] = useState<Water | null | undefined>();
  const key = spot ? `${spot.lat.toFixed(3)},${spot.lon.toFixed(3)}` : '';
  useEffect(() => {
    setWater(undefined);
    if (!spot) return;
    const ctrl = new AbortController();
    fetch(`/api/water?lat=${spot.lat.toFixed(3)}&lon=${spot.lon.toFixed(3)}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? (r.json() as Promise<Water>) : null))
      .then(setWater)
      .catch((e: Error) => e.name !== 'AbortError' && setWater(null));
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return water;
}
