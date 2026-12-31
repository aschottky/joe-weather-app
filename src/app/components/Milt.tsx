// Milt, Joe's Saint Bernard: Joe makes the call, Milt keeps watch.
// Painted poses. Always decorative: the words beside him carry
// the meaning. Motion (sniffing, tail wag) is CSS, per MOTION.md, and stops for
// reduced motion.

import type { CSSProperties } from 'react';

export type MiltPose = 'sniffing' | 'alert' | 'sleeping' | 'snow' | 'tangled' | 'happy';

/** Bump when the art changes: /img/ is cached for weeks (browser + service worker). */
const MILT_ART = '3';
const art = (name: string) => `/img/milt/${name}.webp?v=${MILT_ART}`;

/** Where the wagging tail sits in the 1024px painting (TAIL_BOX in scripts/make-milt.ts). */
const TAIL = { left: 704 / 1024, top: 448 / 1024, width: 320 / 1024, height: 512 / 1024 };
const pct = (n: number) => `${(n * 100).toFixed(3)}%`;

/** `size` in px; leave it out to size him from CSS (the hero placements do). */
export function Milt({ pose, size, wag = false, className = '', style }: {
  pose: MiltPose;
  size?: number;
  wag?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span className={`milt ${className}`} style={{ ...(size ? { width: size, height: size } : null), ...style }} aria-hidden="true">
      {wag && pose === 'happy' ? (
        // The tail-less body; the strip paints the tail, so there's never a second one.
        <img src={art('happy-body@2x')} alt="" />
      ) : (
        <img src={art(pose)} srcSet={`${art(pose)} 1x, ${art(`${pose}@2x`)} 2x`} alt="" />
      )}
      {wag && pose === 'happy' && (
        <span
          className="milt-tail"
          style={{ left: pct(TAIL.left), top: pct(TAIL.top), width: pct(TAIL.width), height: pct(TAIL.height), backgroundImage: `url(${art('happy-tail')})` }}
        />
      )}
    </span>
  );
}
