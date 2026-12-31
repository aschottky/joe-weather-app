// Pieces of the photo/video hero shared by Home and the activity screen.

import { SKY_WORDS } from '../../sky.js';
import { tierFor } from '../art.js';
import type { SkyNow } from '../skyNow.js';
import { MotionToggle } from './HeroMedia.js';

/** Bottom-right of the hero: what the sky is doing (the reason for the footage) and the motion toggle. */
export function HeroCorner({ now, prefix }: { now: SkyNow | null; prefix: string }) {
  return (
    <div className="hero-corner">
      {now && (
        <span className="hero-live">
          <span className="live-dot" aria-hidden="true" />
          {now.place ? `${prefix} ${now.place}: ` : 'Right now: '}
          {SKY_WORDS[now.sky]}
          {now.tempF !== null ? ` · ${now.tempF}°F` : ''}
        </span>
      )}
      <MotionToggle />
    </div>
  );
}

/** Top-right score ring: the score and its tier, or "checking" while Joe researches. */
export function ScoreRing({ score, loading }: { score: number | null; loading: boolean }) {
  return (
    <div className={`score-ring ${loading ? 'checking' : ''}`} aria-label={score !== null ? `Score ${score}, ${tierFor(score).label}` : loading ? 'Checking' : 'No score yet'}>
      <div className="score-num">{loading ? '…' : score ?? '—'}</div>
      <div className="score-label">{loading ? 'CHECKING' : score !== null ? tierFor(score).label.toUpperCase() : '—'}</div>
    </div>
  );
}
