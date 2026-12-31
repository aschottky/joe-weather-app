// The home hero's background. With a video loop: start dark and fade the video up once
// it's playing (its still frame is the fallback if it can't play). Without one, or when
// motion is off: the activity's photos, drifting and crossfading. Motion is off for
// prefers-reduced-motion / data-saver users and anyone who hits pause (remembered).

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { HeroMedia as Media } from '../art.js';

const ROTATE_MS = 9000;
/** How long to wait for a video to start before showing its still frame instead. */
const VIDEO_GRACE_MS = 4000;
const PREF_KEY = 'joe.motion';

// ---- motion preference: system settings + the user's own toggle ----

const prefListeners = new Set<() => void>();
const readPref = () => {
  try {
    return localStorage.getItem(PREF_KEY) === 'off';
  } catch {
    return false;
  }
};
let userOff = typeof window === 'undefined' ? false : readPref();

export function setMotionOff(off: boolean) {
  userOff = off;
  try {
    localStorage.setItem(PREF_KEY, off ? 'off' : 'on');
  } catch { /* private mode */ }
  prefListeners.forEach((l) => l());
}

function systemCalm(): boolean {
  if (typeof window === 'undefined') return true;
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return reduce || !!conn?.saveData || /(^|-)2g$|^3g$/.test(conn?.effectiveType ?? '');
}

/** { calm: no motion at all, userOff: the user paused it (so we show a Play button) } */
export function useMotion() {
  const off = useSyncExternalStore((l) => (prefListeners.add(l), () => prefListeners.delete(l)), () => userOff);
  const [system, setSystem] = useState(systemCalm);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const on = () => setSystem(systemCalm());
    mq?.addEventListener?.('change', on);
    return () => mq?.removeEventListener?.('change', on);
  }, []);
  return { calm: system || off, userOff: off, systemCalm: system };
}

// ---- the media layer ----

export function HeroMedia({ media }: { media: Media }) {
  const { calm } = useMotion();
  const [index, setIndex] = useState(0);
  const [videoReady, setVideoReady] = useState(false);
  const [fallback, setFallback] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const photos = media.photos;
  const key = photos.join('|');
  const showVideo = !!media.video && !calm;

  // Crossfade through the photos (no rotation for calm users or a single photo).
  useEffect(() => {
    setIndex(0);
    if (calm || photos.length < 2 || media.video) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % photos.length), ROTATE_MS);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, calm, media.video?.mp4]);

  // With a video, start dark and fade the video up once it's actually playing. If it
  // can't play (Low Power Mode, slow link, error), fade in its first frame instead.
  useEffect(() => {
    setVideoReady(false);
    setFallback(false);
    const v = videoRef.current;
    if (!v) return;
    // React doesn't set the `muted` attribute, and iOS won't autoplay without it.
    v.muted = true;
    v.defaultMuted = true;
    // An AbortError just means "interrupted" (a reload, or a background tab saving power):
    // let the grace timer decide. Anything else (e.g. NotAllowedError) falls back now.
    v.play().catch((e: DOMException) => { if (e?.name !== 'AbortError') setFallback(true); });
    const t = setTimeout(() => setFallback((f) => f || v.paused), VIDEO_GRACE_MS);
    return () => clearTimeout(t);
  }, [media.video?.mp4, calm]);

  return (
    <div className="hero-media" aria-hidden="true">
      {showVideo ? (
        <>
          <img src={media.video!.poster} alt="" className={fallback && !videoReady ? 'on' : ''} />
          <video
            key={media.video!.mp4}
            ref={videoRef}
            className={`hero-video ${videoReady ? 'on' : ''}`}
            src={media.video!.mp4}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            onPlaying={() => requestAnimationFrame(() => setVideoReady(true))}
            onError={() => setFallback(true)}
            disableRemotePlayback
          />
        </>
      ) : (
        photos.map((src, i) => (
          <img
            key={src}
            src={src}
            alt=""
            className={`${i === index ? 'on' : ''} ${calm ? '' : `drift drift-${i % 3}`}`}
            style={media.position ? { objectPosition: media.position } : undefined}
            loading={i === 0 ? 'eager' : 'lazy'}
          />
        ))
      )}
    </div>
  );
}

/** Pause/play for the hero's motion (WCAG 2.2.2). Hidden when the system already turned motion off. */
export function MotionToggle() {
  const { userOff, systemCalm: sys } = useMotion();
  if (sys) return null;
  return (
    <button type="button" className="motion-toggle" onClick={() => setMotionOff(!userOff)} aria-label={userOff ? 'Play background motion' : 'Pause background motion'}>
      {userOff ? (
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
      ) : (
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor" /></svg>
      )}
    </button>
  );
}
