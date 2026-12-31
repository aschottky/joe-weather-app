# Joe Weather

Add an activity and a spot. Joe finds the best upcoming days, using the weather plus the nature data that actually matters for it: swell, tides, wind direction against the beach, moon and solunar periods, river flow, fresh snow and aurora Kp.

Live at https://joeweather.app (non-commercial).

Published as a work sample by Alexander Schottky (https://schottky.com). All rights reserved.
This is a clean copy of the code: the photos, videos and painted portraits are not included, so pictures are missing when you run it.

## The app

```bash
npm run dev          # Vite on :5173, with /api/* served from api/*.ts by a dev plugin
npm run build        # production build + service worker (PWA)
```

**API routes:**
- `api/forecast.ts` builds one bundle per spot. It's edge-cached for 30 minutes, and scoring happens in the browser.
- `api/geocode.ts` handles place search.
- `api/auth.ts` is Better Auth (sign in with a 6-digit code emailed through Resend; config in `api/_auth.ts`).
- `api/state.ts` stores each account's setup for syncing between devices.

**Accounts and sync:** the app stays local-first. Everything works signed out, from localStorage. Signed in, `src/app/sync.ts` pulls the account's copy when you sign in or return to the app, and pushes edits a moment after you make them. When two devices collide, `src/app/syncMerge.ts` merges per item: whatever this device changed since it last synced wins, and everything else follows the server.
- **Database:** Neon Postgres (free plan) through the Vercel Marketplace, which sets `DATABASE_URL`. `npm run db:migrate` creates or updates the tables: Better Auth's (generated from its config) and `db/app-schema.sql`.
- **Env:** `BETTER_AUTH_SECRET`, `RESEND_API_KEY` (sending only, joeweather.app). `vercel env pull .env.local` gets the dev copies. Without a Resend key, local dev prints sign-in codes to the terminal.
- **Switch:** accounts show in production only with `VITE_ACCOUNTS=on`, because sign-in needs email to work (the joeweather.app DNS records at the registrar). They're always on in dev.

**Screens:**
- Home: the photo hero with Joe's call, the 16-day card strip and the best-window photo cards
- onboarding and "+ Add" (`/start`, `/add`): the photo-tile picker, then spot, then preferences
- activity detail (`/a/:id?d=`): the same video hero as Home, following the chosen day's sky with Joe's call for that day, then the day picker, hourly chart and factor lanes
- Preferences (`/a/:id/preferences`; the old `/tune` path redirects)
- How it works (`/how`): three animated demos (setup, how a day is scored, the 16-day view). They're plain HTML built from the app's own components (`src/app/demos/`), with the timing rules in `MOTION.md`.
- Settings

**The design:**

- **Tokens and shared components:** `src/app/styles/tokens.css`. Don't hardcode hex values elsewhere.
- **Screen styles:** `home.css`, `add.css` and `app.css`.
- **Score tiers:** `tierFor()` in `src/app/art.ts` is where a score becomes a colour. The 85/70/50 cutoffs live in `labelFor()` in the engine.
- **Photos:** `src/app/art.ts` maps each activity to its photos in `public/img/`. Best-window cards pick photos by the window's time of day, and never show the same photo twice unaltered.
- **Hero video:** `src/app/videos.ts` picks a loop for each activity under the spot's current sky, for example surfing in fog or skiing in falling snow. Storms, and combinations with no honest footage, show the plain weather loop instead. The hero stays dark while Joe researches, then fades the loop in.
- **Milt:** Joe's Saint Bernard and sidekick. He shows up while Joe researches, on weather warnings, in empty states, on snow days and on the welcome screen. See `MOTION.md`.
- **Joe's faces:** six expressions (send it, solid, meh, skip, idle, alert). The score-tier faces follow the day's score; idle and alert cover everything else.

## The CLI

```bash
npm install
npm run best-days -- --list                      # seed spots and activities
npm run best-days -- --spot ocean-beach          # surf, fishing, running at Ocean Beach SF
npm run best-days -- --spot springfield --activity hike,hunting --free weekends
npm run best-days -- --spot ocean-beach --activity surf --skill beginner
npm run best-days -- --lat 36.8 --lon -93.46 --water river --flow 250-1500 --activity paddle
npm run best-days -- --fixture test/fixtures/duluth.json --activity aurora   # offline
```

## Tests

```bash
npm test            # unit tests, golden-day scenarios, fixture regressions (offline)
npm run test:live   # contract tests against the real APIs
npm run typecheck
```

- **Golden days** (`test/score.test.ts`) are synthetic conditions where the answer is obvious. For example: 3 ft @ 13s with offshore wind is "Golden", the same swell with 18 mph onshore is blown out, and a kite session in offshore wind always scores 0.
- **Fixtures** (`test/fixtures/*.json`) are real bundles captured with `--save`. They check that real data scores without crashing or producing NaNs.

## How scoring works

All the engine code is in `src/engine/`. It's pure TypeScript with no I/O, so the same code can run in the browser (live re-scoring while you drag a slider) and on the server (alerts).

1. **`ForecastBundle`**: every source is mapped onto one hourly timeline in the spot's time zone. Units are °F, mph, ft, inches and cfs.
2. **Factors** (`factors.ts`) turn the bundle into per-hour values. Examples: estimated surf face height (Komar–Gaughan breaker height from each swell train, faded when the swell comes from outside the spot's window), the onshore wind component, and the solunar period.
3. **Profiles** (`profiles/`) list factors with an `ideal` range and an `ok` range.
   - Inside ideal, a factor scores 1. The edge of `ok` means *marginal* and scores 0.4. Beyond that it drops to a 0.05 floor.
   - `hard` limits veto an hour outright, for example offshore wind for kiting, lightning, or too little snow.
4. **Hour score** = weighted geometric mean × 100, so one terrible factor sinks the hour.
5. **Day score** = the best `minHours` block inside the hours that pass the activity's gate (daylight, dark, legal shooting light, overnight) and the user's free time. The block is then extended while neighbouring hours stay good.
6. **Reason chips** show the strongest positives and the worst negatives, with the time a problem hits ("Onshore 15 mph at 11am"). Non-veto NWS alerts appear as cautions.
7. **Confidence** is high for days 1–3, medium for 4–7 and low after that. It drops a level when heavily weighted data runs out, e.g. river flow past its 5-day forecast.

**How settings layer:** profile defaults → skill preset → the spot's prefs for that activity (e.g. the tide range this break likes) → the user's own tweaks.

**Data that never exists vs. data that runs out:**
- A factor with no data anywhere in the bundle doesn't apply at that spot, like waves on a lake. It's dropped silently.
- A factor whose data runs out, like air quality after about 5 days, is scored as "unknown" (0.7). That way a day with missing data can't outrank one with known good conditions.

## Data sources

| Source | Used for | Notes |
|---|---|---|
| Open-Meteo forecast / marine / air quality | weather, swell, sea-surface temp, AQI | The free tier is **non-commercial only**. Set `OPEN_METEO_API_KEY` before charging anyone. Attribution is required. |
| NOAA CO-OPS | tide highs and lows | Nearest station within 40 km |
| NOAA NDBC | latest buoy reading | Shown for reference only, not scored |
| NWS api.weather.gov | active alerts | The User-Agent carries the site URL on Vercel. Override it with `JOE_CONTACT`. |
| USGS OGC API (`api.waterdata.usgs.gov`) | observed river flow | The legacy waterservices API shuts down in Q1 2027. `USGS_API_KEY` raises the rate limits. |
| NOAA NWPS | river flow forecast | Held steady for 72 hours past the last forecast point |
| NRCS SNOTEL | observed snow depth | Nearest station within 30 km |
| NOAA SWPC | Kp forecast (aurora) | About 3 days ahead |
| astronomy-engine | sun, moon, twilight, solunar | Computed locally |

Station lists are cached in `.cache/`, which is gitignored.

Setup also checks whether a spot is on the water, so surfing or kiting in Springfield, MO gets a heads-up instead of a question about which way the beach faces:
- **Ocean:** `api/coast.ts` measures the distance to the nearest NOAA tide station.
- **Lakes:** `api/water.ts` checks a bundled snapshot of US lakes of 2 km² or more (`src/sources/data/lakes.ts`), built from the USGS National Hydrography Dataset by `npx tsx scripts/make-lakes.ts`. It's a snapshot because the live USGS service takes anywhere from 0.4 to 25 seconds to answer.

## Layout

```
api/           Vercel functions (forecast, geocode)
src/app/       React PWA (pages, components, store, forecast hooks)
src/engine/    scoring engine (types, factors, profiles, score, explain, astro, tide)
src/sources/   data adapters + buildBundle()
src/spots/     seed spots
src/app/styles/ design tokens + page styles (from the handoff)
public/        icons (photos, portraits and videos are not included)
scripts/       best-days CLI, make-stations, make-lakes, db-migrate
test/          unit, golden-day, fixture and live tests
```

