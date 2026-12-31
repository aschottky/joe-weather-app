// "Which activity?" dialog: every activity with its best upcoming score, plus + Add.
// Used by the hero's "Change activity" button on Home and on the activity screen.

import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { tileFor } from '../art.js';
import type { ScoredActivity } from '../forecast.js';
import { bestPick } from '../joeSays.js';
import { TierDot } from './bits.js';

export function Switcher({ items, current, onPick, onClose }: { items: ScoredActivity[]; current: string; onPick: (id: string) => void; onClose: () => void }) {
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    first.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="switcher-backdrop" onClick={onClose}>
      <div className="switcher" role="dialog" aria-modal="true" aria-labelledby="switch-h" onClick={(e) => e.stopPropagation()}>
        <h2 id="switch-h">Which activity?</h2>
        <div className="switch-list">
          {items.map((i, n) => {
            const best = bestPick([i]);
            return (
              <button key={i.activity.id} ref={n === 0 ? first : undefined} className="switch-item" aria-current={i.activity.id === current} onClick={() => onPick(i.activity.id)}>
                <img src={tileFor(i.profile.id)} alt="" />
                <span>
                  <strong>{i.profile.name}</strong>
                  <span className="sub">{i.spot.name}</span>
                </span>
                <TierDot score={best?.day.score} />
              </button>
            );
          })}
          <Link to="/add" className="switch-item">
            <img src="/img/wave-surf.jpg" alt="" />
            <span><strong>+ Add activity</strong><span className="sub">Another sport or spot</span></span>
            <span />
          </Link>
        </div>
      </div>
    </div>
  );
}
