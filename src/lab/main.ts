/**
 * Phase 0 prototype (blueprint ticket P0-01): lab 1 "Add a cache" as one web page.
 * Copied from scale-from-zero-labs/apps/prototype; settings are in config.ts instead of env vars.
 * Plain SVG, the real engine from @sfz/sim, a waitlist form, and play counting.
 * After a pass, an explore mode lets players push traffic until it breaks.
 */
import { tick, evaluateGoal, describeFailure, type DesignShape, type Load, type Metrics, type Flows, type SimState } from './sim';
import { track, src, counting } from './analytics';
import { WAITLIST_URL, EPISODE_URL } from './config';
import './styles.css';


const LAB = {
  start: { cdn: false, loadBalancer: true, appServers: 2, cache: false, dbReplicas: 0, queue: false, workers: 0 } as DesignShape,
  load: { staticRatio: 0, readRatio: 0.9, cacheHitRatio: 0.8, asyncWriteRatio: 0 },
  rps: 800,
  seconds: 20,
  goal: {
    all: [
      { metric: 'errorRate' as const, op: 'eq' as const, value: 0 },
      { metric: 'avgLatencyMs' as const, op: 'lt' as const, value: 100 },
    ],
  },
  hints: ['Look at which box is at 100 percent.', 'Nine in ten requests are reads. What could answer reads without asking the database?'],
  passText: 'The cache now answers 80 percent of reads, so the database handles 224 requests a second instead of 800.',
  failText: 'The database can handle 300 requests a second and it is receiving more than that.',
};

const TICK_MS = 250; // 4 simulated seconds per real second (blueprint 6.2)
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

type Phase = 'build' | 'running' | 'passed' | 'failed';
const state = {
  design: { ...LAB.start } as DesignShape,
  phase: 'build' as Phase,
  runs: 0,
  hintsShown: 0,
  explore: false,
  rps: LAB.rps,
  metrics: null as Metrics | null,
  flows: null as Flows | null,
  second: 0,
  failText: '',
  joined: false,
  everPassed: false,
};

// ---------- Layout of the builder (SVG units) ----------
const W = 360;
const Y = { client: 36, lb: 112, app: 200, merge: 262, cache: 316, db: 404 };
const BOX = { w: 132, h: 44 };
function appX(i: number, n: number): number {
  const gap = n <= 2 ? 140 : 84;
  return W / 2 + (i - (n - 1) / 2) * gap;
}
const appW = (n: number) => (n <= 2 ? 120 : 76);

// ---------- Rendering ----------
const app = document.getElementById('app')!;

function util(m: Metrics | null, which: 'app' | 'db'): number {
  if (!m) return 0;
  return which === 'app' ? m.util.app : m.util.dbPrimary;
}
function utilColor(u: number): string {
  return u >= 95 ? 'var(--bad)' : u >= 70 ? 'var(--warn)' : 'var(--good)';
}

function box(x: number, y: number, w: number, label: string, sub: string, opts: { u?: number; dashed?: boolean; slot?: string; accent?: boolean } = {}): string {
  const { u, dashed, slot, accent } = opts;
  const stroke = accent ? 'var(--accent)' : 'var(--border)';
  const attrs = slot ? `data-slot="${slot}" role="button" tabindex="0" aria-label="${label}" style="cursor:pointer"` : '';
  const bar =
    u !== undefined
      ? `<rect x="${x - w / 2 + 10}" y="${y + 14}" width="${w - 20}" height="4" rx="2" fill="var(--border)"/>
         <rect x="${x - w / 2 + 10}" y="${y + 14}" width="${((w - 20) * Math.min(u, 100)) / 100}" height="4" rx="2" fill="${utilColor(u)}"/>`
      : '';
  return `<g ${attrs}>
    <rect x="${x - w / 2}" y="${y - BOX.h / 2}" width="${w}" height="${BOX.h}" rx="8" fill="var(--surface)" stroke="${stroke}"
      stroke-width="${accent ? 2 : 1.25}" ${dashed ? 'stroke-dasharray="5 4"' : ''}/>
    <text x="${x}" y="${y - 2}" text-anchor="middle" font-size="13" font-weight="600" fill="${dashed ? 'var(--accent)' : 'var(--text)'}">${label}</text>
    ${sub ? `<text x="${x}" y="${y + 11}" text-anchor="middle" font-size="10.5" fill="var(--muted)">${sub}</text>` : ''}
    ${bar}
  </g>`;
}

function line(x1: number, y1: number, x2: number, y2: number): string {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--border)" stroke-width="1.5"/>`;
}

function builderSvg(): string {
  const d = state.design;
  const m = state.metrics;
  const n = d.appServers;
  const canEdit = state.phase !== 'running';
  let s = `<svg class="builder" viewBox="0 0 ${W} 440" role="img" aria-label="System diagram: client, load balancer, ${n} app servers, ${d.cache ? 'a cache, ' : ''}database">`;
  // Links first, so boxes sit on top.
  s += line(W / 2, Y.client + 22, W / 2, Y.lb - 22);
  for (let i = 0; i < n; i++) {
    const x = appX(i, n);
    s += line(W / 2, Y.lb + 22, x, Y.app - 22);
    s += line(x, Y.app + 22, W / 2, Y.merge);
  }
  s += line(W / 2, Y.merge, W / 2, Y.db - 22);
  s += `<g id="dots"></g>`;
  s += box(W / 2, Y.client, BOX.w, 'Users', `${state.rps} requests/s`);
  s += box(W / 2, Y.lb, BOX.w, 'Load balancer', 'spreads traffic');
  for (let i = 0; i < n; i++) s += box(appX(i, n), Y.app, appW(n), n <= 2 ? `App server ${i + 1}` : `App ${i + 1}`, n <= 2 ? '500 req/s max' : '', { u: m ? util(m, 'app') : undefined });
  if (d.cache) {
    s += box(W / 2, Y.cache, BOX.w, 'Cache', m ? `${m.cacheHitRate}% of reads answered` : 'fast memory', { accent: true, slot: canEdit ? 'cache' : undefined });
  } else {
    s += box(W / 2, Y.cache, BOX.w, canEdit ? '+ Add a cache' : 'Empty slot', canEdit ? 'tap to add' : '', { dashed: true, slot: canEdit ? 'cache' : undefined });
  }
  s += box(W / 2, Y.db, BOX.w, 'Database', '300 req/s max', { u: m ? util(m, 'db') : undefined });
  s += `</svg>`;
  return s;
}

function metricsHtml(): string {
  const m = state.metrics;
  const v = (x: number | undefined, unit: string) => (m && x !== undefined ? `${x}${unit}` : '–');
  const errCls = m ? (m.errorRate > 0 ? 'bad' : 'good') : '';
  const latCls = m ? (m.avgLatencyMs >= 100 ? 'bad' : 'good') : '';
  return `<div class="metrics" role="group" aria-label="Live metrics">
    <div class="metric"><b>${v(m?.throughput, '')}</b><span>served/s</span></div>
    <div class="metric ${errCls}"><b>${v(m?.errorRate, '%')}</b><span>errors</span></div>
    <div class="metric ${latCls}"><b>${v(m ? Math.round(m.avgLatencyMs) : undefined, '')}</b><span>avg ms</span></div>
    <div class="metric"><b>${v(m?.cacheHitRate, '%')}</b><span>cache hits</span></div>
  </div>
  <p class="info" style="margin:8px 0 0">${state.phase === 'running' ? `Second ${state.second + 1} of ${LAB.seconds}` : ''}</p>`;
}

function goalChips(): string {
  const m = state.metrics;
  const done = state.phase === 'passed' || state.phase === 'failed';
  const errOk = m ? m.errorRate === 0 : false;
  const latOk = m ? m.avgLatencyMs < 100 : false;
  const cls = (ok: boolean) => (done ? (ok ? 'ok' : 'no') : '');
  return `<div class="goal"><span class="chip ${cls(errOk)}">0% errors</span><span class="chip ${cls(latOk)}">Under 100 ms</span><span class="chip">${LAB.rps} requests/s for ${LAB.seconds} s</span></div>`;
}

function resultHtml(): string {
  if (state.phase === 'passed') {
    const share = `<button id="share">Share this lab</button>`;
    const form =
      WAITLIST_URL || import.meta.env.DEV
        ? state.joined
          ? `<p><b>You're on the list.</b> We'll email you once, when the app launches.</p>`
          : `<form id="waitlist" class="row" style="margin-top:8px">
              <label class="sr" for="email">Email</label>
              <input id="email" type="email" required placeholder="you@example.com" autocomplete="email"/>
              <button class="primary" type="submit">Get early access</button>
            </form>
            <p class="info" style="margin-top:6px">One email when the app launches. 12 lessons, 6 labs and a daily outage puzzle, free.</p>`
        : '';
    return `<section class="card result pass">
      <h2 style="margin:0 0 6px;font-size:17px">Fixed. ${state.runs === 1 ? 'First try.' : `Took ${state.runs} runs.`}</h2>
      <p>${LAB.passText}</p>
      ${form}
      <div class="row" style="margin-top:12px">${share}${state.explore ? '' : `<button id="explore">Now break it</button>`}</div>
    </section>`;
  }
  if (state.phase === 'failed') {
    const hint = !state.explore && state.hintsShown < LAB.hints.length ? `<button id="hint">Hint</button>` : '';
    const hints = LAB.hints.slice(0, state.hintsShown).map((h) => `<li>${h}</li>`).join('');
    return `<section class="card result fail">
      <h2 style="margin:0 0 6px;font-size:17px">${state.explore ? 'It broke.' : 'Not fixed yet.'}</h2>
      <p>${state.failText}</p>
      ${state.explore ? '' : `<p class="muted">${LAB.failText}</p>`}
      ${hints ? `<ul>${hints}</ul>` : ''}
      <div class="row">${hint}</div>
    </section>`;
  }
  return '';
}

function exploreHtml(): string {
  if (!state.explore) return '';
  const d = state.design;
  const running = state.phase === 'running';
  return `<section class="card">
    <h2 style="margin:0 0 6px;font-size:17px">Explore: push it until it breaks</h2>
    <label for="rps">Traffic: <b>${state.rps}</b> requests a second</label>
    <input id="rps" type="range" min="100" max="3000" step="100" value="${state.rps}" ${running ? 'disabled' : ''}/>
    <div class="row">
      <span>App servers</span>
      <button class="icon-btn" id="minus" aria-label="Remove an app server" ${running || d.appServers <= 1 ? 'disabled' : ''}>−</button>
      <b aria-live="polite">${d.appServers}</b>
      <button class="icon-btn" id="plus" aria-label="Add an app server" ${running || d.appServers >= 4 ? 'disabled' : ''}>+</button>
      <button id="toggleCache" ${running ? 'disabled' : ''}>${d.cache ? 'Remove cache' : 'Add cache'}</button>
    </div>
    <p class="info">Each app server handles 500 requests a second and the database 300. Which one breaks first at 2,000?</p>
  </section>`;
}

function render(): void {
  const running = state.phase === 'running';
  app.innerHTML = `
    <header><span class="brand">SCALE FROM ZERO LABS · LAB 1</span>
      <button class="icon-btn" id="info" aria-label="About this simulation">ⓘ</button></header>
    <h1>The database is drowning. Fix it without adding servers.</h1>
    <p class="muted">${LAB.rps} requests arrive every second and 9 in 10 are reads. Most of them are failing.</p>
    ${goalChips()}
    <section class="card" style="padding:8px">${builderSvg()}</section>
    <section class="card">${metricsHtml()}</section>
    <div class="row">
      <button class="primary" id="run" ${running ? 'disabled' : ''}>${running ? 'Running…' : state.runs ? 'Run again' : 'Run traffic'}</button>
      <button id="reset" ${running ? 'disabled' : ''}>Reset</button>
    </div>
    ${resultHtml()}
    ${exploreHtml()}
    <div id="about" class="card info" hidden>
      This is a simplified teaching model. Each component has a fixed capacity and a base latency. Latency rises as a component
      nears capacity. Real systems have many more variables.
    </div>
    <footer><a href="${EPISODE_URL}" target="_blank" rel="noopener">Watch the episode</a><a href="../">More free labs</a>
      <span>Free, no sign-up.${counting ? ' Plays are counted anonymously, with no personal data, to see whether this lab helps.' : ''}</span></footer>`;
  bind();
}

// ---------- Request dots ----------
interface Dot {
  pts: [number, number][];
  t: number;
  color: string;
  el: SVGCircleElement;
}
let dots: Dot[] = [];
const acc: Record<string, number> = {};
let rr = 0;
const SVGNS = 'http://www.w3.org/2000/svg';

function spawn(key: string, perSecondShare: number, make: () => [number, number][], color: string): void {
  // At most 12 dots per second on a link, in proportion to its share of traffic (blueprint 6.2).
  acc[key] = (acc[key] ?? 0) + 12 * perSecondShare * (TICK_MS / 1000);
  const layer = document.getElementById('dots');
  while (acc[key] >= 1 && layer) {
    acc[key] -= 1;
    const el = document.createElementNS(SVGNS, 'circle');
    el.setAttribute('r', '3.5');
    el.setAttribute('fill', color);
    layer.appendChild(el);
    dots.push({ pts: make(), t: -Math.random() * 0.2, color, el });
  }
}

function emitDots(f: Flows): void {
  if (reducedMotion || f.arrivals <= 0) return;
  const n = state.design.appServers;
  const R = f.arrivals;
  const nextApp = () => appX(rr++ % n, n);
  const top: [number, number][] = [
    [W / 2, Y.client + 22],
    [W / 2, Y.lb - 22],
  ];
  spawn('in', 1, () => top, 'var(--muted)');
  spawn('drop', f.appDropped / R, () => {
    const x = nextApp();
    return [[W / 2, Y.lb + 22], [x, Y.app - 22]];
  }, 'var(--bad)');
  spawn('hit', f.cacheHits / R, () => {
    const x = nextApp();
    return [[x, Y.app + 22], [W / 2, Y.merge], [W / 2, Y.cache - 22]];
  }, 'var(--good)');
  const dbOk = f.toPrimary - f.primaryDropped;
  spawn('db', dbOk / R, () => {
    const x = nextApp();
    return [[x, Y.app + 22], [W / 2, Y.merge], [W / 2, Y.db - 22]];
  }, 'var(--accent)');
  spawn('dbdrop', f.primaryDropped / R, () => {
    const x = nextApp();
    return [[x, Y.app + 22], [W / 2, Y.merge], [W / 2, Y.db - 22]];
  }, 'var(--bad)');
}

function along(pts: [number, number][], t: number): [number, number] {
  const segs = pts.length - 1;
  const pos = Math.max(0, Math.min(0.9999, t)) * segs;
  const i = Math.floor(pos);
  const k = pos - i;
  return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k];
}

let last = performance.now();
function frame(now: number): void {
  const dt = (now - last) / 1000;
  last = now;
  dots = dots.filter((d) => {
    d.t += dt / 0.6; // 0.6 s per path
    if (d.t >= 1) {
      d.el.remove();
      return false;
    }
    const [x, y] = along(d.pts, d.t);
    d.el.setAttribute('cx', x.toFixed(1));
    d.el.setAttribute('cy', y.toFixed(1));
    d.el.setAttribute('opacity', d.t < 0 ? '0' : '1');
    return true;
  });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---------- Running the simulation ----------
let timer: number | undefined;

function run(): void {
  if (state.phase === 'running') return;
  state.runs++;
  state.phase = 'running';
  state.second = 0;
  state.metrics = null;
  const perSecond: Metrics[] = [];
  let sim: SimState = { backlog: 0 };
  track(state.explore ? 'explore_run' : 'lab_run', {
    run: state.runs,
    cache: state.design.cache,
    rps: state.rps,
    app_servers: state.design.appServers,
  });
  render();
  const load: Load = { ...LAB.load, rps: state.rps };
  const step = () => {
    const r = tick({ ...state.design, killed: [] }, load, sim);
    sim = r.state;
    perSecond.push(r.metrics);
    state.metrics = r.metrics;
    state.flows = r.flows;
    // Update in place during the run to keep the dots layer alive.
    const svgHost = app.querySelector('section.card') as HTMLElement | null;
    if (svgHost) {
      const layer = document.getElementById('dots');
      const kept = layer ? Array.from(layer.childNodes) : [];
      svgHost.innerHTML = builderSvg();
      const newLayer = document.getElementById('dots');
      kept.forEach((c) => newLayer?.appendChild(c));
    }
    const metricsHost = app.querySelectorAll('section.card')[1] as HTMLElement | undefined;
    if (metricsHost) metricsHost.innerHTML = metricsHtml();
    emitDots(r.flows);
    state.second++;
    if (state.second >= LAB.seconds) {
      window.clearInterval(timer);
      finish(perSecond);
    }
  };
  step();
  timer = window.setInterval(step, reducedMotion ? 30 : TICK_MS);
}

function finish(perSecond: Metrics[]): void {
  const goal = state.explore ? { all: [{ metric: 'errorRate' as const, op: 'eq' as const, value: 0 }] } : LAB.goal;
  const r = evaluateGoal(goal, perSecond);
  if (r.passed) {
    state.phase = 'passed';
    if (!state.everPassed) track('lab_passed', { runs: state.runs, hints: state.hintsShown });
    state.everPassed = true;
  } else {
    state.phase = 'failed';
    state.failText = describeFailure(r);
    track(state.explore ? 'explore_broke' : 'lab_failed', { run: state.runs, rps: state.rps });
  }
  render();
  (document.querySelector('.result') as HTMLElement | null)?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'nearest' });
}

// ---------- Events ----------
function bind(): void {
  const on = (id: string, fn: () => void) => document.getElementById(id)?.addEventListener('click', fn);
  on('run', run);
  on('reset', () => {
    state.design = { ...LAB.start, appServers: state.explore ? state.design.appServers : 2 };
    state.design.cache = false;
    state.phase = state.everPassed && state.explore ? 'passed' : 'build';
    state.metrics = null;
    render();
  });
  on('info', () => {
    const a = document.getElementById('about');
    if (a) a.hidden = !a.hidden;
  });
  on('hint', () => {
    state.hintsShown++;
    track('hint_shown', { n: state.hintsShown });
    render();
  });
  on('explore', () => {
    state.explore = true;
    state.phase = 'build';
    track('explore_opened');
    render();
  });
  on('plus', () => {
    state.design.appServers = Math.min(4, state.design.appServers + 1);
    render();
  });
  on('minus', () => {
    state.design.appServers = Math.max(1, state.design.appServers - 1);
    render();
  });
  on('toggleCache', () => {
    state.design.cache = !state.design.cache;
    render();
  });
  on('share', async () => {
    const url = location.origin + location.pathname + '?src=share';
    const text = 'Can you fix this system in one change? A free system design lab, no sign-up.';
    track('share_tapped');
    try {
      if (navigator.share) await navigator.share({ title: 'Scale From Zero Labs', text, url });
      else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        const b = document.getElementById('share');
        if (b) b.textContent = 'Link copied';
      }
    } catch {
      /* the user closed the share sheet */
    }
  });
  const rpsInput = document.getElementById('rps') as HTMLInputElement | null;
  rpsInput?.addEventListener('input', () => {
    state.rps = Number(rpsInput.value);
    const lbl = rpsInput.previousElementSibling?.querySelector('b');
    if (lbl) lbl.textContent = String(state.rps);
  });
  rpsInput?.addEventListener('change', () => render());
  document.querySelectorAll<SVGGElement>('[data-slot="cache"]').forEach((g) => {
    const toggle = () => {
      if (state.phase === 'running') return;
      state.design.cache = !state.design.cache;
      if (state.phase !== 'passed') state.phase = 'build';
      track('slot_toggled', { slot: 'cache', on: state.design.cache });
      render();
    };
    g.addEventListener('click', toggle);
    g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggle();
      }
    });
  });
  const form = document.getElementById('waitlist') as HTMLFormElement | null;
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = (document.getElementById('email') as HTMLInputElement).value.trim();
    const button = form.querySelector('button');
    if (button) button.disabled = true;
    try {
      if (!WAITLIST_URL) throw new Error('WAITLIST_URL in config.ts is not set; the waitlist only works once it is.');
      const body = new FormData();
      body.append('email', email);
      body.append('src', src);
      const res = await fetch(WAITLIST_URL, { method: 'POST', body, headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      state.joined = true;
      track('waitlist_joined'); // the email itself is never sent to analytics
      render();
    } catch (err) {
      if (button) button.disabled = false;
      const p = document.createElement('p');
      p.className = 'info';
      p.style.color = 'var(--bad)';
      p.textContent = 'Could not join right now. Please try again in a minute.';
      form.after(p);
      console.warn(err);
    }
  });
}

track('lab_view');
render();
