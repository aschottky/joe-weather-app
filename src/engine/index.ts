// Public surface of the scoring engine. Pure functions, no I/O: safe in the browser and on the server.

export * from './types.js';
export { FACTORS, prepare, type SourceGroup } from './factors.js';
export { PROFILES, PROFILE_BY_ID } from './profiles/index.js';
export { bestDays, DEFAULT_THRESHOLD, labelFor, resolveFactors, scoreActivity, scoreHours } from './score.js';
export { clock, dayName, localParts } from './time.js';
export { parseAvailability } from './availability.js';
export { neededSources } from './needs.js';
