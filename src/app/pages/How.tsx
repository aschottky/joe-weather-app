// "How it works": three short demos built from the app's own components (src/app/demos/),
// then every face Joe makes and every pose of Milt's, with when each one shows up.

import { Link } from 'react-router-dom';
import type { JoeMood, TierKey } from '../art.js';
import { JoeAvatar } from '../components/bits.js';
import { DemoPlayer } from '../demos/DemoPlayer.js';
import { DAYS_DEMO, DaysDemo, SCORE_DEMO, ScoreDemo, SETUP_DEMO, SetupDemo } from '../demos/demos.js';
import { Milt, type MiltPose } from '../components/Milt.js';
import { Page } from '../components/Page.js';

const SECTIONS = [
  {
    demo: SETUP_DEMO,
    render: SetupDemo,
    text: 'Pick what you do and where you do it. Joe only asks what matters for that spot, then reads the forecasts, tides, buoys and warnings for you.',
  },
  {
    demo: SCORE_DEMO,
    render: ScoreDemo,
    text: 'Every hour gets graded on what matters for your activity: swell, wind, tide, light and more. The grades multiply, so one bad factor can sink a great-looking day, and official warnings veto it.',
  },
  {
    demo: DAYS_DEMO,
    render: DaysDemo,
    text: 'Every day gets a score from 0 to 100. Tap one and the picture shows that day’s weather, with Joe’s face giving his verdict before you read a word.',
  },
];

const JOE_FACES: { mood: JoeMood; name: string; tier?: [TierKey, string]; text: string }[] = [
  { mood: 'send-it', name: 'Grinning', tier: ['send-it', 'Golden · 85+'], text: 'A day worth clearing your calendar for.' },
  { mood: 'solid', name: 'Smiling', tier: ['solid', 'Solid · 70+'], text: 'A good one. Worth the trip.' },
  { mood: 'meh', name: 'Unconvinced', tier: ['meh', 'Meh · 50+'], text: 'Go if you’re itching to, but don’t expect much.' },
  { mood: 'skip', name: 'Waving it off', tier: ['skip', 'Skip · under 50'], text: 'Not worth it. Stay home, or try another day.' },
  { mood: 'idle', name: 'Thinking', text: 'Reading the reports while your forecast loads, or there’s no call to make yet.' },
  { mood: 'alert', name: 'Pointing it out', text: 'A weather warning touches your window, or the weather services aren’t answering.' },
];

const MILT_POSES: { pose: MiltPose; wag?: boolean; name: string; text: string }[] = [
  { pose: 'happy', wag: true, name: 'Happy', text: 'Tail going on the welcome screen. He’s ready when you are.' },
  { pose: 'sniffing', name: 'Sniffing', text: 'Nose down, tracking the reports while Joe reads them.' },
  { pose: 'alert', name: 'On alert', text: 'An official warning or a hard no-go overlaps your window. Check before you go.' },
  { pose: 'snow', name: 'In the snow', text: 'Snow in the forecast: his favorite kind of day, whatever the score says.' },
  { pose: 'sleeping', name: 'Napping', text: 'Nothing worth it in the next two weeks, so he naps until the weather turns.' },
  { pose: 'tangled', name: 'Tangled up', text: 'Something went wrong, like the weather services not answering. Give it a moment.' },
];

export function How() {
  return (
    <Page>
      <h1 className="page-title">How Joe works</h1>
      <p className="how-intro">
        Three short demos. Each plays on its own while it’s on screen; tap a step to jump to it, or pause any time.
      </p>
      {SECTIONS.map(({ demo, render, text }, i) => (
        <section key={demo.title} className="how-section">
          <DemoPlayer id={`how-${i}`} title={demo.title} text={text} duration={demo.duration} chapters={demo.chapters} render={render} />
        </section>
      ))}
      <section className="how-section" aria-labelledby="cast-h">
        <h2 id="cast-h">Meet Joe and Milt</h2>
        <p className="how-lead">
          Joe’s face tells you his call before you read a word. Milt, Joe’s Saint Bernard, shows up when something’s going on.
        </p>
        <h3 className="cast-h">Joe’s faces</h3>
        <ul className="cast-grid">
          {JOE_FACES.map((f) => (
            <li key={f.mood} className="cast-card">
              <JoeAvatar mood={f.mood} size={150} />
              <h4>{f.name}</h4>
              {f.tier && <span className={`cast-tier tier-${f.tier[0]}`}>{f.tier[1]}</span>}
              <p>{f.text}</p>
            </li>
          ))}
        </ul>
        <h3 className="cast-h">Milt’s moods</h3>
        <ul className="cast-grid">
          {MILT_POSES.map((m) => (
            <li key={m.pose} className="cast-card cast-card--milt">
              <Milt pose={m.pose} wag={m.wag} size={200} />
              <h4>{m.name}</h4>
              <p>{m.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <div className="how-section milt-card">
        <Milt pose="happy" wag size={120} />
        <div>
          <h2>Ready when you are</h2>
          <p style={{ marginBottom: 12 }}>Milt certainly is.</p>
          <Link to="/add" className="btn btn-primary">+ Add an activity</Link>
        </div>
      </div>
    </Page>
  );
}
