import type { TideEvent } from './types.js';

export interface TideAt {
  /** Feet above MLLW. */
  height: number;
  /** Feet per hour; positive while rising. */
  rate: number;
  /** 0 at low, 1 at high, within the current cycle. */
  level: number;
}

/**
 * Tide height between NOAA high/low predictions, using the standard cosine
 * interpolation. Returns null outside the predicted range.
 */
export function tideAt(t: number, events: TideEvent[]): TideAt | null {
  for (let i = 0; i < events.length - 1; i++) {
    const a = events[i];
    const b = events[i + 1];
    if (t < a.t || t > b.t) continue;
    const span = b.t - a.t;
    const x = (t - a.t) / span;
    const height = a.height + ((b.height - a.height) * (1 - Math.cos(Math.PI * x))) / 2;
    const rate = ((b.height - a.height) * Math.PI * Math.sin(Math.PI * x)) / (2 * span) * 3600;
    const low = Math.min(a.height, b.height);
    const high = Math.max(a.height, b.height);
    const level = high > low ? (height - low) / (high - low) : 0.5;
    return { height, rate, level };
  }
  return null;
}
