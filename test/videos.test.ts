import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PROFILES } from '../src/engine/index.js';
import { SKY_WORDS, type Sky } from '../src/sky.js';
import { activityVideo, ACTIVITY_VIDEO, CLIPS, posterPath, videoPath, WEATHER_CLIPS } from '../src/app/videos.js';

const SKIES = Object.keys(SKY_WORDS) as Sky[];

describe('hero video manifest', () => {
  it('has a loop for every activity', () => {
    for (const p of PROFILES) expect(ACTIVITY_VIDEO[p.id], p.id).toBeDefined();
  });

  it('only points at clips that exist', () => {
    for (const [activity, picks] of Object.entries(ACTIVITY_VIDEO)) {
      for (const [sky, key] of Object.entries(picks)) {
        if (sky !== 'default' && key === 'default') continue;
        expect(CLIPS[key], `${activity}/${sky} → ${key}`).toBeDefined();
      }
    }
  });

  // The video files are not part of this copy.
  it.skip('has an encoded file and poster for every clip', () => {
    const files = [
      ...Object.keys(CLIPS).flatMap((k) => [videoPath('clip', k), posterPath('clip', k)]),
      ...Object.keys(WEATHER_CLIPS).flatMap((k) => [videoPath('wx', k), posterPath('wx', k)]),
    ];
    const missing = files.filter((f) => !existsSync(`public${f}`));
    expect(missing).toEqual([]);
  });

  it('keeps each loop long enough to crossfade', () => {
    for (const [k, c] of [...Object.entries(CLIPS), ...Object.entries(WEATHER_CLIPS)]) expect(c.dur, k).toBeGreaterThanOrEqual(6);
  });
});

describe('activityVideo', () => {
  it('uses the default loop when the sky is unknown', () => {
    expect(activityVideo('surf')).toEqual({ kind: 'clip', key: ACTIVITY_VIDEO.surf.default });
  });

  it('picks the activity-in-this-weather loop', () => {
    expect(activityVideo('ski', 'snow')).toEqual({ kind: 'clip', key: ACTIVITY_VIDEO.ski.snow });
  });

  it('falls back to the weather loop where there is no pick (every storm)', () => {
    for (const p of PROFILES) expect(activityVideo(p.id, 'storm')).toEqual({ kind: 'wx', key: 'storm' });
  });

  it('follows a pointer back to the default', () => {
    expect(activityVideo('stargazing', 'clear-day')).toEqual({ kind: 'clip', key: ACTIVITY_VIDEO.stargazing.default });
  });

  it('covers every sky for every activity', () => {
    for (const p of PROFILES) for (const s of SKIES) expect(activityVideo(p.id, s), `${p.id}/${s}`).not.toBeNull();
  });
});
