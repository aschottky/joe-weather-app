// A "video" made of the app's own components: an 800×500 stage scaled to fit its column,
// driven by one clock t (seconds), with its title and chapters beside it. Each chapter shows
// its own progress and jumps there when tapped. It autoplays while on screen, loops and
// pauses. With reduced motion it doesn't autoplay, and chapters jump straight to their
// finished frame (MOTION.md).

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { clamp01, prog } from './motion.js';

export interface Chapter { at: number; label: string }

export const STAGE_W = 800;
export const STAGE_H = 500;

function useReducedMotion() {
  const [reduce, setReduce] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const on = () => setReduce(mq.matches);
    mq?.addEventListener?.('change', on);
    return () => mq?.removeEventListener?.('change', on);
  }, []);
  return reduce;
}

export function DemoPlayer({ id, title, text, duration, chapters, render }: {
  id: string;
  title: string;
  text: string;
  duration: number;
  chapters: Chapter[];
  render: (t: number) => ReactNode;
}) {
  const reduce = useReducedMotion();
  const endOf = (i: number) => (i + 1 < chapters.length ? chapters[i + 1].at : duration) - 0.05;
  const [t, setT] = useState(() => (reduce ? endOf(0) : 0));
  const [wantPlay, setWantPlay] = useState(!reduce);
  const [visible, setVisible] = useState(false);
  const [scale, setScale] = useState(1);
  const box = useRef<HTMLDivElement>(null);
  const playing = wantPlay && visible;

  // Fit the stage to its column, and only run while it's on screen.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width / STAGE_W));
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.35 });
    ro.observe(el);
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      setT((x) => (x + dt >= duration ? 0 : x + dt));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, duration]);

  const current = chapters.reduce((c, ch, i) => (t >= ch.at ? i : c), 0);
  // Fade through the loop point instead of snapping back to the start.
  const fade = Math.min(prog(t, 0, 0.3), 1 - prog(t, duration - 0.35, 0.35));

  return (
    <figure className="demo" aria-labelledby={id}>
      <figcaption className="demo-head">
        <h2 id={id}>{title}</h2>
        <p>{text}</p>
      </figcaption>
      <div className="demo-stage" ref={box} style={{ height: STAGE_H * scale }}>
        <div className="demo-canvas" style={{ width: STAGE_W, height: STAGE_H, transform: `scale(${scale})`, opacity: reduce ? 1 : fade }} aria-hidden="true">
          {render(t)}
        </div>
      </div>
      <div className="demo-nav">
        <ol className="demo-chapters" aria-label={`${title}: steps`}>
          {chapters.map((c, i) => {
            const end = i + 1 < chapters.length ? chapters[i + 1].at : duration;
            const done = clamp01((t - c.at) / (end - c.at));
            return (
              <li key={c.at}>
                <button type="button" aria-current={i === current ? 'step' : undefined} onClick={() => setT(reduce ? endOf(i) : c.at)}>
                  <span className="n">{i + 1}</span>
                  <span className="label">{c.label}</span>
                  <span className="bar" aria-hidden="true"><span style={{ width: `${(done * 100).toFixed(1)}%` }} /></span>
                </button>
              </li>
            );
          })}
        </ol>
        <button type="button" className="demo-play" onClick={() => setWantPlay(!wantPlay)} aria-label={wantPlay ? `Pause: ${title}` : `Play: ${title}`}>
          {wantPlay ? (
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
          )}
          <span>{wantPlay ? 'Pause' : 'Play'}</span>
        </button>
      </div>
    </figure>
  );
}

/** The demo "finger": a tap dot with a ripple on each tap (MOTION.md). */
export function Finger({ t, x, y, taps, show }: { t: number; x: number; y: number; taps: number[]; show: number }) {
  const tap = taps.find((at) => t >= at && t < at + 0.45);
  const r = tap === undefined ? 0 : (t - tap) / 0.45;
  return (
    <div className="demo-finger" style={{ left: x, top: y, opacity: show }}>
      {tap !== undefined && <span className="ripple" style={{ transform: `scale(${0.6 + r * 1.6})`, opacity: 1 - r }} />}
      <span className="dot" style={{ transform: `scale(${tap !== undefined && r < 0.4 ? 0.85 : 1})` }} />
    </div>
  );
}
