import { Link } from 'react-router-dom';
import { PROFILE_BY_ID } from '../../engine/index.js';
import { tileFor } from '../art.js';
import { CLIPS, WEATHER_CLIPS } from '../videos.js';
import { AccountCard } from '../components/Account.js';
import { ACCOUNTS_ON } from '../sync.js';
import { Page } from '../components/Page.js';
import { actions, FREE_PRESETS, useAppState } from '../store.js';
import { prefsHref } from './Preferences.js';

const SOURCE_NAME = { pexels: 'Pexels', mixkit: 'Mixkit', coverr: 'Coverr' } as const;

export function Settings() {
  const state = useAppState();

  return (
    <Page>
      <div className="stack" style={{ maxWidth: 820 }}>
        <h1 className="page-title">Settings</h1>

        {ACCOUNTS_ON && <AccountCard />}

        <section className="card">
          <div className="spread" style={{ marginBottom: 6 }}>
            <h3>Your activities</h3>
            <Link to="/add" className="btn btn-primary btn-sm">+ Add activity</Link>
          </div>
          {state.activities.length === 0 && <p className="muted small">Nothing yet.</p>}
          {state.activities.map((a) => {
            const p = PROFILE_BY_ID[a.profileId];
            const s = state.spots.find((x) => x.id === a.spotId);
            const free = FREE_PRESETS.find((f) => f.id === a.free)?.label ?? a.free;
            return (
              <div key={a.id} className="settings-item">
                <img src={tileFor(a.profileId)} alt="" loading="lazy" />
                <div>
                  <strong>{p?.name}</strong>
                  <div className="sub">{s?.name} · {a.skill} · {free}</div>
                </div>
                <div className="row">
                  <Link to={prefsHref(a.id)} className="btn btn-outline btn-sm">Preferences</Link>
                  <button className="btn btn-danger btn-sm" onClick={() => confirm(`Remove ${p?.name} at ${s?.name}?`) && actions.removeActivity(a.id)}>Remove</button>
                </div>
              </div>
            );
          })}
        </section>

        <section className="card stack">
          <h3>Your spots</h3>
          {state.spots.length === 0 && <p className="muted small">No spots yet.</p>}
          {state.spots.map((s) => (
            <label key={s.id} className="stack" style={{ gap: 6 }}>
              <span className="tiny muted">
                {s.lat.toFixed(3)}, {s.lon.toFixed(3)}
                {s.tideStation ? ` · tides ${s.tideStation}` : ''}
                {s.nwpsGauge ? ` · river ${s.nwpsGauge}` : ''}
              </span>
              <input className="text-input" type="text" defaultValue={s.name} aria-label={`Rename ${s.name}`} onBlur={(e) => e.target.value.trim() && actions.updateSpot(s.id, { name: e.target.value.trim() })} />
            </label>
          ))}
        </section>

        <section className="card stack">
          <h3>About</h3>
          <p className="small muted" style={{ margin: 0, lineHeight: 1.55 }}>
            Joe Weather is a friends-and-family project. Everything you set up lives in this browser, and in your account
            when you’re signed in.
          </p>
          <p className="small muted" style={{ margin: 0, lineHeight: 1.55 }}>
            Weather data by <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo.com</a> (CC BY 4.0). Tides, buoys,
            alerts, river forecasts and space weather from NOAA. River flow from USGS. Snow depth from USDA NRCS SNOTEL.
          </p>
          <details>
            <summary className="small" style={{ cursor: 'pointer', fontWeight: 700 }}>Video credits</summary>
            <ul className="small muted" style={{ lineHeight: 1.6, paddingLeft: 18 }}>
              {[...Object.values(CLIPS), ...Object.values(WEATHER_CLIPS)].map((c) => (
                <li key={c.source + c.id}>
                  <a href={c.page} target="_blank" rel="noreferrer">{c.title}</a>
                  {c.creator ? ` by ${c.creator}` : ''} · {SOURCE_NAME[c.source]}
                </li>
              ))}
            </ul>
          </details>
          <div>
            <button className="btn btn-danger btn-sm" onClick={() => confirm('Start over? This removes all your activities and spots.') && actions.reset()}>
              Start over
            </button>
          </div>
        </section>
      </div>
    </Page>
  );
}
