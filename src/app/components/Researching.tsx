// Joe at work: shown in the home hero while a forecast loads. A checklist of the
// reports he's actually pulling for this spot ticks through, so it's clear he's
// doing research, not just spinning.

import { useEffect, useState } from 'react';
import type { Profile, SourceGroup } from '../../engine/index.js';
import { JoeAvatar } from './bits.js';
import { Milt } from './Milt.js';

const REPORTS: Record<SourceGroup | 'alerts', string> = {
  weather: '16-day forecast · Open-Meteo',
  marine: 'Swell & waves · Open-Meteo Marine',
  tides: 'Tide tables · NOAA',
  river: 'River gauges · USGS & NOAA',
  kp: 'Aurora forecast · NOAA Space Weather',
  air: 'Air quality · Copernicus',
  snotel: 'Snow depth · SNOTEL',
  alerts: 'Weather alerts · National Weather Service',
};

const SKY_READERS = ['fishing', 'hunting', 'stargazing', 'aurora'];
const STEP_MS = 850;

export function Researching({ activity, spotName, sources }: { activity: Profile; spotName: string; sources: SourceGroup[] }) {
  const steps = [
    REPORTS.weather,
    ...sources.filter((s) => s !== 'weather').map((s) => REPORTS[s]),
    REPORTS.alerts,
    ...(SKY_READERS.includes(activity.id) ? ['Sun, moon & solunar tables'] : []),
    `Scoring every hour for ${activity.name.toLowerCase()}`,
  ];
  const [active, setActive] = useState(0);
  useEffect(() => {
    setActive(0);
    // Walk the list; the last step stays "in progress" until the forecast lands.
    const id = setInterval(() => setActive((a) => Math.min(a + 1, steps.length - 1)), STEP_MS);
    return () => clearInterval(id);
  }, [steps.length, activity.id]);

  return (
    <>
      <div className="joe-row">
        <div className="joe-researching">
          <JoeAvatar mood="idle" />
        </div>
        <span className="joe-tag">JOE'S ON IT · {activity.name.toUpperCase()}</span>
      </div>
      <p className="joe-call-text" aria-live="polite">
        Hang tight.
        <br />
        <span className="highlight">I’m reading the reports</span> for {activity.name.toLowerCase()} at {spotName}.
      </p>
      <ol className="research-list" aria-label="Reports Joe is reading">
        {steps.map((s, i) => (
          <li key={s} className={i < active ? 'done' : i === active ? 'active' : ''}>
            <span className="tick" aria-hidden="true" />
            {s}
          </li>
        ))}
      </ol>
      {/* Milt sniffs out the reports while Joe reads them. */}
      <span className="milt-trail"><Milt pose="sniffing" /></span>
    </>
  );
}
