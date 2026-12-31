// The "How it works" demos. Each is a pure function of t (seconds), drawn on the 800×500
// stage with the app's real components (MOTION.md: real components only). The numbers are
// a worked example, not a live forecast.

import type { ReactNode } from 'react';
import type { Chip, DayResult } from '../../engine/index.js';
import type { JoeMood } from '../art.js';
import { Chips, DayCardBody, dayCardClass, JoeAvatar } from '../components/bits.js';
import { Compass } from '../components/controls.js';
import { Milt } from '../components/Milt.js';
import { ScoreRing } from '../components/Hero.js';
import { Finger, type Chapter } from './DemoPlayer.js';
import { at, easeInOut, enter, finger, keyed, lerp, prog, typed } from './motion.js';

// ---------- shared pieces ----------

/** A scene: drifts in from the right, out to the left (MOTION.md scene change). */
function Scene({ t, from, to, className, children }: { t: number; from: number; to: number; className?: string; children: ReactNode }) {
  if (t < from || t >= to) return null;
  const inP = prog(t, from, 0.5);
  const outP = prog(t, to - 0.4, 0.4);
  return (
    <div className={`demo-scene ${className ?? ''}`} style={{ opacity: Math.min(inP, 1 - outP), transform: `translateX(${((1 - inP) * 16 - outP * 16).toFixed(1)}px)` }}>
      {children}
    </div>
  );
}

/** Joe's face, crossfading between moods in 300 ms (MOTION.md). */
function JoeFace({ t, moods, size }: { t: number; moods: [number, JoeMood][]; size: number }) {
  let i = 0;
  moods.forEach(([time], k) => { if (t >= time) i = k; });
  const prev = moods[Math.max(0, i - 1)][1];
  return (
    <div className="demo-face" style={{ width: size, height: size }}>
      <JoeAvatar mood={prev} size={size} />
      <div className="demo-face-top" style={{ opacity: i === 0 ? 1 : prog(t, moods[i][0], 0.3) }}>
        <JoeAvatar mood={moods[i][1]} size={size} />
      </div>
    </div>
  );
}

/** The setup screen's Next button, greyed out until the step is answered. */
const NextButton = ({ on }: { on: boolean }) => (
  <div className="btn btn-primary demo-next" style={{ opacity: on ? 1 : 0.4 }}>Next</div>
);

/** Fade in at `a`, out at `b`. */
const win = (t: number, a: number, b: number) => Math.min(prog(t, a, 0.3), 1 - prog(t, b, 0.3));
const chip = (text: string, tone: Chip['tone']) => ({ key: 'alert', text, tone }) as Chip;

// ---------- 1. Setting up ----------

export const SETUP_DEMO = {
  title: 'Setting up',
  duration: 19,
  chapters: [
    { at: 0, label: 'Pick what you do' },
    { at: 4.4, label: 'Tell Joe where' },
    { at: 8.2, label: 'One quick question' },
    { at: 11.8, label: 'Joe reads every report' },
  ] as Chapter[],
};

const TILES: [string, string][] = [['Surfing', 'wave-surf'], ['Hiking', 'ridge-hike'], ['Fishing', 'fishing'], ['Skiing & snowboarding', 'skiing']];
const REPORTS = ['Wind, rain & temperature', 'Swell & waves', 'Tides from NOAA', 'Nearest buoy readings', 'Weather alerts from the NWS', 'Scoring every hour for surfing'];

export function SetupDemo(t: number) {
  const f = finger(t, [[0, 420, 520], [2.2, 125, 236], [3.2, 311, 236], [6.9, 260, 287], [9.9, 92, 318]], 0.7);
  const show = Math.max(win(t, 1.3, 3.8), win(t, 6.0, 7.5), win(t, 9.0, 10.6));
  const done = t >= 16;
  return (
    <>
      <Scene t={t} from={0} to={4.4}>
        <div className="demo-joe" style={enter(prog(t, 0.1))}>
          <JoeAvatar mood="send-it" size={72} />
          <div className="speech-bubble">Hey, I’m Joe. What do you like to do outside?</div>
        </div>
        {TILES.map(([name, img], i) => (
          <div key={name} className={`tile ${(i === 0 && t >= 2.2) || (i === 1 && t >= 3.2) ? 'selected' : ''}`} style={{ left: 40 + i * 186, top: 150, ...enter(prog(t, 0.5 + i * 0.08)) }}>
            <img src={`/img/${img}.jpg`} alt="" />
            <div className="tint" />
            <div className="check"><svg viewBox="0 0 24 24"><path d="M4 12l5 5L20 6" /></svg></div>
            <div className="name">{name}</div>
          </div>
        ))}
        <NextButton on={t >= 2.2} />
      </Scene>

      <Scene t={t} from={4.4} to={8.2}>
        <div className="demo-joe" style={enter(prog(t, 4.5))}>
          <JoeAvatar mood="idle" size={72} />
          <div className="speech-bubble">Where do you surf and hike?</div>
        </div>
        <div className="setup-card" style={{ top: 150, ...enter(prog(t, 4.7)) }}>
          <h3>Find your spot</h3>
          <div className="text-input demo-input">
            {t < 7.2 ? typed('Ocean Beach', t, 5.0) : 'Ocean Beach, San Francisco'}
            <span className="caret" style={{ opacity: t < 7.2 && Math.floor(t * 2) % 2 === 0 ? 1 : 0 }} />
          </div>
          {t >= 7.2 && <div style={enter(prog(t, 7.2))}><Chips chips={[chip('Tide station 2 km away', 'good'), chip('Wave buoy nearby', 'good')]} /></div>}
        </div>
        {t >= 6.0 && t < 7.2 && (
          <div className="demo-results" style={{ top: 262, ...enter(prog(t, 6.0, 0.4)) }}>
            <div className={t >= 6.9 ? 'on' : ''}><strong>Ocean Beach</strong>San Francisco, California</div>
            <div><strong>Ocean Beach</strong>New London, Connecticut</div>
          </div>
        )}
        <NextButton on={t >= 7.2} />
      </Scene>

      <Scene t={t} from={8.2} to={11.8}>
        <div className="demo-joe" style={enter(prog(t, 8.3))}>
          <JoeAvatar mood="idle" size={72} />
          <div className="speech-bubble">One quick thing about Ocean Beach.</div>
        </div>
        <div className="setup-card" style={{ top: 150, ...enter(prog(t, 8.5)) }}>
          <h3>Which way does the beach face?</h3>
          <p>Stand on the sand and look at the water. That’s how I tell offshore wind from onshore.</p>
          <Compass label="Beach faces" value={t >= 9.9 ? 270 : undefined} onChange={() => undefined} center="WATER" />
        </div>
        <NextButton on={t >= 9.9} />
      </Scene>

      <Scene t={t} from={11.8} to={99} className="demo-dark">
        <div style={{ position: 'absolute', inset: '0 170px 40px 44px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div className="joe-row" style={{ marginBottom: 18 }}>
            <div className={done ? '' : 'joe-researching'}><JoeFace t={t} moods={[[0, 'idle'], [16, 'send-it']]} size={84} /></div>
            <span className="joe-tag">{done ? 'JOE’S CALL · SURFING' : 'JOE’S ON IT · SURFING'}</span>
          </div>
          {!done ? (
            <>
              <p className="joe-call-text" style={{ marginBottom: 18 }}>Hang tight. <span className="highlight">I’m reading the reports.</span></p>
              <ol className="research-list" style={{ opacity: 1 - prog(t, 15.6, 0.4) }}>
                {REPORTS.map((r, i) => {
                  const start = 12.3 + i * 0.55;
                  return (
                    <li key={r} className={t >= start + 0.55 ? 'done' : t >= start ? 'active' : ''}>
                      <span className="tick" />
                      {r}
                    </li>
                  );
                })}
              </ol>
            </>
          ) : (
            <p className="joe-call-text" style={enter(prog(t, 16))}>
              Clear your calendar.
              <br />
              <span className="highlight">Saturday, 7–11am</span> is your best surf.
            </p>
          )}
        </div>
        {done && <div style={{ opacity: prog(t, 16, 0.5) }}><ScoreRing score={Math.round(91 * prog(t, 16.1, 0.9))} loading={false} /></div>}
        {/* Milt sniffs his way across while Joe reads, then sits and wags (as in the app). */}
        {!done ? (
          <Milt
            pose="sniffing"
            size={170}
            style={{ position: 'absolute', top: 300, left: lerp(640, 540, prog(t, 12.0, 3.8, easeInOut)), transform: `translateY(${(Math.sin(t * 7) * 2).toFixed(1)}px)`, opacity: prog(t, 12.0, 0.5) }}
          />
        ) : (
          <Milt pose="happy" wag size={170} style={{ position: 'absolute', top: 300, left: 570, ...enter(prog(t, 16, 0.5)) }} />
        )}
      </Scene>

      <Finger t={t} x={f.x} y={f.y} taps={[2.2, 3.2, 6.9, 9.9]} show={show} />
    </>
  );
}

// ---------- 2. How a day is scored ----------

export const SCORE_DEMO = {
  title: 'How Joe scores a day',
  duration: 16.5,
  chapters: [
    { at: 0, label: 'Every factor gets a grade' },
    { at: 3.4, label: 'Grades combine into one score' },
    { at: 7.0, label: 'One bad factor sinks the day' },
    { at: 11.2, label: 'Warnings veto it outright' },
  ] as Chapter[],
};

interface Factor { name: string; text: string; grade: number; later?: [number, string, number] }
const FACTORS: Factor[] = [
  { name: 'Swell', text: '4 ft @ 13s from the west', grade: 0.95 },
  { name: 'Wind', text: 'Offshore, 6 mph', grade: 0.9, later: [7.4, 'Onshore, 18 mph', 0.25] },
  { name: 'Tide', text: 'Mid tide, rising', grade: 0.8 },
  { name: 'Daylight', text: 'Sunrise 7:12am', grade: 1 },
];
const gradeColor = (g: number) => (g >= 0.75 ? 'var(--teal)' : g >= 0.5 ? 'var(--slate)' : 'var(--coral)');

export function ScoreDemo(t: number) {
  const grades = FACTORS.map((f, i) =>
    keyed(t, [[0, 0], [1.3 + i * 0.35, f.grade], ...(f.later ? [[f.later[0], f.later[2]] as [number, number]] : [])], 0.7),
  );
  // The engine's rule in one line: a weighted geometric mean (equal weights here), so the
  // weakest grade drags the whole day down; a warning zeroes it.
  const geo = Math.pow(grades.reduce((a, g) => a * Math.max(g, 0.001), 1), 1 / grades.length);
  const raw = Math.round(100 * geo * prog(t, 3.6, 1.0));
  const score = Math.round(raw * (1 - prog(t, 11.9, 0.8)));
  const vetoed = t >= 11.8;
  const chips =
    t < 7.4 ? [chip('Swell 4 ft @ 13s', 'good'), chip('Offshore 6 mph', 'good'), chip('Mid tide, rising', 'good')]
    : t < 11.8 ? [chip('Onshore 18 mph', 'bad'), chip('Swell 4 ft @ 13s', 'good'), chip('Mid tide, rising', 'good')]
    : [chip('High Surf Warning', 'bad'), chip('Onshore 18 mph', 'bad')];
  const note = at(t, [[0, ''], [7.6, 'Joe multiplies the grades together, so the weakest one counts most.'], [11.9, 'A warning sets the score to zero, however good the rest looks.']]);

  return (
    <>
      <div style={{ position: 'absolute', left: 40, top: 30, ...enter(prog(t, 0.2)) }}>
        <span className="joe-tag">SATURDAY · OCEAN BEACH</span>
        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 28, margin: '4px 0 0' }}>Surfing, 7–11am</h3>
      </div>
      {t >= 11.2 && <div className="demo-alert" style={{ left: 330, top: 40, ...enter(prog(t, 11.3)) }}>NWS: HIGH SURF WARNING</div>}

      <div className="demo-factors" style={{ opacity: vetoed ? 1 - 0.55 * prog(t, 11.9, 0.6) : 1 }}>
        {FACTORS.map((f, i) => {
          const g = grades[i];
          const text = f.later && t >= f.later[0] ? f.later[1] : f.text;
          return (
            <div key={f.name} className="demo-factor" style={enter(prog(t, 0.6 + i * 0.09))}>
              <div className="row1">
                <strong>{f.name}</strong>
                <span className="val">{text}</span>
              </div>
              <div className="bar"><span style={{ width: `${(g * 100).toFixed(1)}%`, background: gradeColor(g) }} /></div>
            </div>
          );
        })}
      </div>
      {note && <p className="demo-note" key={note} style={{ top: 352, ...enter(prog(t, note.startsWith('A ') ? 11.9 : 7.6)) }}>{note}</p>}

      {t >= 3.4 && <div style={{ opacity: prog(t, 3.4, 0.5) }}><ScoreRing score={score} loading={false} /></div>}
      {t >= 4.6 && (
        <div style={{ position: 'absolute', left: 520, top: 160, width: 250, ...enter(prog(t, 4.6)) }}>
          <JoeFace t={t} moods={[[0, 'send-it'], [8.2, 'meh'], [12.2, 'alert']]} size={96} />
          <div style={{ marginTop: 16 }}><Chips chips={chips} /></div>
        </div>
      )}
    </>
  );
}

// ---------- 3. Your next 16 days ----------

export const DAYS_DEMO = {
  title: 'Your next 16 days',
  duration: 15.5,
  chapters: [
    { at: 0, label: 'Two weeks at a glance' },
    { at: 3.0, label: 'Tap any day' },
    { at: 6.8, label: 'The picture follows the forecast' },
    { at: 10.4, label: 'Joe’s face says it first' },
  ] as Chapter[],
};

const POSTER = {
  partly: '/video/clip/cNUOauKdyAr-v1.jpg',
  clear: '/video/clip/p12628499-v1.jpg',
  rain: '/video/clip/p5285842-v1.jpg',
  fog: '/video/clip/p2675510-v1.jpg',
};
const day = (date: string, score: number | null): DayResult => ({ date, score, label: null, window: null, confidence: null, reasons: [] });
const WEEK = [day('2026-10-05', null), day('2026-10-06', 48), day('2026-10-07', 62), day('2026-10-08', 35), day('2026-10-09', 78), day('2026-10-10', 91), day('2026-10-11', 84)];
const PICKS: { at: number; i: number; sky: keyof typeof POSTER; mood: JoeMood; tag: string; head: string; hi: string; rest: string }[] = [
  { at: 0, i: 0, sky: 'partly', mood: 'idle', tag: 'JOE’S CALL · SURFING', head: 'Here’s your next two weeks', hi: '', rest: 'at Ocean Beach.' },
  { at: 3.6, i: 5, sky: 'clear', mood: 'send-it', tag: 'JOE’S CALL · SURFING · SATURDAY', head: 'Clear your calendar.', hi: '7–11am', rest: 'on Saturday. Go.' },
  { at: 7.4, i: 1, sky: 'rain', mood: 'skip', tag: 'JOE’S CALL · SURFING · TUESDAY', head: 'I’d skip it.', hi: 'Rain all day', rest: 'on Tuesday.' },
  { at: 10.8, i: 6, sky: 'fog', mood: 'solid', tag: 'JOE’S CALL · SURFING · SUNDAY', head: 'Looks solid.', hi: 'Fog burns off by 10', rest: 'on Sunday.' },
];
const cardX = (i: number) => 28 + i * 108 + 48;

export function DaysDemo(t: number) {
  const pick = at(t, PICKS.map((p) => [p.at, p] as [number, (typeof PICKS)[number]]));
  const f = finger(t, [[0, 400, 520], ...PICKS.slice(1).map((p) => [p.at, cardX(p.i), 386] as [number, number, number])], 0.8);
  const score = t < 3.6 ? null : Math.round(keyed(t, [[0, 0], [3.6, 91], [7.4, 48], [10.8, 84]], 0.8));
  const textP = prog(t, pick.at, 0.5);
  const pulse = 1 + 0.06 * Math.sin(Math.PI * prog(t, 2.0, 0.8, (x) => x));
  return (
    <>
      <div className="demo-hero">
        {PICKS.map((p, k) => <img key={p.at} src={POSTER[p.sky]} alt="" style={{ opacity: k === 0 ? 1 : prog(t, p.at, 1.4) }} />)}
        <div className="scrim" />
        {score !== null && <ScoreRing score={score} loading={false} />}
        <div className="call">
          <div className="joe-row">
            <JoeFace t={t} moods={PICKS.map((p) => [p.at, p.mood] as [number, JoeMood])} size={64} />
            <span className="joe-tag" key={pick.tag} style={enter(textP, 6)}>{pick.tag}</span>
          </div>
          <p className="joe-call-text" key={pick.head} style={enter(textP)}>
            {pick.head}
            <br />
            {pick.hi && <span className="highlight">{pick.hi}</span>} {pick.rest}
          </p>
        </div>
      </div>

      <div className="day-track" style={{ top: 330 }}>
        {WEEK.map((d, i) => (
          <div
            key={d.date}
            className={`${dayCardClass(d)} ${pick.i === i && t >= 3.6 ? 'sel' : ''}`}
            style={{ ...enter(prog(t, 0.4 + i * 0.09)), ...(i === 5 && t < 3.0 ? { transform: `scale(${pulse.toFixed(3)})` } : null) }}
          >
            <DayCardBody day={d} today="2026-10-05" />
          </div>
        ))}
      </div>

      <Finger t={t} x={f.x} y={f.y} taps={PICKS.slice(1).map((p) => p.at)} show={Math.max(win(t, 2.8, 4.2), win(t, 6.6, 8.0), win(t, 10.0, 11.4))} />
    </>
  );
}

