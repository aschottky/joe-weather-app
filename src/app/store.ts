// Local-first app state: spots and activities live in localStorage, so the app works
// signed out and offline. Signed in, src/app/sync.ts keeps it in step with the account.

import { useSyncExternalStore } from 'react';
import { parseAvailability, type Availability, type FactorOverrides, type Skill, type Spot } from '../engine/index.js';

export interface SavedSpot extends Spot { id: string }

/** When you're free: a preset or a custom rule like "mon-fri 17-21; sat,sun". */
export type Free = 'anytime' | 'weekends' | 'evenings' | string;

export interface UserActivity {
  id: string;
  profileId: string;
  spotId: string;
  skill: Skill;
  free: Free;
  overrides?: FactorOverrides;
}

export interface AppState {
  v: 1;
  spots: SavedSpot[];
  activities: UserActivity[];
}

const KEY = 'joe.v1';
const EMPTY: AppState = { v: 1, spots: [], activities: [] };

export const FREE_PRESETS: { id: Free; label: string; hint: string }[] = [
  { id: 'anytime', label: 'Anytime', hint: 'Every day, all day' },
  { id: 'weekends', label: 'Weekends', hint: 'Saturday and Sunday' },
  { id: 'evenings', label: 'Evenings + weekends', hint: 'Weekdays after 5pm, plus weekends' },
];

export function availabilityFor(free: Free): Availability | undefined {
  if (free === 'anytime' || !free) return undefined;
  if (free === 'weekends') return parseAvailability('weekends');
  if (free === 'evenings') return parseAvailability('mon-fri 17-24; sat,sun');
  try {
    return parseAvailability(free);
  } catch {
    return undefined;
  }
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as AppState;
    return parsed?.v === 1 ? parsed : EMPTY;
  } catch {
    return EMPTY;
  }
}

let state: AppState = load();
const listeners = new Set<() => void>();
const localEdits = new Set<() => void>();

function set(next: AppState, fromThisDevice = true) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch { /* private mode: keep it in memory */ }
  listeners.forEach((l) => l());
  if (fromThisDevice) localEdits.forEach((l) => l());
}

export const getState = () => state;

/** Called after every edit made on this device (not after applyRemote). For sync. */
export function onLocalEdit(listener: () => void): () => void {
  localEdits.add(listener);
  return () => localEdits.delete(listener);
}

/** Replace the state with the account's copy (sync), without it counting as a local edit. */
export const applyRemote = (next: AppState) => set(next, false);

export function useAppState(): AppState {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => state,
  );
}

export const newId = () => Math.random().toString(36).slice(2, 10);

export const actions = {
  addSpot(spot: Omit<SavedSpot, 'id'>): SavedSpot {
    const saved = { ...spot, id: newId() };
    set({ ...state, spots: [...state.spots, saved] });
    return saved;
  },
  updateSpot(id: string, patch: Partial<SavedSpot>) {
    set({ ...state, spots: state.spots.map((s) => (s.id === id ? { ...s, ...patch } : s)) });
  },
  removeSpot(id: string) {
    set({ ...state, spots: state.spots.filter((s) => s.id !== id), activities: state.activities.filter((a) => a.spotId !== id) });
  },
  /** Adds activities and returns their new ids (first one is what the user just set up). */
  addActivities(list: Omit<UserActivity, 'id'>[]): string[] {
    const added = list.map((a) => ({ ...a, id: newId() }));
    set({ ...state, activities: [...state.activities, ...added] });
    return added.map((a) => a.id);
  },
  updateActivity(id: string, patch: Partial<UserActivity>) {
    set({ ...state, activities: state.activities.map((a) => (a.id === id ? { ...a, ...patch } : a)) });
  },
  removeActivity(id: string) {
    const activities = state.activities.filter((a) => a.id !== id);
    // Drop spots nothing uses any more.
    const spots = state.spots.filter((s) => activities.some((a) => a.spotId === s.id));
    set({ ...state, activities, spots });
  },
  reset() {
    set(EMPTY);
  },
};
