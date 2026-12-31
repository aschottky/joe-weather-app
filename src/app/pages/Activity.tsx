// One activity at one spot, a day at a time. Same hero as Home: the footage follows the chosen
// day's sky (right now for today, else the forecast at its best window), with Joe's face and
// his call for that day. Below it: the day picker, the reasons and the hour-by-hour.

import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { clock, dayName, localParts, resolveFactors, type DayResult, type HourScore } from '../../engine/index.js';
import { HERO_PENDING, heroMediaFor, tierFor, type JoeMood } from '../art.js';
import { Chips, ConfidenceNote, DayPicker, Footer, JoeAvatar, JoeSays, todayIn, TopBar } from '../components/bits.js';
import { HeroCorner, ScoreRing } from '../components/Hero.js';
import { HeroMedia } from '../components/HeroMedia.js';
import { HourlyChart } from '../components/HourlyChart.js';
import { Page } from '../components/Page.js';
import { Milt } from '../components/Milt.js';
import { Researching } from '../components/Researching.js';
import { Switcher } from '../components/Switcher.js';
import { sourcesFor, useForecasts, useNow, useScored } from '../forecast.js';
import { bestPick, dayCall, relativeDay } from '../joeSays.js';
import { skyOnDay } from '../skyNow.js';
import { useAppState } from '../store.js';
import { prefsHref } from './Preferences.js';

export function Activity() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const state = useAppState();
  const [refresh, setRefresh] = useState(0);
  const forecasts = useForecasts(state, refresh);
  const now = useNow();
  const items = useScored(state, forecasts, now);
  const item = items.find((i) => i.activity.id === id);
  const detailRef = useRef<HTMLElement>(null);
  const [switching, setSwitching] = useState(false);
  const navigate = useNavigate();

  const days = (item?.result?.days ?? []).slice(0, 16);
  // A day from the link, else the best upcoming day (else the first).
  const asked = params.get('d');
  const date = asked && days.some((d) => d.date === asked) ? asked : (item && bestPick([item])?.day.date) ?? days[0]?.date;
  const day = days.find((d) => d.date === date);
  const bundle = item?.forecast?.bundle;

  const dayHours: HourScore[] = useMemo(() => {
    if (!item?.result || !bundle || !date) return [];
    const shift = item.profile.night ? 12 * 3600 : 0;
    return item.result.hours.filter((h) => localParts(h.t - shift, bundle.tz).date === date);
  }, [item, bundle, date]);

  if (!state.activities.find((a) => a.id === id)) {
    return (
      <Page>
        <JoeSays mood="skip">That activity isn’t here any more.</JoeSays>
        <p style={{ marginTop: 20 }}><Link to="/" className="btn btn-outline">Back home</Link></p>
      </Page>
    );
  }
  if (!item) return null;
  const tz = bundle?.tz ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const specs = resolveFactors(item.profile, item.spot, { skill: item.activity.skill, overrides: item.activity.overrides });
  const loading = !item.result && !item.forecast?.error;
  const failed = !item.result && !!item.forecast?.error;

  // The footage and the corner caption follow the chosen day's sky.
  const { sky, at, today } = skyOnDay(bundle, item.spot, day, now, item.profile.night ? 22 : 12);
  const rel = day ? relativeDay(day.date, tz, now) : '';
  const skyWhen = today || at === null ? 'Now at' : `${rel} ${clock(at, tz)} at`;
  const call = day ? dayCall(item, day, now) : null;
  // Milt's on alert for real hazards only: official NWS warnings over the day (or its window)
  // and thunderstorm risk. Other no-gos (no snow base, too calm) stay in the reasons.
  const span = day?.window ? [day.window.start, day.window.end] : dayHours.length ? [dayHours[0].t, dayHours[dayHours.length - 1].t + 3600] : null;
  const alerts = [
    ...new Set([
      ...(span ? (bundle?.alerts ?? []).filter((a) => a.onset < span[1] && a.ends > span[0]).map((a) => a.event) : []),
      ...(day?.reasons ?? []).filter((r) => r.key === 'lightning' && r.tone === 'bad').map((r) => r.text),
    ]),
  ];

  return (
    <>
      <section className="hero" aria-label={`Joe's call: ${item.profile.name}${rel ? `, ${rel}` : ''}`}>
        <HeroMedia media={loading ? HERO_PENDING : heroMediaFor(item.profile.id, sky?.sky)} />
        <div className="scrim" />
        <TopBar />
        <HeroCorner now={sky} prefix={skyWhen} />
        <ScoreRing score={day?.score ?? null} loading={loading} />

        <div className="hero-content">
          {loading ? (
            <Researching activity={item.profile} spotName={item.spot.name} sources={sourcesFor(item.spot, state.activities)} />
          ) : failed || !day || !call ? (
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
                <JoeAvatar mood={verdictMood(day)} />
                <span className="joe-tag">JOE'S CALL · {item.profile.name.toUpperCase()} · {rel.toUpperCase()}</span>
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
              <button className="btn btn-primary" onClick={() => detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
                Hour by hour
              </button>
            )}
            <button className="btn btn-secondary" onClick={() => setSwitching(true)}>Change activity</button>
            <Link to={prefsHref(item.activity.id)} className="btn btn-secondary">Preferences</Link>
          </div>
        </div>
      </section>

      <div className="wrap" style={{ paddingTop: 0 }}>
        <div className="section-head">
          <h2 className="section-title">Pick a day</h2>
          <span className="context">
            {item.profile.name} · {item.spot.name} · {item.activity.skill} · <Link to={prefsHref(item.activity.id)}>Preferences</Link>
          </span>
        </div>
        {loading ? (
          <div className="day-track" aria-label="Loading the next 16 days">
            {Array.from({ length: 12 }, (_, i) => <div key={i} className="day-card day-card--skeleton" style={{ animationDelay: `${i * 80}ms` }} />)}
          </div>
        ) : (
          days.length > 0 && <DayPicker days={days} today={todayIn(tz)} selected={date!} onSelect={(d) => setParams({ d }, { replace: true })} />
        )}

        {/* Milt keeps watch: official warnings and hard no-gos for the chosen day's window. */}
        {day && alerts.length > 0 && (
          <section className="card milt-card milt-card--alert" style={{ marginTop: 18 }}>
            <Milt pose="alert" size={104} />
            <div>
              <h3>Milt’s on alert: {alerts.join(' · ')}</h3>
              <p>{day.score === 0 ? 'That rules this window out.' : 'It overlaps your window.'} Check the official warning before you go.</p>
            </div>
          </section>
        )}
        {day && sky?.sky === 'snow' && (
          <section className="card milt-card" style={{ marginTop: 18 }}>
            <Milt pose="snow" size={96} />
            <div>
              <h3>Snow in the forecast</h3>
              <p>Milt’s favorite kind of day, whatever the score says.</p>
            </div>
          </section>
        )}

        {day && bundle && (
          <section ref={detailRef} className="card verdict" aria-labelledby="day-h" style={{ marginTop: 18 }}>
            <h3 id="day-h">{dayName(day.date)}, hour by hour</h3>
            {day.score !== null && (
              <div className="verdict-score">
                <span className="num">{day.score}</span>
                <span className="label">{tierFor(day.score).label}</span>
                <ConfidenceNote confidence={day.confidence} />
              </div>
            )}
            <Chips chips={day.reasons} />
            {dayHours.length > 0 && <HourlyChart hours={dayHours} day={day} specs={specs} tz={tz} />}
            <p className="prefs-nudge">
              Scores feel off? <Link to={prefsHref(item.activity.id)}>Tell Joe what a good day looks like for you</Link>
            </p>
          </section>
        )}

        {bundle && (
          <p className="tiny muted" style={{ marginTop: 18, lineHeight: 1.6 }}>
            {bundle.alerts?.map((a) => <span key={a.event + a.onset}>NWS: {a.event}. </span>)}
            {bundle.notes?.map((n) => <span key={n}>{n}. </span>)}
            Sources: {[...new Set(Object.values(bundle.sources))].join(' · ')}
            {bundle.snowBase ? ` · ${bundle.snowBase.station} (${bundle.snowBase.date})` : ''}
          </p>
        )}
        <Footer />
      </div>

      {switching && (
        <Switcher
          items={items}
          current={item.activity.id}
          onPick={(next) => { setSwitching(false); navigate(`/a/${next}`); }}
          onClose={() => setSwitching(false)}
        />
      )}
    </>
  );
}

/** Joe's face for a day: pointing if a weather alert touches the window, else the score tier. */
function verdictMood(day: DayResult): JoeMood {
  if (day.reasons.some((r) => r.key === 'alert')) return 'alert';
  return day.score === null ? 'idle' : tierFor(day.score).key;
}
