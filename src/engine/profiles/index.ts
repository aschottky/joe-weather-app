import type { Profile } from '../types.js';
import { fishing, hunting } from './fishhunt.js';
import { bike, camping, hike, run } from './land.js';
import { aurora, ski, stargazing } from './skysnow.js';
import { kite, paddle, surf } from './water.js';

export const PROFILES: Profile[] = [surf, kite, paddle, fishing, hunting, hike, run, bike, camping, stargazing, aurora, ski];

export const PROFILE_BY_ID: Record<string, Profile> = Object.fromEntries(PROFILES.map((p) => [p.id, p]));

export { aurora, bike, camping, fishing, hike, hunting, kite, paddle, run, ski, stargazing, surf };
