// Onboarding (/start) and "+ Add" (/add). Step 1 is the handoff's photo-tile picker
// steps 2 (where, plus spot details only when an
// activity needs them) and 3 (skill and free time) use the same tokens and components.

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PROFILES, PROFILE_BY_ID, type Skill } from '../../engine/index.js';
import { tileFor } from '../art.js';
import { COAST_KM, milesAway, useCoast } from '../coast.js';
import { useWater } from '../water.js';
import { JoeSays } from '../components/bits.js';
import { Compass, SpotPicker } from '../components/controls.js';
import { Page } from '../components/Page.js';
import { NEEDS_ELEVATION, NEEDS_FACING, NEEDS_STAND, NEEDS_WATER } from '../names.js';
import { actions, FREE_PRESETS, useAppState, type Free, type SavedSpot } from '../store.js';

type NewSpot = Omit<SavedSpot, 'id'>;
type Step = 'activities' | 'spot' | 'details' | 'prefs';
const SEGMENT: Record<Step, number> = { activities: 0, spot: 1, details: 1, prefs: 2 };

const norm = (d: number) => ((d % 360) + 360) % 360;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export function Setup({ mode }: { mode: 'start' | 'add' }) {
  const state = useAppState();
  const navigate = useNavigate();
  const [picked, setPicked] = useState<string[]>([]);
  const [spot, setSpot] = useState<SavedSpot | NewSpot | null>(null);
  const [facing, setFacing] = useState<number | undefined>();
  const [water, setWater] = useState<SavedSpot['water']>();
  const [stand, setStand] = useState<number | undefined>();
  const [elevation, setElevation] = useState('');
  const [flow, setFlow] = useState<[string, string]>(['', '']);
  const [skills, setSkills] = useState<Record<string, Skill>>({});
  const [free, setFree] = useState<Free>('anytime');
  const [custom, setCustom] = useState('');
  const [step, setStep] = useState<Step>('activities');
  const [lakeSurf, setLakeSurf] = useState(false);
  const [kiteOverride, setKiteOverride] = useState(false);

  const has = (ids: string[]) => picked.some((p) => ids.includes(p));
  const isNew = spot !== null && !('id' in spot);
  const needsDetails = spot !== null && (
    (has(NEEDS_FACING) && spot.facing === undefined) || (isNew && (has(NEEDS_WATER) || has(NEEDS_STAND) || has(NEEDS_ELEVATION)))
  );
  // Where's the ocean? Only matters when we're about to ask about a beach or the kind of water.
  const askFacing = spot !== null && has(NEEDS_FACING) && spot.facing === undefined;
  const askWater = isNew && has(NEEDS_WATER) && !has(NEEDS_FACING);
  const coast = useCoast(askFacing || askWater ? spot : null);
  const checkingCoast = (askFacing || askWater) && coast === undefined;
  const inland = !!coast && coast.km > COAST_KM;
  // Surf in Springfield, MO: say so instead of asking which way the beach faces.
  const surfBlocked = askFacing && inland && picked.includes('surf') && !lakeSurf;
  // Kiting inland needs a lake: is the spot on one? (Asked as soon as the spot is picked.)
  const lakes = useWater(askFacing && picked.includes('kite') ? spot : null);
  const checkingWater = askFacing && inland && picked.includes('kite') && lakes === undefined;
  const kiteBlocked = askFacing && inland && picked.includes('kite') && !!lakes && !lakes.lake && !kiteOverride;
  const lakeName = inland ? lakes?.lake?.name : null;
  // Which picks still need the beach/shore question (not the ones Joe just flagged).
  const facingFor = NEEDS_FACING.filter((p) => (p === 'surf' ? !surfBlocked : p === 'kite' ? !kiteBlocked : true));
  const showFacing = has(facingFor) && !(askFacing && (checkingCoast || checkingWater));
  const withPresets = picked.filter((p) => PROFILE_BY_ID[p].presets);
  const steps: Step[] = ['activities', 'spot', ...(needsDetails ? ['details' as const] : []), 'prefs'];
  const at = steps.indexOf(step);
  const next = () => setStep(steps[Math.min(steps.length - 1, at + 1)]);
  const back = () => (at === 0 ? navigate('/') : setStep(steps[at - 1]));
  const names = picked.map((p) => PROFILE_BY_ID[p].name.toLowerCase());
  // "Pick a coastal spot" / "Pick a spot on the water": back to an empty search, not the old pin.
  const pickAnotherSpot = () => {
    setSpot(null);
    setFacing(undefined);
    setStep('spot');
  };
  // Dropping surf can leave nothing to ask here (or nothing picked at all).
  useEffect(() => {
    if (step === 'details' && !needsDetails) setStep(picked.length ? 'prefs' : 'activities');
  }, [step, needsDetails, picked.length]);
  // "For kiteboarding": with several activities picked, say which one each question is for.
  const forWhich = (ids: string[]) => {
    const n = picked.filter((p) => ids.includes(p)).map((p) => PROFILE_BY_ID[p].name);
    return n.length ? <span className="setup-for">For {n.join(' & ').toLowerCase()}</span> : null;
  };
  const nameList = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];

  const finish = () => {
    const details: Partial<SavedSpot> = {};
    if (facing !== undefined) {
      details.facing = facing;
      // Keep a known spot's surveyed swell window; otherwise assume ±75° of where the beach faces.
      details.swellWindow = spot?.swellWindow && facing === spot.facing ? spot.swellWindow : [norm(facing - 75), norm(facing + 75)];
      details.water = inland ? 'lake' : 'ocean';
    }
    if (water) details.water = water;
    if (stand !== undefined) details.standFacing = stand;
    if (elevation && Number(elevation) > 0) details.elevation = Number(elevation);
    const lo = Number(flow[0]);
    const hi = Number(flow[1]);
    if (picked.includes('paddle') && (details.water ?? spot?.water) === 'river' && lo > 0 && hi > lo) {
      details.prefs = { ...spot?.prefs, paddle: { riverFlow: { ideal: [lo, hi], ok: [Math.round(lo * 0.5), Math.round(hi * 2)] } } };
    }
    let spotId: string;
    if (spot && 'id' in spot) {
      spotId = spot.id;
      if (Object.keys(details).length) actions.updateSpot(spot.id, details);
    } else {
      spotId = actions.addSpot({ ...(spot as NewSpot), ...details }).id;
    }
    const freeValue = free === 'custom' ? custom.trim() || 'anytime' : free;
    const ids = actions.addActivities(picked.map((p) => ({ profileId: p, spotId, skill: skills[p] ?? 'intermediate', free: freeValue })));
    // Land on what they just added, not whichever activity happens to score best.
    navigate(`/?a=${ids[0]}`);
  };

  const canNext =
    step === 'activities' ? picked.length > 0 :
    step === 'spot' ? spot !== null :
    step === 'details' ? !surfBlocked && !kiteBlocked && !checkingCoast && !checkingWater && (!showFacing || facing !== undefined || spot?.facing !== undefined) :
    true;

  return (
    <Page>
      <div className="setup">
        <div className="progress" aria-label={`Step ${SEGMENT[step] + 1} of 3`}>
          {[0, 1, 2].map((i) => <span key={i} className={i <= SEGMENT[step] ? 'done' : ''} />)}
        </div>

        {step === 'activities' && (
          <>
            <JoeSays mood={mode === 'start' ? 'send-it' : 'idle'}>{mode === 'start' ? 'Hey, I’m Joe. What do you like to do outside? Pick as many as you want.' : 'What else do you want me to watch for?'}</JoeSays>
            <h2 className="section-title">Pick an activity</h2>
            <div className="tile-grid">
              {PROFILES.map((p) => {
                const on = picked.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={`tile ${on ? 'selected' : ''}`}
                    aria-pressed={on}
                    onClick={() => setPicked((cur) => (cur.includes(p.id) ? cur.filter((x) => x !== p.id) : [...cur, p.id]))}
                  >
                    <img src={tileFor(p.id)} alt="" loading="lazy" />
                    <div className="tint" />
                    <div className="check"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l5 5L20 6" /></svg></div>
                    <div className="name">{p.name}</div>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {step === 'spot' && (
          <>
            <JoeSays>Where do you usually go for {nameList}?</JoeSays>
            {spot ? (
              <div className="setup-card">
                <div className="chosen-spot">
                  <div>
                    <strong>{spot.name}</strong>
                    <div className="coords">{spot.lat.toFixed(3)}, {spot.lon.toFixed(3)}</div>
                  </div>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setSpot(null)}>Change</button>
                </div>
                {isNew && (
                  <>
                    <label className="field-label" htmlFor="spot-name">Name this spot</label>
                    <input id="spot-name" className="text-input" type="text" value={spot.name} onChange={(e) => setSpot({ ...spot, name: e.target.value })} />
                  </>
                )}
              </div>
            ) : (
              <SpotPicker existing={state.spots} suggestFor={picked} onPick={(s) => { setSpot(s); setFacing(s.facing); setWater(s.water); setLakeSurf(false); setKiteOverride(false); }} />
            )}
          </>
        )}

        {step === 'details' && (
          <>
            <JoeSays mood={surfBlocked || kiteBlocked ? 'alert' : undefined}>
              {surfBlocked && kiteBlocked
                ? `Heads up: ${spot?.name} is a long way from surf or open water.`
                : surfBlocked
                  ? `Heads up: ${spot?.name} is a long way from any surf.`
                  : kiteBlocked
                    ? `Heads up: there’s no open water at ${spot?.name}.`
                    : `A couple of quick things about ${spot?.name} so I read the conditions right.`}
            </JoeSays>
            {(checkingCoast || checkingWater) && <p className="small muted">Checking the coastline and lakes…</p>}
            {surfBlocked && coast && (
              <div className="setup-card setup-card--warn">
                <h3>No ocean near {spot?.name}</h3>
                <p>
                  The nearest coast is {milesAway(coast.km)} away, near {coast.name}, {coast.state}. Surf needs ocean swell, so here I’d
                  only ever tell you to skip it.
                </p>
                <div className="row">
                  <button type="button" className="btn btn-primary btn-sm" onClick={pickAnotherSpot}>Pick a coastal spot</button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setPicked((p) => p.filter((x) => x !== 'surf'))}>Leave surfing out</button>
                </div>
                <button type="button" className="link-muted" onClick={() => setLakeSurf(true)}>I surf a lake here (like the Great Lakes)</button>
              </div>
            )}
            {kiteBlocked && lakes && (
              <div className="setup-card setup-card--warn">
                <span className="setup-for">For kiteboarding &amp; wingfoil</span>
                <h3>No lake near {spot?.name}</h3>
                <p>
                  Kiting and wingfoiling need open water.
                  {lakes.bigLake && ` The nearest big lake is ${lakes.bigLake.name}, ${milesAway(lakes.bigLake.km)} away.`}
                </p>
                <div className="row">
                  <button type="button" className="btn btn-primary btn-sm" onClick={pickAnotherSpot}>Pick a spot on the water</button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setPicked((p) => p.filter((x) => x !== 'kite'))}>Leave kiteboarding out</button>
                </div>
                <button type="button" className="link-muted" onClick={() => setKiteOverride(true)}>There’s water here</button>
              </div>
            )}
            {showFacing && (
              <div className="setup-card">
                {forWhich(facingFor)}
                <h3>Which way does the {lakeName ? `shore of ${lakeName}` : inland ? 'shore' : 'beach'} face?</h3>
                <p>
                  {inland ? 'Stand at the water’s edge and look out over the lake.' : 'Stand on the sand and look at the water.'} Which direction
                  are you looking? That’s how I tell offshore wind from onshore.
                </p>
                <Compass label={inland ? 'Shore faces' : 'Beach faces'} value={facing} onChange={setFacing} center="WATER" />
              </div>
            )}
            {isNew && has(NEEDS_WATER) && !has(NEEDS_FACING) && (
              <div className="setup-card">
                {forWhich(NEEDS_WATER)}
                <h3>What kind of water?</h3>
                <div className="seg" role="group" aria-label="Water type">
                  {(inland ? (['lake', 'river'] as const) : (['ocean', 'lake', 'river'] as const)).map((w) => (
                    <button key={w} type="button" aria-pressed={water === w} onClick={() => setWater(w)}>{cap(w)}</button>
                  ))}
                </div>
                {water === 'river' && picked.includes('paddle') && (
                  <>
                    <p>Good paddling flow in cfs (optional). I’ll use the nearest river gauge.</p>
                    <div className="row">
                      <input className="text-input" type="number" inputMode="numeric" placeholder="from" aria-label="Flow from" value={flow[0]} onChange={(e) => setFlow([e.target.value, flow[1]])} style={{ width: 130 }} />
                      <span className="muted">to</span>
                      <input className="text-input" type="number" inputMode="numeric" placeholder="to" aria-label="Flow to" value={flow[1]} onChange={(e) => setFlow([flow[0], e.target.value])} style={{ width: 130 }} />
                    </div>
                  </>
                )}
              </div>
            )}
            {isNew && has(NEEDS_STAND) && (
              <div className="setup-card">
                {forWhich(NEEDS_STAND)}
                <h3>Which way do you face from your stand?</h3>
                <p>Optional. I’ll favour wind blowing from the game toward you.</p>
                <Compass label="Stand faces" value={stand} onChange={setStand} center="STAND" />
              </div>
            )}
            {isNew && has(NEEDS_ELEVATION) && (
              <div className="setup-card">
                {forWhich(NEEDS_ELEVATION)}
                <h3>Elevation (ft)</h3>
                <p>Optional. Mid-mountain works best for ski forecasts.</p>
                <input className="text-input" type="number" inputMode="numeric" placeholder="e.g. 10500" aria-label="Elevation in feet" value={elevation} onChange={(e) => setElevation(e.target.value)} style={{ maxWidth: 220 }} />
              </div>
            )}
          </>
        )}

        {step === 'prefs' && (
          <>
            <JoeSays mood="solid">Last bit: how experienced are you, and when can you actually get out there?</JoeSays>
            {withPresets.length > 0 && (
              <div className="setup-card">
                <h3>Skill</h3>
                <p>It changes what counts as a good day.</p>
                {withPresets.map((p) => (
                  <div key={p} className="skill-row">
                    <strong>{PROFILE_BY_ID[p].name}</strong>
                    <div className="seg" role="group" aria-label={`${PROFILE_BY_ID[p].name} skill`}>
                      {(['beginner', 'intermediate', 'advanced'] as Skill[]).map((s) => (
                        <button key={s} type="button" aria-pressed={(skills[p] ?? 'intermediate') === s} onClick={() => setSkills((cur) => ({ ...cur, [p]: s }))}>
                          {cap(s)}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="setup-card">
              <h3>When you’re free</h3>
              <div className="option-list">
                {FREE_PRESETS.map((f) => (
                  <button key={f.id} type="button" className="option" aria-pressed={free === f.id} onClick={() => setFree(f.id)}>
                    <span><strong>{f.label}</strong><span className="sub">{f.hint}</span></span>
                  </button>
                ))}
                <button type="button" className="option" aria-pressed={free === 'custom'} onClick={() => setFree('custom')}>
                  <span><strong>Custom</strong><span className="sub">e.g. “mon-fri 17-21; sat,sun”</span></span>
                </button>
              </div>
              {free === 'custom' && (
                <input className="text-input" type="text" value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="mon-fri 17-21; sat,sun" aria-label="Custom free time" />
              )}
            </div>
          </>
        )}

        <div className="bottom-row">
          <button type="button" className="link-muted" onClick={back}>{at === 0 ? 'Cancel' : 'Back'}</button>
          {step === 'prefs' ? (
            <button type="button" className="btn-next" onClick={finish}>Show me my days</button>
          ) : (
            <button type="button" className="btn-next" disabled={!canNext} onClick={next}>Next</button>
          )}
        </div>
      </div>
    </Page>
  );
}
