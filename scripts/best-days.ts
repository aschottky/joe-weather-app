// Joe Weather CLI: rank the best upcoming days for activities at a spot.
//
//   npm run best-days -- --spot ocean-beach
//   npm run best-days -- --spot ocean-beach --activity surf --skill beginner --free weekends
//   npm run best-days -- --lat 37.76 --lon -122.51 --facing 265 --activity surf,run
//   npm run best-days -- --spot james-river --save test/fixtures/james-river.json
//   npm run best-days -- --fixture test/fixtures/ocean-beach.json --activity surf
//   npm run best-days -- --list

import { readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import {
  bestDays, clock, dayName, parseAvailability, PROFILE_BY_ID, PROFILES, scoreActivity,
  type ActivityResult, type Chip, type DayResult, type ForecastBundle, type Profile, type Skill, type Spot,
} from '../src/engine/index.js';
import { buildBundle } from '../src/sources/bundle.js';
import { SEED_SPOTS } from '../src/spots/seed.js';

const { values: args } = parseArgs({
  options: {
    spot: { type: 'string' },
    activity: { type: 'string' },
    lat: { type: 'string' },
    lon: { type: 'string' },
    name: { type: 'string' },
    elev: { type: 'string' },
    facing: { type: 'string' },
    window: { type: 'string' },
    stand: { type: 'string' },
    water: { type: 'string' },
    'tide-station': { type: 'string' },
    nwps: { type: 'string' },
    usgs: { type: 'string' },
    flow: { type: 'string' },
    skill: { type: 'string' },
    free: { type: 'string' },
    days: { type: 'string' },
    top: { type: 'string', default: '3' },
    save: { type: 'string' },
    fixture: { type: 'string' },
    json: { type: 'boolean', default: false },
    list: { type: 'boolean', default: false },
    help: { type: 'boolean', short: 'h', default: false },
  },
});

const tty = process.stdout.isTTY;
const paint = (code: string) => (s: string) => (tty ? `\x1b[${code}m${s}\x1b[0m` : s);
const dim = paint('2');
const bold = paint('1');
const green = paint('32');
const red = paint('31');
const yellow = paint('33');
const cyan = paint('36');

const range = (s: string): [number, number] => {
  const [a, b] = s.split(/[-,]/).map(Number);
  if (!Number.isFinite(a) || !Number.isFinite(b)) throw new Error(`Expected a range like 200-320, got "${s}"`);
  return [a, b];
};

function usage() {
  console.log(`Joe Weather: best days for your activity

  --spot <id>           a seed spot (see --list)
  --lat/--lon <deg>     or any location (add --name, --elev <ft>)
  --activity <ids>      comma list (default: the spot's activities, or all)
  --skill <level>       beginner | intermediate | advanced
  --free <when>         e.g. "weekends", "mon-fri 17-21; sat,sun"
  --facing <deg>        beach faces this way (surf/kite)
  --window <a-b>        swell window, degrees (surf)
  --stand <deg>         direction your stand faces (hunting)
  --water <kind>        ocean | river | lake
  --flow <a-b>          ideal river flow in cfs (paddle)
  --tide-station --nwps --usgs   pin specific stations
  --days <n>            forecast days (default 16)
  --save <file>         save the fetched bundle as a fixture
  --fixture <file>      score a saved bundle offline
  --json                print raw results`);
}

function listSpots() {
  console.log(bold('Seed spots'));
  for (const [id, s] of Object.entries(SEED_SPOTS)) console.log(`  ${id.padEnd(16)} ${s.name}  ${dim(s.activities.join(', '))}`);
  console.log(bold('\nActivities'));
  for (const p of PROFILES) console.log(`  ${p.id.padEnd(16)} ${p.emoji}  ${p.name}`);
}

function spotFromArgs(): { spot: Spot; activities?: string[] } {
  let spot: Spot;
  let activities: string[] | undefined;
  if (args.spot) {
    const seed = SEED_SPOTS[args.spot];
    if (!seed) throw new Error(`Unknown spot "${args.spot}". Try --list.`);
    const { activities: acts, ...rest } = seed;
    spot = { id: args.spot, ...rest };
    activities = acts;
  } else if (args.lat && args.lon) {
    spot = { name: args.name ?? `${args.lat}, ${args.lon}`, lat: Number(args.lat), lon: Number(args.lon) };
  } else {
    throw new Error('Pass --spot <id> or --lat/--lon (or --fixture). Try --list.');
  }
  if (args.elev) spot.elevation = Number(args.elev);
  if (args.facing) spot.facing = Number(args.facing);
  if (args.window) spot.swellWindow = range(args.window);
  if (args.stand) spot.standFacing = Number(args.stand);
  if (args.water) spot.water = args.water as Spot['water'];
  if (args['tide-station']) spot.tideStation = args['tide-station'];
  if (args.nwps) spot.nwpsGauge = args.nwps;
  if (args.usgs) spot.usgsSite = args.usgs;
  if (args.flow) {
    const [a, b] = range(args.flow);
    spot.prefs = { ...spot.prefs, paddle: { ...spot.prefs?.paddle, riverFlow: { ideal: [a, b], ok: [a * 0.5, b * 2] } } };
  }
  return { spot, activities };
}

const bar = (score: number) => {
  const full = Math.round(score / 10);
  const s = '█'.repeat(full) + '░'.repeat(10 - full);
  return score >= 85 ? green(s) : score >= 70 ? cyan(s) : score >= 50 ? yellow(s) : red(s);
};

const chip = (c: Chip) => (c.tone === 'good' ? green(`✓ ${c.text}`) : c.tone === 'bad' ? red(`✗ ${c.text}`) : yellow(`⚠ ${c.text}`));

function windowText(d: DayResult, tz: string, withPeak = false) {
  const w = d.window;
  if (!w || d.score === 0) return '';
  const text = `${clock(w.start, tz)}–${clock(w.end, tz)}`;
  const peakDiffers = w.peakStart !== w.start || w.peakEnd !== w.end;
  return withPeak && peakDiffers ? `${text} ${dim(`(best ${clock(w.peakStart, tz)}–${clock(w.peakEnd, tz)})`)}` : text;
}

function printActivity(profile: Profile, result: ActivityResult, bundle: ForecastBundle, spot: Spot, skill: Skill, top: number) {
  const tz = bundle.tz;
  console.log(`\n${bold(`${profile.emoji}  ${profile.name}`)} ${dim(`at ${spot.name} · ${skill}`)}`);

  const best = bestDays(result, top);
  if (!best.length) {
    console.log(dim('   No scorable days. ') + dim(result.days.find((d) => d.note)?.note ?? ''));
    return;
  }
  console.log(dim('   Best days'));
  best.forEach((d, n) => {
    console.log(
      `   ${n + 1}. ${bold(dayName(d.date).padEnd(11))} ${bold(String(d.score).padStart(3))} ${d.label!.padEnd(8)} ${windowText(d, tz, true)}  ${dim(d.confidence + ' confidence')}`,
    );
    if (d.reasons.length) console.log(`      ${d.reasons.map(chip).join('  ')}`);
  });

  console.log(dim('   Day by day'));
  for (const d of result.days) {
    if (d.score === null) {
      console.log(`   ${dayName(d.date).padEnd(11)} ${dim('·'.repeat(10))}  ${dim(d.note ?? '')}`);
      continue;
    }
    console.log(`   ${dayName(d.date).padEnd(11)} ${bar(d.score)} ${String(d.score).padStart(3)} ${d.label!.padEnd(8)} ${windowText(d, tz).padEnd(13)} ${dim(d.confidence!)}`);
  }
}

async function main() {
  if (args.help) return usage();
  if (args.list) return listSpots();

  let bundle: ForecastBundle;
  let spot: Spot;
  let spotActivities: string[] | undefined;

  if (args.fixture) {
    const saved = JSON.parse(await readFile(args.fixture, 'utf8')) as { spot: Spot; bundle: ForecastBundle; activities?: string[] };
    ({ bundle, spot } = saved);
    spotActivities = saved.activities;
  } else {
    const fromArgs = spotFromArgs();
    spotActivities = fromArgs.activities;
    const ids = args.activity?.split(',') ?? spotActivities ?? PROFILES.map((p) => p.id);
    const profiles = ids.map((id) => PROFILE_BY_ID[id]).filter(Boolean);
    process.stderr.write(dim(`Fetching forecast for ${fromArgs.spot.name}…\n`));
    ({ bundle, spot } = await buildBundle(fromArgs.spot, profiles, { days: args.days ? Number(args.days) : undefined }));
  }

  const ids = args.activity?.split(',') ?? spotActivities ?? PROFILES.map((p) => p.id);
  const unknown = ids.filter((id) => !PROFILE_BY_ID[id]);
  if (unknown.length) throw new Error(`Unknown activity: ${unknown.join(', ')}. Try --list.`);
  const profiles = ids.map((id) => PROFILE_BY_ID[id]);

  if (args.save) {
    await writeFile(args.save, JSON.stringify({ spot, activities: ids, bundle }));
    process.stderr.write(dim(`Saved bundle to ${args.save}\n`));
  }

  const skill = (args.skill ?? 'intermediate') as Skill;
  const availability = args.free ? parseAvailability(args.free) : undefined;
  const results = profiles.map((p) => ({ profile: p, result: scoreActivity(bundle, spot, p, { skill, availability }) }));

  if (args.json) {
    console.log(JSON.stringify(results.map(({ profile, result }) => ({ activity: profile.id, days: result.days })), null, 2));
    return;
  }

  console.log(bold(`Joe Weather · ${spot.name}`) + dim(`  (${bundle.tz}, generated ${new Date(bundle.generatedAt * 1000).toLocaleString()})`));
  const stations = [spot.tideStation && `tides ${spot.tideStation}`, spot.nwpsGauge && `river ${spot.nwpsGauge}`, spot.usgsSite && `USGS ${spot.usgsSite}`, bundle.snowBase?.station]
    .filter(Boolean).join(' · ');
  if (stations) console.log(dim(`Stations: ${stations}`));
  if (bundle.buoy?.waveHeightFt) {
    const b = bundle.buoy;
    console.log(dim(`Buoy ${b.station} now: ${b.waveHeightFt!.toFixed(1)} ft @ ${b.periodS ?? '?'}s${b.waterTempF ? `, water ${Math.round(b.waterTempF)}°F` : ''}`));
  }
  for (const a of bundle.alerts ?? []) console.log(yellow(`⚠ ${a.event}${a.headline ? ` — ${a.headline}` : ''}`));
  for (const n of bundle.notes ?? []) console.log(dim(`note: ${n}`));

  for (const { profile, result } of results) printActivity(profile, result, bundle, spot, skill, Number(args.top));
  console.log(dim('\nWeather data by Open-Meteo.com · NOAA · USGS · NRCS'));
}

main().catch((e: Error) => {
  console.error(red(e.message));
  process.exit(1);
});
