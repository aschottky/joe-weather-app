// Home, from the design handoff: photo hero with Joe's
// call and the score ring, the 16-day strip, three best-window cards, and the teaser.

import { useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { localParts, type DayResult } from '../../engine/index.js';
import { HERO_PENDING, heroMediaFor, lightAt, welcomeMedia, windowPhotos } from '../art.js';
import { HeroCorner, ScoreRing } from '../components/Hero.js';
import { HeroMedia } from '../components/HeroMedia.js';
import { skyAtSpot, useHere } from '../skyNow.js';
import { DayTrack, Footer, JoeAvatar, Legend, todayIn, TopBar, WindowCard } from '../components/bits.js';
import { Milt } from '../components/Milt.js';
import { Researching } from '../components/Researching.js';
import { Switcher } from '../components/Switcher.js';
import { sourcesFor, useForecasts, useNow, useScored } from '../forecast.js';
import { bestPick, cardWhen, joeCall } from '../joeSays.js';
import { useAppState } from '../store.js';
import { prefsHref } from './Preferences.js';

export function Home() {
  const state = useAppState();
  const [refresh, setRefresh] = useState(0);
  const forecasts = useForecasts(state, refresh);
  const now = useNow();
  const items = useScored(state, forecasts, now);
  const [params, setParams] = useSearchParams();
  const [switching, setSwitching] = useState(false);
  const windowsRef = useRef<HTMLHeadingElement>(null);

  if (!state.activities.length) return <Welcome />;

  // The hero follows the chosen activity, or whichever has the best day ahead.
  const overall = bestPick(items);
  const item = items.find((i) => i.activity.id === params.get('a')) ?? overall?.item ?? items[0];
  if (!item) return <Welcome />;
  const call = joeCall(bestPick([item]), now);
  const bundle = item.forecast?.bundle;
  const tz = bundle?.tz ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const today = todayIn(tz);
  const days = (item.result?.days ?? []).slice(0, 16);
  const loading = !item.result && !item.forecast?.error;
  const failed = !item.result && !!item.forecast?.error;
  const spotSky = skyAtSpot(bundle, item.spot, now);

  const top = days
    .filter((d): d is DayResult & { score: number } => d.score !== null && d.score > 0)
    .sort((a, b) => b.score - a.score || a.date.localeCompare(b.date))
    .slice(0, 3);
  const photos = windowPhotos(item.profile.id, top.map((d) => lightAt(localParts(d.window!.peakStart, tz).hour)));

  const detail = (date?: string) => `/a/${item.activity.id}${date ? `?d=${date}` : ''}`;
  const title = `${item.profile.name} · ${item.spot.name}`;

  return (
    <>
      <section className="hero" aria-label="Joe's call">
        <HeroMedia media={loading ? HERO_PENDING : heroMediaFor(item.profile.id, spotSky?.sky)} />
        <div className="scrim" />
        <TopBar />
        <HeroCorner now={spotSky} prefix="Now at" />

        <ScoreRing score={call.score} loading={loading} />

        <div className="hero-content">
          {loading ? (
            <Researching activity={item.profile} spotName={item.spot.name} sources={sourcesFor(item.spot, state.activities)} />
          ) : failed ? (
            <>
              <div className="joe-row">
                <JoeAvatar mood="alert" />
                <span className="joe-tag">JOE HIT A SNAG · {item.profile.name.toUpperCase()}</span>
              </div>
              <p className="joe-call-text" aria-live="polite">
                The weather services aren’t answering.
                <br />
                <span className="highlight">Give it another go</span> in a moment.
              </p>
              <Milt pose="tangled" className="milt-hero milt-hero--snag" />
            </>
          ) : (
            <>
              <div className="joe-row">
                <JoeAvatar mood={call.tier ?? 'idle'} />
                <span className="joe-tag">JOE'S CALL · {item.profile.name.toUpperCase()}</span>
              </div>
              <p className="joe-call-text" aria-live="polite">
                {call.headline}
                {(call.highlight || call.rest) && <br />}
                {call.highlight && <span className="highlight">{call.highlight}</span>} {call.rest}
              </p>
            </>
          )}
          <div className="hero-actions">
            {failed ? (
              <button className="btn btn-primary" onClick={() => setRefresh((r) => r + 1)}>Try again</button>
            ) : !loading && (
              <button className="btn btn-primary" onClick={() => windowsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
                See best windows
              </button>
            )}
            <button className="btn btn-secondary" onClick={() => setSwitching(true)}>Change activity</button>
            <Link to={prefsHref(item.activity.id)} className="btn btn-secondary">Preferences</Link>
          </div>
        </div>
      </section>

      <div className="wrap" style={{ paddingTop: 0 }}>
        <div className="section-head">
          <h2 className="section-title">Your next 16 days</h2>
          <span className="context">
            {title}
            {item.forecast?.at ? ` · updated ${new Date(item.forecast.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : ''}
            {' · '}<Link to={prefsHref(item.activity.id)}>Preferences</Link>
          </span>
        </div>
        {loading ? (
          <div className="day-track" aria-label="Loading the next 16 days">
            {Array.from({ length: 12 }, (_, i) => <div key={i} className="day-card day-card--skeleton" style={{ animationDelay: `${i * 80}ms` }} />)}
          </div>
        ) : (
          <DayTrack days={days} today={today} hrefFor={(d) => detail(d.date)} />
        )}
        <Legend />

        <h2 className="section-title" id="best-windows" ref={windowsRef}>Best windows</h2>
        {top.length > 0 ? (
          <div className="best-windows-grid">
            {top.map((d, i) => (
              <WindowCard
                key={d.date}
                to={detail(d.date)}
                photo={photos[i]}
                score={d.score}
                title={title}
                when={cardWhen(d, tz)}
                tags={d.reasons.filter((r) => r.tone === 'good').slice(0, 3).map((r) => r.text)}
              />
            ))}
          </div>
        ) : (
          loading ? (
            <p className="muted" style={{ marginBottom: 28 }}>Joe’s checking the forecast…</p>
          ) : (
            <section className="card milt-card" style={{ marginBottom: 28 }}>
              <Milt pose="sleeping" size={110} />
              <div>
                <h3>Nothing worth it in the next two weeks</h3>
                <p>Milt’s napping until the weather turns. Joe’s keeping watch and will flag the first good window.</p>
              </div>
            </section>
          )
        )}

        <Teaser />
        <Footer />
      </div>

      {switching && <Switcher items={items} current={item.activity.id} onPick={(id) => { setParams({ a: id }); setSwitching(false); }} onClose={() => setSwitching(false)} />}
    </>
  );
}

function Teaser() {
  return (
    <div className="teaser">
      <div className="teaser-copy">
        <h3>Surf, hike, fish, hunt — Joe watches all of it.</h3>
        <p>Add another sport or spot and Joe folds in swell, tide, and daylight to call your next best window.</p>
        <div><Link className="btn btn-primary" to="/add">+ Add activity</Link></div>
      </div>
      <div className="teaser-image"><img src="/img/wave-surf.jpg" alt="Surf break" loading="lazy" /></div>
    </div>
  );
}

function Welcome() {
  const here = useHere();
  return (
    <>
      <section className="hero" aria-label="Welcome">
        <HeroMedia media={welcomeMedia(here?.sky)} />
        <div className="scrim" />
        <TopBar />
        <HeroCorner now={here} prefix="Right now in" />
        <div className="hero-content">
          <div className="joe-row">
            <JoeAvatar mood="send-it" />
            <span className="joe-tag">HI, I'M JOE · THAT'S MILT</span>
          </div>
          <p className="joe-call-text">
            Tell me what you do outside.
            <br />
            <span className="highlight">I’ll tell you when to go.</span>
          </p>
          <div className="hero-actions">
            <Link className="btn btn-primary" to="/start">Get started</Link>
            <Link className="btn btn-secondary" to="/how">How it works</Link>
          </div>
          <Milt pose="happy" wag className="milt-hero" />
        </div>
      </section>
      <div className="wrap" style={{ paddingTop: 0 }}>
        <Teaser />
        <Footer />
      </div>
    </>
  );
}
