// Photography and wording per activity, from the design handoff.
// No emoji or icon placeholders anywhere: every activity is a real photo.

import { labelFor, type Label } from '../engine/index.js';
import type { Sky } from '../sky.js';
import { activityVideo, posterPath, videoPath, WEATHER_CLIPS } from './videos.js';

const img = (name: string) => `/img/${name}`;

export type Light = 'dawn' | 'midday' | 'dusk';

interface Art {
  /** Picker tile / thumbnail. */
  tile: string;
  /** Photos by time of day, used to vary the best-window cards. */
  light?: Partial<Record<Light, string>>;
  /** "the best ___ at <spot>" in Joe's call. */
  noun: string;
}

export const ART: Record<string, Art> = {
  surf: { tile: 'wave-surf.jpg', light: { midday: 'surf-midday.jpg', dawn: 'wave-surf.jpg' }, noun: 'surf' },
  kite: { tile: 'kiteboard.jpg', noun: 'kite session' },
  paddle: { tile: 'kayak.jpg', noun: 'paddle' },
  fishing: { tile: 'fishing.jpg', noun: 'fishing' },
  hunting: { tile: 'hunt-dawn.jpg', light: { dawn: 'hunt-dawn.jpg', midday: 'hunt-midday.jpg', dusk: 'hunt-dusk.jpg' }, noun: 'hunt' },
  hike: { tile: 'ridge-hike.jpg', light: { midday: 'hike-midday.jpg', dawn: 'ridge-hike.jpg' }, noun: 'hike' },
  run: { tile: 'running.jpg', noun: 'run' },
  bike: { tile: 'cycling.jpg', noun: 'ride' },
  camping: { tile: 'camping.jpg', noun: 'night out' },
  stargazing: { tile: 'stargazing.jpg', noun: 'night under the stars' },
  aurora: { tile: 'aurora.jpg', noun: 'aurora night' },
  ski: { tile: 'skiing.jpg', noun: 'ski day' },
};

/** Joe's six expressions (public/img/joe/). */
export type JoeMood = 'send-it' | 'solid' | 'meh' | 'skip' | 'idle' | 'alert';
/** Bump when the faces change: /img/ is cached for weeks (browser + service worker). */
const JOE_ART = 'hawaiian';
const face = (file: string) => img(`joe/${file}?v=${JOE_ART}`);
export const joeFace = (mood: JoeMood) => ({ src: face(`${mood}.jpg`), srcSet: `${face(`${mood}.jpg`)} 1x, ${face(`${mood}@2x.jpg`)} 2x` });
/** What the home hero shows for an activity: a video loop when we have one, else its photos. */
export interface HeroMedia {
  photos: string[];
  video?: { mp4: string; poster: string };
  /** object-position for the photos. */
  position?: string;
}

const hero = (...names: string[]) => names.map((n) => img(`hero/${n}`));

/** Full-resolution hero photos per activity (public/img/hero/). Video loops get added here. */
const HERO: Record<string, HeroMedia> = {
  surf: { photos: hero('wave-surf.jpg', 'surf-midday.jpg') },
  kite: { photos: hero('kiteboard.jpg') },
  paddle: { photos: hero('kayak.jpg') },
  fishing: { photos: hero('fishing.jpg') },
  hunting: { photos: hero('hunt-dawn.jpg', 'hunt-midday.jpg', 'hunt-dusk.jpg') },
  hike: { photos: hero('ridge-hike.jpg', 'hike-midday.jpg') },
  run: { photos: hero('running.jpg') },
  bike: { photos: hero('cycling.jpg') },
  camping: { photos: hero('camping.jpg') },
  stargazing: { photos: hero('stargazing.jpg') },
  aurora: { photos: hero('aurora.jpg') },
  ski: { photos: hero('skiing.jpg') },
};

/**
 * The hero for an activity: its loop for the spot's current sky (surfing in fog, skiing in
 * falling snow...; see ACTIVITY_VIDEO in videos.ts), over its photos for reduced motion.
 */
export function heroMediaFor(profileId: string, sky?: Sky): HeroMedia {
  const base = HERO[profileId] ?? { photos: hero('hunt-dawn.jpg') };
  const v = activityVideo(profileId, sky);
  if (!v) return base;
  return { ...base, video: { mp4: videoPath(v.kind, v.key), poster: posterPath(v.kind, v.key) } };
}

/** While Joe researches the sky isn't known yet: stay dark rather than start a loop we'd swap out. */
export const HERO_PENDING: HeroMedia = { photos: [] };

/** Welcome hero: the visitor's current local weather as a loop, else the activity montage. */
export function welcomeMedia(sky?: Sky): HeroMedia {
  if (!sky || !WEATHER_CLIPS[sky]) return WELCOME_HERO;
  return { photos: [posterPath('wx', sky)], video: { mp4: videoPath('wx', sky), poster: posterPath('wx', sky) } };
}

/** First visit: show the range of activities Joe watches. */
export const WELCOME_HERO: HeroMedia = {
  photos: hero('hunt-dawn.jpg', 'wave-surf.jpg', 'ridge-hike.jpg', 'skiing.jpg', 'aurora.jpg', 'camping.jpg'),
};

export const tileFor = (profileId: string) => img(ART[profileId]?.tile ?? 'hero-forest.jpg');
export const nounFor = (profileId: string) => ART[profileId]?.noun ?? 'day out';

/** Time-of-day bucket for a window starting at a local hour. */
export const lightAt = (hour: number): Light => (hour < 10 ? 'dawn' : hour < 16 ? 'midday' : 'dusk');

export interface WindowPhoto {
  src: string;
  light: Light;
  /** Mirror the photo (a repeat of one already on screen). */
  flip: boolean;
  /** object-position, shifted for repeats so the crop differs. */
  position: string;
  /** Warm/cool wash when the photo wasn't shot in this window's light. */
  tint: Light | null;
}

const REPEAT_POSITIONS = ['50% 50%', '78% 45%', '22% 55%'];

/**
 * Photos for several windows of one activity. Per the handoff, prefer a photo that
 * matches each window's light and avoid showing one image as identical cards: repeats
 * are mirrored and re-cropped, and off-light photos get a dawn/dusk wash.
 */
export function windowPhotos(profileId: string, lights: Light[]): WindowPhoto[] {
  const art = ART[profileId];
  const uses = new Map<string, number>();
  return lights.map((light) => {
    const exact = art?.light?.[light];
    const options = [exact, ...Object.values(art?.light ?? {}), art?.tile].filter((x): x is string => !!x);
    const pick = options.find((o) => !uses.has(o)) ?? exact ?? options[0] ?? 'hero-forest.jpg';
    const n = uses.get(pick) ?? 0;
    uses.set(pick, n + 1);
    const lightOf = Object.entries(art?.light ?? {}).find(([, f]) => f === pick)?.[0] as Light | undefined;
    return {
      src: img(pick),
      light,
      flip: n % 2 === 1,
      position: REPEAT_POSITIONS[n % REPEAT_POSITIONS.length],
      tint: lightOf === light || light === 'midday' ? null : light,
    };
  });
}

// ---- Score tiers: the one place a score becomes a colour (cutoffs live in labelFor) ----

export type TierKey = 'send-it' | 'solid' | 'meh' | 'skip';

const TIER_KEY: Record<Label, TierKey> = { Golden: 'send-it', Solid: 'solid', Meh: 'meh', Skip: 'skip' };

export function tierFor(score: number): { key: TierKey; label: Label } {
  const label = labelFor(score);
  return { key: TIER_KEY[label], label };
}

export const tierClass = (score: number | null | undefined) =>
  score === null || score === undefined ? '' : `tier-${tierFor(score).key}`;
