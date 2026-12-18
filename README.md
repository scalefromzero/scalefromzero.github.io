# Scale From Zero Labs

Interactive companion sites for **Scale From Zero**, the system design series that builds software from one computer to millions of users. Every episode gets its own page of hands-on labs, linked from the video description.

| Page | URL (after deploy) |
|---|---|
| Season hub + Episode 00 | `https://scalefromzero.github.io/` |
| Episode 01, Inside One Computer | `https://scalefromzero.github.io/e01/` |
| Episode 02, When the Cache Is Wrong | `https://scalefromzero.github.io/e02/` |
| Episode 03, What's Really Behind Every App | `https://scalefromzero.github.io/e03/` |
| Episode 04, Why 99.9% Uptime Still Means 9 Hours Down | `https://scalefromzero.github.io/e04/` |
| Episode 05, How a Message Crosses the Internet | `https://scalefromzero.github.io/e05/` |
| Episode 06, TCP vs UDP | `https://scalefromzero.github.io/e06/` |
| Episode 07, DNS | `https://scalefromzero.github.io/e07/` |
| Episode 08, HTTP | `https://scalefromzero.github.io/e08/` |
| Episode 09, What Happens When You Type google.com | `https://scalefromzero.github.io/e09/` |
| Episode 10, APIs | `https://scalefromzero.github.io/e10/` |
| Episode 11, CDNs | `https://scalefromzero.github.io/e11/` |
| Episode 12, Load balancers | `https://scalefromzero.github.io/e12/` |
| Episode 13, Consistent hashing | `https://scalefromzero.github.io/e13/` |
| Episode 14, Netflix | `https://scalefromzero.github.io/e14/` |
| Episode 15, WebSockets | `https://scalefromzero.github.io/e15/` |
| Episode 16, WhatsApp | `https://scalefromzero.github.io/e16/` |
| Episode 17, SQL databases | `https://scalefromzero.github.io/e17/` |
| Episode 18, NoSQL | `https://scalefromzero.github.io/e18/` |
| Episode 19, Replication and sharding | `https://scalefromzero.github.io/e19/` |
| Episode 20, The CAP theorem | `https://scalefromzero.github.io/e20/` |
| Episode 21, Object storage | `https://scalefromzero.github.io/e21/` |
| Episode 22, Message queues | `https://scalefromzero.github.io/e22/` |
| Episode 23, Instagram | `https://scalefromzero.github.io/e23/` |
| Episode 24, YouTube, the season finale | `https://scalefromzero.github.io/e24/` |
| Lab 1, Fix the slow database (the labs app's demand test, see below) | `https://scalefromzero.github.io/lab/` |
| **Scale From Zero AI** hub, A00–A24 | `https://scalefromzero.github.io/ai/` (see below) |

## Free ebook

`public/book/Scale-From-Zero-Quick-Notes.pdf` is published at `https://scalefromzero.github.io/book/Scale-From-Zero-Quick-Notes.pdf`: 56 A5 pages, two per episode. To update it, rebuild it from the book source (`render.mjs`) and replace this file.

## Run it

```bash
npm ci
npm run dev        # http://localhost:5173  (hub) and /e01/
npm run build      # type-checks, then writes dist/
npm run preview    # serves dist/ exactly as GitHub Pages will
```

Node 20 or newer.

## Deploy (GitHub Pages)

1. Push to `main`. `.github/workflows/deploy.yml` builds and publishes `dist/`.
2. One time only: repo **Settings → Pages → Build and deployment → Source: GitHub Actions**.

The build uses relative paths, so it works under `/scale-from-zero/`, on a custom domain, or from any folder.

## Layout

```
index.html            season hub (E00 content, 3D tower, season map)
e01/ … e24/          one index.html per episode
src/kit/              shared by every episode
  libs.ts             the animation toolbox, lazy-loaded (see below)
  season.ts           all 25 episodes: titles, floors, site on/off, YouTube links
  ui.ts               top bar, footer, lab sections, quiz, sound effects
  theme.css           colours, fonts and components from the videos
  labs.css            shared lab widgets (meters, slots, lanes, charts)
  flow.ts             boxes-and-arrows diagram with travelling tokens
  chart.ts            Chart.js with the site's dark styling (E17 on)
  labs/scaling.ts     scale up vs scale out lab (E01, E03)
src/hub/              hub page code (three.js tower, Rough.js house lab)
src/eNN/              episode code; one file per lab in labs/
public/               fonts, sound effects and thumbnails from the videos
```

## The animation toolbox

Every library is installed from npm and bundled, but a page only downloads a library when one of its labs calls it (`await lib.three()`, `await lib.gsap()`, …).

| Key | Library | Use it for | Used in |
|---|---|---|---|
| `three` | three.js | 3D scenes | hub tower, E01 hierarchy, E03 3D map, E04 server grid, E05 globe, E06 two lanes |
| `gsap` | GSAP + ScrollTrigger | timelines, tweened numbers, scroll stories | hub, E01, E02 hero, E03 map trace, E04 year ring, E05 packets, E06 handshake/HOL/receipts |
| `d3` | D3 | data-driven SVG, log scales, axes | E01 latency ladder, E03 flat map, E04 p99 histogram, E05 wires/network/globe coastline |
| `chart` | Chart.js | live line and bar charts | E01 cache labs, E02 sale day/TTL/eviction, E03 monitoring, E04 nines multiply |
| `matter` | Matter.js | 2D physics | E01 power cut, E04 flash-sale queue |
| `pixi` | PixiJS | thousands of moving sprites (requests, packets) | E01 + E03 scaling, E02 hit and miss, E05 shared motorway |
| `anime` | anime.js | staggered DOM/SVG sequences | E01 bits/CPU, E03 restaurant/pipeline, E04 priorities, E05 packets/cable, E06 sorting game |
| `rough` | Rough.js | hand-drawn diagrams | hub house, E01 desk, E02 whiteboard |
| `motion` | Motion | springy UI micro-animations | E04 pizza/budget, E05 address counter/router, E06 ports |
| `p5` | p5.js | creative-coding sketches | available |
| `lottie` | lottie-web | After Effects / Lottie animations | available |
| `lenis` | Lenis | smooth scrolling | available |

Add a library: `npm i <package>`, then add one line to `src/kit/libs.ts`.

Map data: `world-atlas` (Natural Earth, public domain) with `topojson-client` (ISC), for the E05 globe.

Licences: all MIT/ISC except p5.js (LGPL-2.1) and GSAP (free "standard" licence, not OSI open source; fine for this use).

## Add an episode page

From Episode 7 on, pages use `src/kit/episode.ts` (`episodePage({...})`): give it a hero, a list of labs and the quiz, and it builds the page. Shared widgets for these pages live in `src/kit/extra.css`.


1. Copy `e01/index.html` to `eNN/index.html`. Change the `<title>`, description, `og:image` and the script path to `/src/eNN/main.ts`.
2. Create `src/eNN/main.ts` (copy `src/e01/main.ts`) and put one lab per file in `src/eNN/labs/`.
3. In `src/kit/season.ts`, set `site: true` for the episode. Its window lights up on the hub tower and its card links to the page.
4. When the video is public, paste its link into `youtube`. Every lab's chapter button then jumps to that moment in the video.
5. `npm run build`, check `npm run preview`, push.

Vite finds every `eNN/index.html` automatically, so nothing else needs changing.

## Scale From Zero AI (`/ai/`)

The AI series lives in the same site, sharing the kit, theme and deploy. Its pages:

| Page | URL (after deploy) |
|---|---|
| AI hub + Episode A00 (engine-and-car lab, five questions, act map) | `https://scalefromzero.github.io/ai/` |
| Episodes A01–A24 | `https://scalefromzero.github.io/ai/a01/` … `/ai/a24/` |

How it fits together:

- `ai/index.html` loads `src/ai/hub.ts`. Every `ai/aNN/index.html` sets `<main id="app" data-ep="aNN">` and loads one shared entry, `src/ai/main.ts`, which imports `src/ai/pages/aNN.ts`.
- `src/ai/kit/series.ts`: one entry per episode (title, blurb, act, release date, `youtube`, and `ch`, the start second of each script scene).
- `src/ai/kit/page.ts`: `aiPage({...})` builds an episode page (hero, three labs, quiz, sources, next link) with the AI top bar.
- `src/ai/kit/widgets.ts`: building blocks used by most labs: `stepper` (walk a trace), `toggles` (switch defences or layers, then run), `picker` (scenario cards), `sliders` (calculator with stats and bars).
- `src/ai/sources.ts` is generated from each runbook's facts table (§2a) and printed at the bottom of every page.
- `vite.config.ts` picks up `ai/index.html` and every `ai/aNN/index.html` automatically.

Add or change an AI page: edit `src/ai/pages/aNN.ts`. Each lab gives a script scene id (`scene: "s07"`), and the chapter button shows that scene's start time.

When an AI video goes public, paste its link into `youtube` in `series.ts`, and replace that episode's `ch` with the real chapter times. Until then, `ch` holds **estimates**: script words before each scene × 0.386 s (Season 1's calibration), and the page says so under the hero.

## Chapter times for unreleased episodes

All chapter buttons (E00–E24) use the real chapter times from each episode's YouTube package. E24's package lists fewer chapters, so its lab times come from the rendered timeline's scene starts (within about 1 s).

## Rules the labs follow

- Every lab maps to a video chapter, with the same words and numbers as the narration.
- Numbers are rounded orders of magnitude, with sources on the page.
- Works on a phone, and respects "reduce motion".
- Sound effects are off until the viewer turns them on.
- No sign-up, no tracking. Only the viewer's sound setting is remembered, in their own browser.
- One exception: `/lab/` is the demand test for the Scale From Zero Labs app. Once `POSTHOG_KEY` is set in `src/lab/config.ts`, it counts plays anonymously (a random id and the link's `?src=` tag, no personal data) and the page says so. With `WAITLIST_URL` set, it shows an optional email form.

## Lab 1 (`/lab/`)

A copy of `apps/prototype` from the scale-from-zero-labs repo, built by this site's own build. The simulation engine is copied into `src/lab/sim/`; keep it in step with `packages/sim` there.

1. In `src/lab/config.ts`, set `POSTHOG_KEY` (a free PostHog project's API key) and `WAITLIST_URL` (for example a Formspree form that accepts the fields `email` and `src`).
2. Link to it with a tag per place, so PostHog shows where players came from: `https://scalefromzero.github.io/lab/?src=yt-e09` in E09's description, `?src=yt-e09-pin` in its pinned comment, and so on.
3. Events: `lab_view`, `lab_run`, `hint_shown`, `slot_toggled`, `lab_passed`, `lab_failed`, `explore_opened`, `explore_run`, `explore_broke`, `share_tapped`, `waitlist_joined`.
