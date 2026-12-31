# MOTION.md: how Joe Weather moves

Read this in full before building or changing any animation: the "How it works" demos, loading states, hero transitions and Milt. Colours and type come from `src/app/styles/tokens.css`. This file covers how things move.

## Feel
Joe is a laid-back local who knows his stuff. Motion should feel **calm, warm and sure**: things settle into place, nothing bounces or spins for show. A demo should feel like Joe walking you through it, not like an ad.

## Timing
| Use | Duration | Easing |
|---|---|---|
| Something enters (card, row, chip) | 450–600 ms | ease-out cubic, `cubic-bezier(0.22, 1, 0.36, 1)` |
| Something leaves | 250–300 ms | ease-in, `cubic-bezier(0.55, 0, 1, 0.45)` |
| Scene change (whole stage) | 500 ms crossfade plus a 16 px drift | ease-in-out |
| Numbers counting (scores) | 700–1000 ms | ease-out |
| Stagger between siblings | 60–90 ms | – |
| Hold before the next idea | ≥ 1.2 s; ≥ 2 s on anything with text to read | – |
| Background footage crossfade | 1.2–1.6 s | ease-in-out (matches the hero) |

- **One idea per chapter.** Each chapter of a demo shows one thing and gets one caption of 8 words or fewer.
- Demos run 12–18 s, then hold the last frame for at least 1.5 s before looping.
- The "finger" (a tap dot) moves in a straight line, eased, arrives 300 ms before it taps, and leaves a 400 ms ripple.

## Colour in motion
- The canvas is `--paper`, text is `--ink`, and highlights are `--amber`.
- Scores always use the tier colours (`tierClass` / `tierFor`): Golden amber, Solid teal, Meh slate, Skip sand. A score that changes tier changes colour with it.
- Problems and vetoes use `--coral`. Never use red flashes or shakes.

## Type
- Display: Fraunces (headlines, scores, Joe's call). Body: Inter.
- Never animate letter-spacing or font size. Move text as a block (fade plus a small drift). The only exception is typing into an input, at about 14 characters a second.

## Real components only
Demos reuse the app's own pieces as structural donors: `JoeAvatar`, `ScoreRing`, `DayCardBody`, `Chips`, `Compass`, the setup tiles and the research checklist. A demo that looks different from the app is wrong. If a demo needs a new look, build it in the app first.

## Accessibility
- Everything respects `prefers-reduced-motion`. When it's set, demos don't autoplay, and the chapter buttons jump straight to each chapter's finished frame with no tweening.
- Every demo has a visible caption and a written list of its steps, so nothing is only in the motion.
- Autoplay only while the demo is on screen, and stop when it scrolls away. Always show a pause button.

## Joe and Milt
- Joe's face changes in a 300 ms crossfade, never with a slide or zoom.
- Milt (Joe's Saint Bernard; poses in `public/img/milt/`, see `src/app/components/Milt.tsx`) gets the playful motion. Joe stays still and sure.
  - **Tail wag:** painted frames 1 → 2 → 3 → 2, 0.6 s per wag, `steps(4, jump-none)`. Frames 6–8 swing the tail past the painting's edge, so they aren't used. Only the tail patch animates, over the tail-less body.
  - **Sniffing** (loading): he stays put. A still painting can't walk without gliding, so never slide him across the screen. Two sniffs (the nose dips 2°, pivoting on his back feet) then a pause, on a 2.6 s loop, and each sniff lifts a small, soft puff of scent at his nose.
  - Every other pose (alert, sleeping, snow, tangled) is still. He's a cameo, never the main event, and never covers Joe's call.
