// An activity's preferences: skill preset, free time, and every factor's ideal/OK range and
// weight. Changes save immediately and the preview re-scores as you drag. Linked from both
// heroes, the "next 16 days" / "Pick a day" headers, each day's breakdown, and Settings.

import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FACTORS, PROFILE_BY_ID, resolveFactors, type FactorOverrides, type FactorSpec, type Skill } from '../../engine/index.js';
import { TierDot } from '../components/bits.js';
import { RangeTuner } from '../components/controls.js';
import { Page } from '../components/Page.js';
import { FACTOR_UI } from '../factorUi.js';
import { scoreOne, useForecasts, useNow } from '../forecast.js';
import { actions, FREE_PRESETS, useAppState } from '../store.js';

const MATTERS = [
  { label: 'Off', mult: 0 },
  { label: 'Less', mult: 0.5 },
  { label: 'Normal', mult: 1 },
  { label: 'More', mult: 2 },
];
const NARROW_DOW = new Intl.DateTimeFormat('en-US', { weekday: 'narrow', timeZone: 'UTC' });

export const prefsHref = (activityId: string) => `/a/${activityId}/preferences`;

export function Preferences() {
  const { id } = useParams();
  const state = useAppState();
  const forecasts = useForecasts(state);
  const now = useNow();
  const activity = state.activities.find((a) => a.id === id);
  const spot = state.spots.find((s) => s.id === activity?.spotId);
  const [customFree, setCustomFree] = useState('');
  if (!activity || !spot) {
    return (
      <Page>
        <Link to="/" className="back-link">← Home</Link>
      </Page>
    );
  }

  const profile = PROFILE_BY_ID[activity.profileId];
  const overrides = activity.overrides ?? {};
  const base = resolveFactors(profile, spot, { skill: activity.skill });
  const current = resolveFactors(profile, spot, { skill: activity.skill, overrides });
  // Factors switched off drop out of `current`; keep showing them so they can be turned back on.
  const rows = base.map((b) => ({ base: b, spec: current.find((c) => c.key === b.key) ?? { ...b, ...overrides[b.key], weight: 0 } }));

  const bundle = forecasts[spot.id]?.bundle;
  const preview = bundle ? scoreOne(activity, spot, bundle, now).days.slice(0, 16) : [];

  const setOverride = (key: FactorSpec['key'], patch: FactorOverrides[FactorSpec['key']]) => {
    actions.updateActivity(activity.id, { overrides: { ...overrides, [key]: { ...overrides[key], ...patch } } });
  };
  const resetFactor = (key: FactorSpec['key']) => {
    const { [key]: _drop, ...rest } = overrides;
    actions.updateActivity(activity.id, { overrides: rest });
  };
  const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

  return (
    <Page>
      <div className="stack" style={{ maxWidth: 820 }}>
        <div>
          <Link to={`/a/${activity.id}`} className="back-link">← {profile.name}</Link>
          <h1 className="page-title" style={{ marginTop: 8 }}>Your {profile.name.toLowerCase()} preferences</h1>
          <p className="muted small" style={{ margin: '6px 0 0' }}>Tell Joe what a good day looks like for you at {spot.name}. Changes save as you go.</p>
        </div>

        <section className="card stack" aria-label="Preview">
          <h3>Your days with these settings</h3>
          {bundle ? (
            <div className="mini-days">
              {preview.map((d) => (
                <div key={d.date} className="mini-day">
                  <TierDot score={d.score} />
                  <span>{NARROW_DOW.format(new Date(`${d.date}T12:00:00Z`))}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted small">Loading forecast…</p>
          )}
        </section>

        <section className="card stack">
          {profile.presets && (
            <div className="spread">
              <h3>Skill</h3>
              <div className="seg" role="group" aria-label="Skill">
                {(['beginner', 'intermediate', 'advanced'] as Skill[]).map((s) => (
                  <button key={s} aria-pressed={activity.skill === s} onClick={() => actions.updateActivity(activity.id, { skill: s })}>{cap(s)}</button>
                ))}
              </div>
            </div>
          )}
          <div className="stack" style={{ gap: 10 }}>
            <h3>When you’re free</h3>
            <div className="seg" role="group" aria-label="When you're free">
              {FREE_PRESETS.map((f) => (
                <button key={f.id} aria-pressed={activity.free === f.id} onClick={() => actions.updateActivity(activity.id, { free: f.id })}>{f.label}</button>
              ))}
            </div>
            <form className="row" onSubmit={(e) => { e.preventDefault(); if (customFree.trim()) actions.updateActivity(activity.id, { free: customFree.trim() }); }}>
              <input
                className="text-input"
                type="text"
                placeholder={FREE_PRESETS.some((f) => f.id === activity.free) ? 'Custom, e.g. mon-fri 17-21; sat,sun' : activity.free}
                value={customFree}
                onChange={(e) => setCustomFree(e.target.value)}
                style={{ flex: 1, minWidth: 200 }}
                aria-label="Custom free time"
              />
              <button className="btn btn-outline btn-sm" type="submit">Set</button>
            </form>
          </div>
        </section>

        <section className="card">
          <div className="spread">
            <h3>What makes a good day</h3>
            {Object.keys(overrides).length > 0 && (
              <button className="link-muted" onClick={() => actions.updateActivity(activity.id, { overrides: {} })}>Reset all</button>
            )}
          </div>
          {rows.map(({ base: b, spec }) => {
            const ui = FACTOR_UI[spec.key];
            const mult = b.weight ? spec.weight / b.weight : 1;
            const matters = MATTERS.reduce((best, m) => (Math.abs(m.mult - mult) < Math.abs(best.mult - mult) ? m : best));
            const off = spec.weight === 0;
            return (
              <div key={spec.key} className="tuner" style={off ? { opacity: 0.55 } : undefined}>
                <div className="spread">
                  <span className="tuner-name">{FACTORS[spec.key].label}</span>
                  <div className="seg" role="group" aria-label={`How much ${FACTORS[spec.key].label} matters`}>
                    {MATTERS.map((m) => (
                      <button key={m.label} aria-pressed={matters === m} onClick={() => setOverride(spec.key, { weight: b.weight * m.mult })}>{m.label}</button>
                    ))}
                  </div>
                </div>
                {ui.hint && <p className="tiny muted" style={{ margin: 0 }}>{ui.hint}</p>}
                {!off && (
                  <>
                    <RangeTuner factor={spec.key} value={{ ideal: spec.ideal, ok: spec.ok }} onChange={(r) => setOverride(spec.key, { ideal: r.ideal, ok: r.ok })} />
                    <div className="spread small">
                      <span>
                        <span className="muted">Ideal</span> {ui.fmt(spec.ideal[0])} – {ui.fmt(spec.ideal[1])}
                        <span className="muted"> · OK</span> {ui.fmt(spec.ok[0])} – {ui.fmt(spec.ok[1])}
                        {spec.hard ? (
                          <span className="muted">
                            {' · never outside '}
                            {spec.hard.min !== undefined ? ui.fmt(spec.hard.min) : ''}
                            {spec.hard.min !== undefined && spec.hard.max !== undefined ? '–' : ''}
                            {spec.hard.max !== undefined ? ui.fmt(spec.hard.max) : ''}
                          </span>
                        ) : null}
                      </span>
                      {overrides[spec.key] && <button className="link-muted" onClick={() => resetFactor(spec.key)}>Reset</button>}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </section>
      </div>
    </Page>
  );
}
