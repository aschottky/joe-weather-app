// A few well-known spots for development and the CLI. The real catalog lives in
// Postgres from M2 on. Preferred ranges here are reasonable starting points, not gospel.

import type { Spot } from '../engine/types.js';

export const SEED_SPOTS: Record<string, Spot & { activities: string[] }> = {
  'ocean-beach': {
    name: 'Ocean Beach, San Francisco',
    lat: 37.7594, lon: -122.5107,
    water: 'ocean', facing: 265, swellWindow: [200, 320],
    tideStation: '9414290',
    prefs: { surf: { tide: { ideal: [1, 4], ok: [-0.5, 5.5] } } },
    activities: ['surf', 'fishing', 'run'],
  },
  huntington: {
    name: 'Huntington Beach Pier',
    lat: 33.6553, lon: -118.0036,
    water: 'ocean', facing: 215, swellWindow: [160, 290],
    activities: ['surf', 'paddle', 'fishing'],
  },
  'crissy-field': {
    name: 'Crissy Field, San Francisco',
    lat: 37.806, lon: -122.466,
    water: 'ocean', facing: 0,
    activities: ['kite', 'run'],
  },
  'james-river': {
    name: 'James River at Galena, MO',
    lat: 36.8053, lon: -93.4617,
    water: 'river', nwpsGauge: 'GLNM7',
    prefs: {
      paddle: { riverFlow: { ideal: [250, 1500], ok: [120, 3500] } },
      fishing: { riverFlow: { ideal: [150, 2000], ok: [80, 5000] } },
    },
    activities: ['paddle', 'fishing', 'camping'],
  },
  springfield: {
    name: 'Springfield, MO',
    lat: 37.209, lon: -93.2923,
    activities: ['hike', 'run', 'bike', 'hunting', 'camping', 'stargazing'],
  },
  'table-rock': {
    name: 'Table Rock Lake, MO',
    lat: 36.596, lon: -93.31,
    water: 'lake',
    activities: ['fishing', 'paddle', 'camping'],
  },
  breckenridge: {
    name: 'Breckenridge, CO (mid-mountain)',
    lat: 39.4808, lon: -106.0667, elevation: 11000,
    activities: ['ski', 'hike', 'bike'],
  },
  'cherry-springs': {
    name: 'Cherry Springs State Park, PA',
    lat: 41.6628, lon: -77.8236,
    activities: ['stargazing', 'camping'],
  },
  duluth: {
    name: 'Duluth, MN',
    lat: 46.7867, lon: -92.1005,
    activities: ['aurora', 'stargazing', 'hike'],
  },
};
