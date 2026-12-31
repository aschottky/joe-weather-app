import type { Profile } from '../types.js';

export const stargazing: Profile = {
  id: 'stargazing',
  name: 'Stargazing',
  family: 'sky-snow',
  emoji: '🔭',
  gate: 'dark',
  night: true,
  minHours: 2,
  factors: [
    { key: 'cloud', ideal: [0, 10], ok: [0, 40], weight: 3, required: true },
    { key: 'moonGlare', ideal: [0, 0.1], ok: [0, 0.5], weight: 2 },
    { key: 'sunAlt', ideal: [-90, -18], ok: [-90, -12], weight: 1 },
    { key: 'humidity', ideal: [0, 75], ok: [0, 95], weight: 0.5 },
    { key: 'dewSpread', ideal: [6, 80], ok: [2, 80], weight: 0.5 },
    { key: 'visibility', ideal: [8, 100], ok: [3, 100], weight: 0.5 },
    { key: 'jetWind', ideal: [0, 70], ok: [0, 130], weight: 0.5 },
    { key: 'temp', ideal: [35, 75], ok: [10, 90], weight: 0.5 },
    { key: 'precipProb', ideal: [0, 10], ok: [0, 40], weight: 0.5 },
  ],
};

export const aurora: Profile = {
  id: 'aurora',
  name: 'Aurora chasing',
  family: 'sky-snow',
  emoji: '🌌',
  gate: 'dark',
  night: true,
  minHours: 1,
  factors: [
    { key: 'kpMargin', ideal: [1, 9], ok: [-1.5, 9], weight: 3, required: true },
    { key: 'cloud', ideal: [0, 25], ok: [0, 65], weight: 2.5, required: true },
    { key: 'sunAlt', ideal: [-90, -18], ok: [-90, -12], weight: 1 },
    { key: 'moonGlare', ideal: [0, 0.3], ok: [0, 0.7], weight: 1.5 },
  ],
};

export const ski: Profile = {
  id: 'ski',
  name: 'Skiing & snowboarding',
  family: 'sky-snow',
  emoji: '⛷️',
  gate: 'daylight',
  minHours: 3,
  factors: [
    { key: 'snowDepthIn', ideal: [30, 1000], ok: [8, 1000], hard: { min: 2 }, weight: 1.5, required: true },
    { key: 'snow24', ideal: [6, 60], ok: [0, 60], weight: 2.5 },
    { key: 'windSpeed', ideal: [0, 15], ok: [0, 30], hard: { max: 50 }, weight: 1.5 },
    { key: 'rain', ideal: [0, 0.005], ok: [0, 0.05], weight: 1.5 },
    { key: 'temp', ideal: [15, 34], ok: [-5, 45], weight: 1 },
    { key: 'visibility', ideal: [3, 100], ok: [0.5, 100], weight: 1 },
    { key: 'feels', ideal: [5, 40], ok: [-15, 50], hard: { min: -25 }, weight: 0.5 },
    { key: 'cloud', ideal: [0, 50], ok: [0, 100], weight: 0.5 },
  ],
  presets: {
    beginner: { snow24: { ideal: [0, 8], ok: [0, 20] }, windSpeed: { ideal: [0, 10], ok: [0, 22], hard: { max: 40 } } },
    advanced: { snow24: { ideal: [10, 60], ok: [0, 60] } },
  },
  vetoAlerts: ['Winter Storm Warning', 'Ice Storm Warning'],
};
