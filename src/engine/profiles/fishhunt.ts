import type { Profile } from '../types.js';
import { NO_LIGHTNING } from './water.js';

export const fishing: Profile = {
  id: 'fishing',
  name: 'Fishing',
  family: 'fish-hunt',
  emoji: '🎣',
  gate: 'civil',
  minHours: 2,
  factors: [
    { key: 'solunar', ideal: [0.9, 1], ok: [0.25, 1], weight: 2.5, required: true },
    { key: 'pressureTrend3h', ideal: [-1.5, -0.2], ok: [-4, 2.5], weight: 1.5 },
    { key: 'tideMovement', ideal: [0.4, 3], ok: [0.05, 5], weight: 1.25 },
    { key: 'sunAlt', ideal: [-6, 15], ok: [-6, 55], weight: 1.25 },
    { key: 'windSpeed', ideal: [2, 12], ok: [0, 22], hard: { max: 35 }, weight: 1 },
    { key: 'moonPhaseStrength', ideal: [0.9, 1], ok: [0.3, 1], weight: 2 },
    { key: 'temp', ideal: [45, 85], ok: [25, 98], weight: 0.75 },
    { key: 'precip', ideal: [0, 0.03], ok: [0, 0.2], weight: 0.75 },
    NO_LIGHTNING,
  ],
};

export const hunting: Profile = {
  id: 'hunting',
  name: 'Hunting',
  family: 'fish-hunt',
  emoji: '🦌',
  gate: 'legal-light',
  minHours: 2,
  factors: [
    { key: 'windSpeed', ideal: [2, 10], ok: [0, 18], hard: { max: 30 }, weight: 1.5, required: true },
    { key: 'scentAngle', ideal: [0, 50], ok: [0, 110], weight: 1.5 },
    { key: 'sunAlt', ideal: [-6, 12], ok: [-6, 45], weight: 1.25 },
    { key: 'tempDrop24h', ideal: [-25, -4], ok: [-40, 6], weight: 1 },
    { key: 'pressureRise12h', ideal: [1.5, 12], ok: [-4, 18], weight: 1 },
    { key: 'temp', ideal: [20, 55], ok: [0, 75], weight: 1 },
    { key: 'precip', ideal: [0, 0.02], ok: [0, 0.15], weight: 1 },
    NO_LIGHTNING,
  ],
};
