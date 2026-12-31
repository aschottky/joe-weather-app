import { describe, expect, it } from 'vitest';
import type { AppState, SavedSpot, UserActivity } from '../src/app/store.js';
import { EMPTY_STATE, isAppState, mergeStates } from '../src/app/syncMerge.js';

const spot = (id: string, name = id): SavedSpot => ({ id, name, lat: 37.76, lon: -122.51 }) as SavedSpot;
const act = (id: string, spotId: string, skill: UserActivity['skill'] = 'intermediate'): UserActivity => ({ id, profileId: 'surf', spotId, skill, free: 'anytime' });
const state = (spots: SavedSpot[], activities: UserActivity[]): AppState => ({ v: 1, spots, activities });

describe('mergeStates', () => {
  it('first sign-in on two devices keeps both setups', () => {
    const phone = state([spot('a')], [act('1', 'a')]);
    const account = state([spot('b')], [act('2', 'b')]);
    const merged = mergeStates(EMPTY_STATE, phone, account);
    expect(merged.spots.map((s) => s.id)).toEqual(['a', 'b']);
    expect(merged.activities.map((a) => a.id)).toEqual(['1', '2']);
  });

  it('takes the server’s edits to things this device didn’t touch', () => {
    const base = state([spot('a', 'Ocean Beach')], [act('1', 'a')]);
    const server = state([spot('a', 'OB north')], [act('1', 'a')]);
    expect(mergeStates(base, base, server).spots[0].name).toBe('OB north');
  });

  it('keeps this device’s edit when both changed the same item', () => {
    const base = state([spot('a')], [act('1', 'a', 'beginner')]);
    const local = state([spot('a')], [act('1', 'a', 'advanced')]);
    const server = state([spot('a')], [act('1', 'a', 'intermediate')]);
    expect(mergeStates(base, local, server).activities[0].skill).toBe('advanced');
  });

  it('a delete on this device sticks even though the server still has it', () => {
    const base = state([spot('a')], [act('1', 'a'), act('2', 'a')]);
    const local = state([spot('a')], [act('1', 'a')]);
    expect(mergeStates(base, local, base).activities.map((a) => a.id)).toEqual(['1']);
  });

  it('a delete on the other device isn’t undone by this one', () => {
    const base = state([spot('a')], [act('1', 'a'), act('2', 'a')]);
    const server = state([spot('a')], [act('1', 'a')]);
    expect(mergeStates(base, base, server).activities.map((a) => a.id)).toEqual(['1']);
  });

  it('drops activities whose spot was deleted elsewhere', () => {
    const base = state([spot('a'), spot('b')], [act('1', 'a')]);
    const local = state([spot('a'), spot('b')], [act('1', 'a'), act('2', 'b')]);
    const server = state([spot('a')], [act('1', 'a')]);
    const merged = mergeStates(base, local, server);
    expect(merged.spots.map((s) => s.id)).toEqual(['a']);
    expect(merged.activities.map((a) => a.id)).toEqual(['1']);
  });
});

describe('isAppState', () => {
  it('accepts a real setup and rejects junk', () => {
    expect(isAppState(state([spot('a')], [act('1', 'a')]))).toBe(true);
    expect(isAppState({ v: 2, spots: [], activities: [] })).toBe(false);
    expect(isAppState({ v: 1, spots: [{ name: 'no id' }], activities: [] })).toBe(false);
    expect(isAppState({ v: 1, spots: 'nope', activities: [] })).toBe(false);
    expect(isAppState(state(Array.from({ length: 201 }, (_, i) => spot(`s${i}`)), []))).toBe(false);
  });
});
