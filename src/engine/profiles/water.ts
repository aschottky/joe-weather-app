import type { FactorSpec, Profile } from '../types.js';

export const NO_LIGHTNING: FactorSpec = { key: 'lightning', ideal: [0, 0], ok: [0, 0.3], hard: { max: 0.5 }, weight: 1 };

export const surf: Profile = {
  id: 'surf',
  name: 'Surfing',
  family: 'water',
  emoji: '🏄',
  gate: 'civil',
  minHours: 2,
  factors: [
    { key: 'surfHeight', ideal: [3, 6], ok: [2, 9], hard: { min: 1 }, weight: 4, required: true },
    { key: 'onshoreMph', ideal: [-15, 3], ok: [-25, 7], weight: 3.5 },
    { key: 'swellPeriod', ideal: [11, 20], ok: [8, 22], weight: 2.5 },
    { key: 'windSpeed', ideal: [0, 12], ok: [0, 20], weight: 1 },
    { ...NO_LIGHTNING, weight: 0.5, hard: { max: 0.9 } },
  ],
  presets: {
    beginner: { surfHeight: { ideal: [1.5, 3.5], ok: [1, 5], hard: { min: 0.8, max: 7 } } },
    advanced: { surfHeight: { ideal: [5, 12], ok: [3, 18], hard: { min: 2 } } },
  },
};

export const kite: Profile = {
  id: 'kite',
  name: 'Kiteboarding & wingfoil',
  family: 'water',
  emoji: '🪁',
  gate: 'daylight',
  minHours: 2,
  factors: [
    { key: 'windKt', ideal: [15, 25], ok: [12, 32], hard: { min: 10, max: 40 }, weight: 4, required: true },
    { key: 'kiteAngle', ideal: [30, 95], ok: [10, 115], hard: { max: 120 }, weight: 2.5 },
    { key: 'gustSpreadKt', ideal: [0, 7], ok: [0, 14], weight: 1.5 },
    { key: 'temp', ideal: [60, 95], ok: [45, 100], weight: 0.5 },
    { key: 'precip', ideal: [0, 0.02], ok: [0, 0.15], weight: 0.5 },
    NO_LIGHTNING,
  ],
  presets: {
    beginner: { windKt: { ideal: [14, 20], ok: [12, 25], hard: { min: 11, max: 28 } } },
    advanced: { windKt: { ideal: [18, 32], ok: [13, 40], hard: { min: 10, max: 45 } } },
  },
  vetoAlerts: ['Gale Warning', 'Storm Warning', 'Special Marine Warning'],
};

export const paddle: Profile = {
  id: 'paddle',
  name: 'Paddling & kayaking',
  family: 'water',
  emoji: '🛶',
  gate: 'daylight',
  minHours: 2,
  factors: [
    { key: 'windSpeed', ideal: [0, 8], ok: [0, 16], weight: 3, required: true },
    { key: 'gust', ideal: [0, 15], ok: [0, 25], hard: { max: 35 }, weight: 1 },
    { key: 'temp', ideal: [65, 90], ok: [48, 98], weight: 1.5 },
    { key: 'waveHeight', ideal: [0, 1.5], ok: [0, 3.5], weight: 1.5 },
    { key: 'waterTemp', ideal: [62, 85], ok: [50, 90], weight: 0.75 },
    { key: 'precip', ideal: [0, 0.01], ok: [0, 0.1], weight: 1 },
    NO_LIGHTNING,
  ],
  presets: {
    beginner: { windSpeed: { ideal: [0, 6], ok: [0, 12] }, waveHeight: { ideal: [0, 1], ok: [0, 2] } },
    advanced: { windSpeed: { ideal: [0, 12], ok: [0, 20] }, waveHeight: { ideal: [0, 3], ok: [0, 6] } },
  },
  vetoAlerts: ['Flash Flood Warning', 'Flood Warning', 'Gale Warning', 'Special Marine Warning'],
};
