import type { Profile } from '../types.js';
import { NO_LIGHTNING } from './water.js';

const HEAT_AND_FLOOD = ['Flash Flood Warning', 'Extreme Heat Warning', 'Excessive Heat Warning', 'Winter Storm Warning', 'Ice Storm Warning'];

export const hike: Profile = {
  id: 'hike',
  name: 'Hiking',
  family: 'land',
  emoji: '🥾',
  gate: 'daylight',
  minHours: 3,
  factors: [
    { key: 'temp', ideal: [45, 72], ok: [28, 88], weight: 2, required: true },
    { key: 'precip', ideal: [0, 0.01], ok: [0, 0.08], weight: 1.5 },
    { key: 'precipProb', ideal: [0, 20], ok: [0, 55], weight: 1.5 },
    { key: 'feels', ideal: [35, 80], ok: [15, 95], hard: { min: -10, max: 105 }, weight: 1 },
    { key: 'windSpeed', ideal: [0, 12], ok: [0, 25], weight: 1 },
    { key: 'aqi', ideal: [0, 50], ok: [0, 125], hard: { max: 200 }, weight: 1 },
    { key: 'gust', ideal: [0, 25], ok: [0, 40], hard: { max: 50 }, weight: 0.5 },
    { key: 'uv', ideal: [0, 6], ok: [0, 10], weight: 0.5 },
    { key: 'cloud', ideal: [0, 60], ok: [0, 100], weight: 0.5 },
    NO_LIGHTNING,
  ],
  presets: {
    beginner: { temp: { ideal: [50, 72], ok: [35, 85] } },
    advanced: { temp: { ideal: [35, 75], ok: [15, 92] } },
  },
  vetoAlerts: HEAT_AND_FLOOD,
};

export const run: Profile = {
  id: 'run',
  name: 'Running',
  family: 'land',
  emoji: '🏃',
  gate: 'civil',
  minHours: 1,
  factors: [
    { key: 'temp', ideal: [38, 60], ok: [20, 80], weight: 2, required: true },
    { key: 'dewpoint', ideal: [-20, 55], ok: [-40, 68], weight: 1.5 },
    { key: 'aqi', ideal: [0, 50], ok: [0, 100], hard: { max: 150 }, weight: 1.5 },
    { key: 'windSpeed', ideal: [0, 10], ok: [0, 20], weight: 1 },
    { key: 'precip', ideal: [0, 0.02], ok: [0, 0.12], weight: 1 },
    { key: 'precipProb', ideal: [0, 30], ok: [0, 70], weight: 0.5 },
    { key: 'feels', ideal: [30, 70], ok: [10, 90], hard: { min: -15, max: 100 }, weight: 0.5 },
    { key: 'uv', ideal: [0, 5], ok: [0, 10], weight: 0.5 },
    NO_LIGHTNING,
  ],
  vetoAlerts: HEAT_AND_FLOOD,
};

export const bike: Profile = {
  id: 'bike',
  name: 'Cycling',
  family: 'land',
  emoji: '🚴',
  gate: 'daylight',
  minHours: 2,
  factors: [
    { key: 'temp', ideal: [55, 78], ok: [38, 92], weight: 2, required: true },
    { key: 'windSpeed', ideal: [0, 9], ok: [0, 20], weight: 2 },
    { key: 'precip', ideal: [0, 0.005], ok: [0, 0.05], weight: 2 },
    { key: 'precipProb', ideal: [0, 20], ok: [0, 50], weight: 1 },
    { key: 'gust', ideal: [0, 20], ok: [0, 35], hard: { max: 45 }, weight: 1 },
    { key: 'aqi', ideal: [0, 50], ok: [0, 110], hard: { max: 175 }, weight: 1 },
    { key: 'uv', ideal: [0, 6], ok: [0, 10], weight: 0.5 },
    NO_LIGHTNING,
  ],
  vetoAlerts: HEAT_AND_FLOOD,
};

export const camping: Profile = {
  id: 'camping',
  name: 'Camping',
  family: 'land',
  emoji: '🏕️',
  gate: 'overnight',
  night: true,
  minHours: 12,
  factors: [
    { key: 'temp', ideal: [45, 70], ok: [28, 85], weight: 2, required: true },
    { key: 'precip', ideal: [0, 0.005], ok: [0, 0.05], weight: 2 },
    { key: 'precipProb', ideal: [0, 20], ok: [0, 55], weight: 1 },
    { key: 'windSpeed', ideal: [0, 10], ok: [0, 22], weight: 1 },
    { key: 'gust', ideal: [0, 20], ok: [0, 35], hard: { max: 45 }, weight: 0.5 },
    { key: 'dewSpread', ideal: [6, 80], ok: [2, 80], weight: 0.5 },
    NO_LIGHTNING,
  ],
  vetoAlerts: [...HEAT_AND_FLOOD, 'Red Flag Warning'],
};
