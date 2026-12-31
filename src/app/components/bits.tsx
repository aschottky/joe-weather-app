// Shared pieces from the design handoff: top bar, Joe's avatar + speech bubble,
// day cards, best-window photo cards, legend and reason chips.

import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import type { Chip, Confidence, DayResult } from '../../engine/index.js';
import { joeFace, tierClass, tierFor, type JoeMood, type WindowPhoto } from '../art.js';

const SUN_PATH = 'M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1';

export function TopBar() {
  return (
    <div className="topbar">
      <Link className="brand" to="/" aria-label="Joe Weather home">
        <div className="mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
            <circle cx="12" cy="12" r="4.5" />
            <path d={SUN_PATH} />
          </svg>
        </div>
        <span className="brand-name">Joe Weather</span>
      </Link>
      <nav className="tabs" aria-label="Main">
        <NavLink to="/" end className="tab-home">Home</NavLink>
        <NavLink to="/add">+ Add</NavLink>
        <NavLink to="/how"><span className="wide">How it works</span><span className="narrow">How</span></NavLink>
        <NavLink to="/settings">Settings</NavLink>
      </nav>
    </div>
  );
}

const MOOD_ALT: Record<JoeMood, string> = {
  'send-it': 'Joe, grinning', solid: 'Joe, smiling', meh: 'Joe, unconvinced', skip: 'Joe, waving it off',
  idle: 'Joe, thinking', alert: 'Joe, pointing something out',
};

/** Joe's face for a mood (send-it/solid/meh/skip follow the score tiers; idle and alert for everything else). */
export function JoeAvatar({ mood = 'idle', size }: { mood?: JoeMood; size?: number }) {
  const face = joeFace(mood);
  return (
    <div className="joe-bubble" style={size ? { width: size, height: size } : undefined}>
      <img src={face.src} srcSet={face.srcSet} alt={MOOD_ALT[mood]} />
    </div>
  );
}

/** Joe speaking: avatar plus a speech bubble. */
export function JoeSays({ children, mood = 'idle' }: { children: ReactNode; mood?: JoeMood }) {
  return (
    <div className="joe-row">
      <JoeAvatar mood={mood} />
      <div className="speech-bubble" aria-live="polite">{children}</div>
    </div>
  );
}

// ---------- Day cards ----------

const SHORT_DOW = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' });
const MONTH_DAY = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

export function dayLabels(date: string, today: string) {
  const d = new Date(`${date}T12:00:00Z`);
  return { label: date === today ? 'TODAY' : SHORT_DOW.format(d).toUpperCase(), date: MONTH_DAY.format(d) };
}

export const todayIn = (tz: string, now = Date.now()) => new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(new Date(now));

export function DayCardBody({ day, today }: { day: DayResult; today: string }) {
  const { label, date } = dayLabels(day.date, today);
  return (
    <>
      <div className="day-label">{label}</div>
      <div className="day-date">{date}</div>
      {day.score === null ? (
        <div className="day-dash">—</div>
      ) : (
        <>
          <div className="day-score">{day.score}</div>
          <div className="day-tier">{tierFor(day.score).label.toUpperCase()}</div>
        </>
      )}
    </>
  );
}

export const dayCardClass = (day: DayResult) => `day-card ${day.score === null ? 'day-card--today' : tierClass(day.score)}`;
const cardLabel = (day: DayResult) =>
  `${day.date}: ${day.score === null ? day.note ?? 'no score' : `${day.score}, ${tierFor(day.score).label}`}`;

/** Home: each day links to the activity's detail for that day. */
export function DayTrack({ days, today, hrefFor }: { days: DayResult[]; today: string; hrefFor: (d: DayResult) => string }) {
  return (
    <div className="day-track">
      {days.map((day) => (
        <Link key={day.date} to={hrefFor(day)} className={dayCardClass(day)} aria-label={cardLabel(day)} title={day.note}>
          <DayCardBody day={day} today={today} />
        </Link>
      ))}
    </div>
  );
}

/** Detail page: the same cards, as a day picker. */
export function DayPicker({ days, today, selected, onSelect }: { days: DayResult[]; today: string; selected: string; onSelect: (d: string) => void }) {
  return (
    <div className="day-track" role="group" aria-label="Pick a day">
      {days.map((day) => (
        <button key={day.date} type="button" className={dayCardClass(day)} aria-pressed={day.date === selected} aria-label={cardLabel(day)} onClick={() => onSelect(day.date)}>
          <DayCardBody day={day} today={today} />
        </button>
      ))}
    </div>
  );
}

export function Legend() {
  return (
    <div className="legend">
      <span><span className="dot" style={{ background: 'var(--sand)' }} />Skip &lt;50</span>
      <span><span className="dot" style={{ background: 'var(--slate)' }} />Meh 50+</span>
      <span><span className="dot" style={{ background: 'var(--teal)' }} />Solid 70+</span>
      <span><span className="dot" style={{ background: 'var(--amber)' }} />Golden 85+</span>
      <span><span className="dot dash" />No window (not free, or no data yet)</span>
    </div>
  );
}

// ---------- Best-window photo card ----------

export function WindowCard({ to, photo, score, title, when, tags }: {
  to: string; photo: WindowPhoto; score: number; title: string; when: string; tags: string[];
}) {
  return (
    <Link to={to} className="window-card">
      <img src={photo.src} alt="" loading="lazy" style={{ objectPosition: photo.position, transform: photo.flip ? 'scaleX(-1)' : undefined }} />
      {photo.tint && <div className={`light-wash light-${photo.tint}`} />}
      <div className="window-tint" />
      <div className="window-score">{score}</div>
      <div className="window-pill">{tierFor(score).label}</div>
      <div className="window-info">
        <h3>{title}</h3>
        <div className="window-when">{when}</div>
        {tags.length > 0 && (
          <div className="window-tags">
            {tags.map((t) => <span key={t} className="tag">{t}</span>)}
          </div>
        )}
      </div>
    </Link>
  );
}

// ---------- Reason chips ----------

const ICON = { good: '✓', bad: '✗', caution: '!' } as const;
const SR = { good: 'Good: ', bad: 'Problem: ', caution: 'Heads up: ' } as const;

export function Chips({ chips, max = 6 }: { chips: Chip[]; max?: number }) {
  if (!chips.length) return null;
  return (
    <div className="chips">
      {chips.slice(0, max).map((c, i) => (
        <span key={i} className={`chip ${c.tone}`}>
          <span className="ic" aria-hidden="true">{ICON[c.tone]}</span>
          <span className="visually-hidden">{SR[c.tone]}</span>
          {c.text}
        </span>
      ))}
    </div>
  );
}

export function ConfidenceNote({ confidence }: { confidence: Confidence | null }) {
  return confidence ? <span className="conf">{confidence} confidence</span> : null;
}

export function TierDot({ score }: { score: number | null | undefined }) {
  return score === null || score === undefined
    ? <span className="tier-dot empty">—</span>
    : <span className={`tier-dot ${tierClass(score)}`}>{score}</span>;
}

export function Footer() {
  return (
    <footer className="legal">
      Weather data by <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a> · NOAA · USGS · NRCS. Forecasts can be wrong; check conditions before you go.
      {' · '}<Link to="/privacy">Privacy</Link>
    </footer>
  );
}
