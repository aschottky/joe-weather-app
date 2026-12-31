import { useEffect, useState } from 'react';
import type { FactorKey, Range } from '../../engine/index.js';
import { angDiff } from '../../engine/math.js';
import { SEED_SPOTS } from '../../spots/seed.js';
import { FACTOR_UI } from '../factorUi.js';
import type { SavedSpot } from '../store.js';

// ---------- Range tuner: four handles, OK low · ideal low · ideal high · OK high ----------

const clamp = (v: number, [lo, hi]: [number, number]) => Math.min(hi, Math.max(lo, v));

export function RangeTuner({ factor, value, onChange }: { factor: FactorKey; value: Range; onChange: (r: Range) => void }) {
  const ui = FACTOR_UI[factor];
  const [d0, d1] = ui.domain;
  const pos = (v: number) => ((clamp(v, ui.domain) - d0) / (d1 - d0)) * 100;
  const handles: { idx: 0 | 1 | 2 | 3; label: string; v: number }[] = [
    { idx: 0, label: 'OK from', v: value.ok[0] },
    { idx: 1, label: 'Ideal from', v: value.ideal[0] },
    { idx: 2, label: 'Ideal to', v: value.ideal[1] },
    { idx: 3, label: 'OK to', v: value.ok[1] },
  ];

  const set = (idx: 0 | 1 | 2 | 3, raw: number) => {
    const v = [value.ok[0], value.ideal[0], value.ideal[1], value.ok[1]];
    v[idx] = raw;
    // Keep the order OK ≤ ideal ≤ ideal ≤ OK by pushing neighbours along.
    for (let i = idx + 1; i < 4; i++) if (v[i] < v[i - 1]) v[i] = v[i - 1];
    for (let i = idx - 1; i >= 0; i--) if (v[i] > v[i + 1]) v[i] = v[i + 1];
    onChange({ ok: [v[0], v[3]], ideal: [v[1], v[2]] });
  };

  const inset = (p: number) => `calc(11px + (100% - 22px) * ${p / 100})`;
  const span = (a: number, b: number) => `calc((100% - 22px) * ${(pos(b) - pos(a)) / 100})`;
  return (
    <div className="range">
      <div className="track" />
      <div className="ok" style={{ left: inset(pos(value.ok[0])), width: span(value.ok[0], value.ok[1]) }} />
      <div className="ideal" style={{ left: inset(pos(value.ideal[0])), width: span(value.ideal[0], value.ideal[1]) }} />
      {handles.map((h) => (
        <input
          key={h.idx}
          type="range"
          className={h.idx === 1 || h.idx === 2 ? 'is-ideal' : ''}
          min={d0}
          max={d1}
          step={ui.step}
          value={clamp(h.v, ui.domain)}
          aria-label={h.label}
          aria-valuetext={ui.fmt(h.v)}
          onChange={(e) => set(h.idx, Number(e.target.value))}
        />
      ))}
    </div>
  );
}

// ---------- Compass (8 directions) ----------

const DIRS = [['NW', 315], ['N', 0], ['NE', 45], ['W', 270], null, ['E', 90], ['SW', 225], ['S', 180], ['SE', 135]] as const;

export function Compass({ value, onChange, center, label }: { value?: number; onChange: (deg: number) => void; center?: string; label: string }) {
  return (
    <div className="compass" role="group" aria-label={label}>
      {DIRS.map((d, i) =>
        d ? (
          <button key={d[0]} type="button" aria-pressed={value !== undefined && angDiff(value, d[1]) <= 22.5} onClick={() => onChange(d[1])}>{d[0]}</button>
        ) : (
          <span key={i} className="center">{center ?? ''}</span>
        ),
      )}
    </div>
  );
}

// ---------- Spot picker ----------

type NewSpot = Omit<SavedSpot, 'id'>;
interface GeoResult { name: string; lat: number; lon: number; elevation?: number }

export function SpotPicker({ existing, suggestFor, onPick }: { existing: SavedSpot[]; suggestFor: string[]; onPick: (s: SavedSpot | NewSpot) => void }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<GeoResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    if (q.trim().length < 2) {
      setResults([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      setSearching(true);
      fetch(`/api/geocode?q=${encodeURIComponent(q.trim())}`, { signal: ctrl.signal })
        .then((r) => r.json())
        .then((b) => setResults(b.results ?? []))
        .catch(() => {})
        .finally(() => setSearching(false));
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  const locate = () => {
    if (!navigator.geolocation) return setStatus('Location isn’t available in this browser.');
    setStatus('Finding you…');
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setStatus('');
        onPick({ name: 'My spot', lat: Number(p.coords.latitude.toFixed(4)), lon: Number(p.coords.longitude.toFixed(4)) });
      },
      () => setStatus('Couldn’t get your location. Try searching instead.'),
      { enableHighAccuracy: false, timeout: 10000 },
    );
  };

  const suggestions = Object.values(SEED_SPOTS).filter((s) => s.activities.some((a) => suggestFor.includes(a)));

  return (
    <>
      {existing.length > 0 && (
        <div className="setup-card">
          <h3>Your spots</h3>
          <div className="option-list">
            {existing.map((s) => (
              <button key={s.id} type="button" className="option" onClick={() => onPick(s)}>
                <span>{s.name}</span>
                <span className="aside">Use</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="setup-card">
        <label className="field-label" htmlFor="spot-search">Search a town, beach, park or mountain</label>
        <input id="spot-search" className="text-input" type="search" placeholder="e.g. Pacifica, Table Rock Lake" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
        {results.length > 0 && (
          <div className="option-list">
            {results.map((r) => (
              <button key={`${r.lat},${r.lon}`} type="button" className="option" onClick={() => onPick({ name: r.name, lat: r.lat, lon: r.lon })}>
                <span>{r.name}</span>
                <span className="aside">{r.lat.toFixed(2)}, {r.lon.toFixed(2)}</span>
              </button>
            ))}
          </div>
        )}
        {searching && !results.length && <p>Searching…</p>}
        <div className="row">
          <button type="button" className="btn btn-outline btn-sm" onClick={locate}>Use my location</button>
          {status && <span className="small muted">{status}</span>}
        </div>
      </div>

      {suggestions.length > 0 && (
        <div className="setup-card">
          <h3>Or try a known spot</h3>
          <div className="option-list">
            {suggestions.map(({ activities: _a, ...s }) => (
              <button key={s.name} type="button" className="option" onClick={() => onPick(s)}>
                <span>{s.name}</span>
                <span className="aside">Use</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
