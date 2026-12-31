// One day, hour by hour: Joe Score bars with the Meh/Solid/Golden thresholds,
// the best window washed behind them, and small line charts for the factors that
// matter most, each with its ideal range shaded. One crosshair drives them all.

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { FACTORS, type DayResult, type FactorKey, type FactorSpec, type HourScore } from '../../engine/index.js';
import { FACTOR_UI, fmtFactor } from '../factorUi.js';

const H = 150;
const M = { l: 6, r: 58, t: 10, b: 22 };
const LANE_H = 54;

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(600);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.floor(e.contentRect.width))));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return { ref, w };
}

const hourLabel = (t: number, tz: string) => {
  const h = Number(new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: tz }).format(new Date(t * 1000)));
  return h === 0 ? '12a' : h === 12 ? '12p' : h < 12 ? `${h}a` : `${h - 12}p`;
};
const fullHour = (t: number, tz: string) =>
  new Intl.DateTimeFormat('en-US', { weekday: 'short', hour: 'numeric', timeZone: tz }).format(new Date(t * 1000));

/** Rounded-top bar path: 4px data-end, square at the baseline. */
function barPath(x: number, y: number, w: number, h: number) {
  const r = Math.min(4, w / 2, h);
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`;
}

export function HourlyChart({ hours, day, specs, tz }: { hours: HourScore[]; day: DayResult; specs: FactorSpec[]; tz: string }) {
  const { ref, w } = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const n = hours.length;
  const plotW = w - M.l - M.r;
  const band = plotW / Math.max(1, n);
  const bw = Math.min(24, Math.max(3, band - 2));
  const x = (i: number) => M.l + i * band;
  const plotH = H - M.t - M.b;
  const y = (s: number) => M.t + plotH * (1 - s / 100);

  // Lanes: the most heavily weighted factors that have data today.
  const lanes = specs
    .map((spec, k) => ({ spec, k }))
    .filter(({ k }) => hours.some((h) => h.factors[k]?.value !== null))
    .sort((a, b) => b.spec.weight - a.spec.weight)
    .slice(0, 4);

  const win = day.window && day.score ? day.window : null;
  const idxOf = (t: number) => hours.findIndex((h) => h.t >= t);
  const winStart = win ? idxOf(win.start) : -1;
  const winEnd = win ? (idxOf(win.end) === -1 ? n : idxOf(win.end)) : -1;

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') setHover((h) => Math.min(n - 1, (h ?? -1) + 1));
    else if (e.key === 'ArrowLeft') setHover((h) => Math.max(0, (h ?? n) - 1));
    else if (e.key === 'Escape') setHover(null);
    else return;
    e.preventDefault();
  };

  const hovered = hover !== null ? hours[hover] : null;

  return (
    <div className="chart" ref={ref}>
      <div
        tabIndex={0}
        role="group"
        aria-label="Hourly Joe Score chart. Use the left and right arrow keys to read each hour."
        onKeyDown={onKey}
        onBlur={() => setHover(null)}
        onPointerLeave={() => setHover(null)}
      >
        <svg width={w} height={H} aria-hidden="true">
          {win && winStart >= 0 && (
            <>
              <rect x={x(winStart)} y={M.t} width={(winEnd - winStart) * band} height={plotH} fill="var(--amber-wash)" rx={6} />
              <text x={x(winStart) + 6} y={M.t + 12} style={{ fill: 'var(--ink)', fontWeight: 700 }}>Best</text>
            </>
          )}
          {[50, 70, 85].map((s) => (
            <g key={s}>
              <line x1={M.l} x2={M.l + plotW} y1={y(s)} y2={y(s)} stroke="var(--card-border)" strokeWidth={1} />
              <text x={M.l + plotW + 6} y={y(s) + 4}>{s === 50 ? 'Meh 50' : s === 70 ? 'Solid 70' : 'Send 85'}</text>
            </g>
          ))}
          <line x1={M.l} x2={M.l + plotW} y1={y(0)} y2={y(0)} stroke="var(--axis)" strokeWidth={1} />
          {hours.map((h, i) => {
            if (h.score === null) return null;
            const bh = Math.max(h.score > 0 ? 2 : 0, y(0) - y(h.score));
            return (
              <path
                key={h.t}
                d={barPath(x(i) + (band - bw) / 2, y(0) - bh, bw, bh)}
                fill={h.eligible ? 'var(--teal)' : 'var(--sand)'}
                opacity={hover === null || hover === i ? 1 : 0.55}
              />
            );
          })}
          {hours.map((h, i) =>
            i % 3 === 0 ? (
              <text key={h.t} x={x(i) + band / 2} y={H - 6} textAnchor="middle">{hourLabel(h.t, tz)}</text>
            ) : null,
          )}
          {hover !== null && <line x1={x(hover) + band / 2} x2={x(hover) + band / 2} y1={M.t} y2={y(0)} stroke="var(--ink)" strokeWidth={1} />}
          {hours.map((h, i) => (
            <rect key={h.t} x={x(i)} y={0} width={band} height={H} fill="transparent" onPointerEnter={() => setHover(i)} onPointerDown={() => setHover(i)} />
          ))}
        </svg>

        {lanes.map(({ spec, k }) => (
          <Lane key={spec.key} hours={hours} k={k} spec={spec} w={w} band={band} hover={hover} setHover={setHover} />
        ))}
      </div>

      <p className="tiny muted" style={{ marginTop: 6 }}>
        Teal bars are hours that count (activity hours when you’re free). The shaded band is Joe’s pick.
      </p>

      {hovered && (
        <div className="chart-tip" role="status" style={{ position: 'absolute', top: 0, left: Math.min(w - 250, Math.max(0, x(hover!) + band + 8)), width: 240 }}>
          <div><strong>{hovered.score ?? '–'}</strong> <span className="muted">· {fullHour(hovered.t, tz)}</span></div>
          {hovered.veto && <div><span style={{ color: 'var(--coral)', fontWeight: 800 }}>✗</span> {hovered.veto}</div>}
          {!hovered.eligible && <div className="muted small">Outside activity hours or your free time</div>}
          <table className="data" style={{ marginTop: 6 }}>
            <tbody>
              {specs.map((spec, kk) => (
                <tr key={spec.key}>
                  <td style={{ paddingLeft: 0 }}>{FACTORS[spec.key].label}</td>
                  <td>{fmtFactor(spec.key, hovered.factors[kk]?.value ?? null)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <details className="table-view">
        <summary>Show as table</summary>
        <div className="table-scroll">
          <table className="data">
            <thead>
              <tr>
                <th>Hour</th>
                <th>Score</th>
                {specs.map((s) => <th key={s.key}>{FACTORS[s.key].label}</th>)}
              </tr>
            </thead>
            <tbody>
              {hours.map((h) => (
                <tr key={h.t}>
                  <td>{fullHour(h.t, tz)}{h.eligible ? '' : ' ·'}</td>
                  <td>{h.score ?? '–'}</td>
                  {specs.map((s, kk) => <td key={s.key}>{fmtFactor(s.key, h.factors[kk]?.value ?? null)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="tiny muted">· = outside activity hours or your free time</p>
      </details>
    </div>
  );
}

function Lane({ hours, k, spec, w, band, hover, setHover }: {
  hours: HourScore[]; k: number; spec: FactorSpec; w: number; band: number; hover: number | null; setHover: (i: number) => void;
}) {
  const key: FactorKey = spec.key;
  const ui = FACTOR_UI[key];
  const vals = hours.map((h) => h.factors[k]?.value ?? null);
  const present = vals.filter((v): v is number => v !== null);
  const clampD = (v: number) => Math.min(ui.domain[1], Math.max(ui.domain[0], v));
  const idealLo = clampD(spec.ideal[0]);
  const idealHi = clampD(spec.ideal[1]);
  let lo = Math.min(...present, idealLo);
  let hi = Math.max(...present, idealHi);
  if (hi - lo < 1e-6) { lo -= 1; hi += 1; }
  const pad = (hi - lo) * 0.12;
  lo -= pad; hi += pad;
  const plotW = w - M.l - M.r;
  const yy = (v: number) => 4 + (LANE_H - 8) * (1 - (v - lo) / (hi - lo));
  const xx = (i: number) => M.l + i * band + band / 2;

  let d = '';
  vals.forEach((v, i) => {
    if (v === null) return;
    d += `${d && vals[i - 1] !== null ? 'L' : 'M'}${xx(i).toFixed(1)},${yy(v).toFixed(1)} `;
  });
  const shown = hover !== null ? vals[hover] : null;

  return (
    <div>
      <div className="lane-label">
        <span>{FACTORS[key].label} {shown !== null && hover !== null ? <strong>{ui.fmt(shown)}</strong> : null}</span>
        <span className="muted">ideal {ui.fmt(spec.ideal[0])}{spec.ideal[1] < ui.domain[1] ? `–${ui.fmt(spec.ideal[1])}` : '+'}</span>
      </div>
      <svg width={w} height={LANE_H} aria-hidden="true">
        <rect x={M.l} width={plotW} y={yy(Math.min(hi, idealHi))} height={Math.max(0, yy(Math.max(lo, idealLo)) - yy(Math.min(hi, idealHi)))} fill="var(--amber-wash)" />
        <line x1={M.l} x2={M.l + plotW} y1={LANE_H - 1} y2={LANE_H - 1} stroke="var(--card-border)" />
        <path d={d} fill="none" stroke="var(--coral)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {hover !== null && vals[hover] !== null && (
          <>
            <line x1={xx(hover)} x2={xx(hover)} y1={0} y2={LANE_H} stroke="var(--ink)" strokeWidth={1} />
            <circle cx={xx(hover)} cy={yy(vals[hover]!)} r={4} fill="var(--coral)" stroke="var(--white)" strokeWidth={2} />
          </>
        )}
        <text x={M.l + plotW + 6} y={yy(Math.min(hi, idealHi)) + 10}>{ui.fmt(Math.min(hi, idealHi))}</text>
        {hours.map((h, i) => (
          <rect key={h.t} x={M.l + i * band} y={0} width={band} height={LANE_H} fill="transparent" onPointerEnter={() => setHover(i)} onPointerDown={() => setHover(i)} />
        ))}
      </svg>
    </div>
  );
}
