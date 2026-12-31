// Tiny timeline helpers for the "How it works" demos. Every demo is a pure function of t
// (seconds), so it can play, pause and scrub. Timings follow MOTION.md.

import type { CSSProperties } from 'react';

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** MOTION.md "enter": cubic-bezier(0.22, 1, 0.36, 1), approximated. */
export const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
export const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

/** 0 → 1 over [start, start + dur], eased. */
export const prog = (t: number, start: number, dur = 0.5, ease = easeOut) => ease(clamp01((t - start) / dur));

/** Fade in with a small upward drift (MOTION.md: move text as a block). */
export const enter = (p: number, dy = 14): CSSProperties => ({ opacity: p, transform: `translateY(${((1 - p) * dy).toFixed(2)}px)` });

/** Typing: how much of `text` is visible at t, at ~14 characters a second. */
export const typed = (text: string, t: number, start: number, cps = 14) => text.slice(0, Math.max(0, Math.floor((t - start) * cps)));

/** A value that steps through keyframes [time, value], easing between them over `dur`. */
export function keyed(t: number, frames: [number, number][], dur = 0.8): number {
  let v = frames[0][1];
  for (let i = 1; i < frames.length; i++) {
    const [at, to] = frames[i];
    if (t < at) break;
    v = lerp(v, to, prog(t, at, dur));
  }
  return v;
}

/** Which of several states is current at t: the last [time, state] whose time has passed. */
export function at<T>(t: number, states: [number, T][]): T {
  let s = states[0][1];
  for (const [time, v] of states) if (t >= time) s = v;
  return s;
}

/** The finger: eased straight moves between [time, x, y] points (MOTION.md). */
export function finger(t: number, path: [number, number, number][], moveDur = 0.6): { x: number; y: number } {
  let x = path[0][1];
  let y = path[0][2];
  for (let i = 1; i < path.length; i++) {
    const [time, nx, ny] = path[i];
    const p = prog(t, time - moveDur, moveDur, easeInOut);
    x = lerp(x, nx, p);
    y = lerp(y, ny, p);
  }
  return { x, y };
}
