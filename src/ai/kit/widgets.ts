/** Reusable lab building blocks for the AI series: step-through traces, toggle experiments,
 *  scenario pickers, slider calculators and bar readouts. Each returns plain DOM, so pages stay small. */
import { h, sfx, takeaway, sleep, reducedMotion, fmt } from "../../kit/ui";
import { stat, seg } from "../../kit/episode";

export { h, sfx, takeaway, fmt, stat, seg };
export const wait = (ms: number) => sleep(reducedMotion() ? 0 : ms);
export const term = (min = 170) => h("pre.term.ai-term", { style: `min-height:${min}px`, "aria-live": "polite" });
export const say = (text = "") => h("p.ai-say", { "aria-live": "polite" }, text);
export const note = (text: string) => h("p.note", { style: "margin:0" }, text);
export const money = (v: number) => (v >= 100 ? `$${fmt(v)}` : v >= 1 ? `$${fmt(v, 2)}` : v >= 0.01 ? `${fmt(v * 100, 1)}¢` : `${fmt(v * 100, 3)}¢`);

/* ── Bars: labeled horizontal bars that animate to a value ── */
export function bars(rows: { label: string; colour: string }[]) {
  const els = rows.map((r) => {
    const i = h("i", { style: `background:var(${r.colour})` }), b = h("b", {}, "–");
    return { el: h("div.ai-bar", {}, h("span", {}, r.label), h("div.t", {}, i), b), i, b };
  });
  return {
    el: h("div.ai-bars", {}, ...els.map((e) => e.el)),
    set(values: number[], labels: string[], max = Math.max(...values, 1e-9)) {
      values.forEach((v, k) => { els[k].i.style.width = `${Math.max(0, Math.min(100, (v / max) * 100))}%`; els[k].b.textContent = labels[k]; });
    },
  };
}

/* ── Stepper: a row of boxes, and a trace you walk through one step at a time ── */
export type Step = { at: number; say: string; log?: string; bad?: boolean };
export function stepper(bench: HTMLElement, o: { nodes: string[]; steps: Step[]; take: string; extra?: HTMLElement; onStep?: (i: number) => void }) {
  const nodes = o.nodes.map((n) => h("div.node", {}, n));
  const row = h("div.ai-nodes", {}, ...nodes);
  const text = say("Press Next to follow the request.");
  const log = term(150);
  let i = -1, playing = false;
  const back = h("button.btn", { type: "button" }, "← Back"), nxt = h("button.btn.primary", { type: "button" }, "Next step →"), play = h("button.btn", { type: "button" }, "▶ Play all");
  const counter = h("span.chip", {}, `0 / ${o.steps.length}`);
  function show() {
    nodes.forEach((n, k) => { n.classList.remove("on", "bad", "done"); });
    const seen = o.steps.slice(0, i + 1);
    seen.forEach((s) => nodes[s.at].classList.add("done"));
    if (i >= 0) { const s = o.steps[i]; nodes[s.at].classList.add(s.bad ? "bad" : "on"); text.textContent = s.say; }
    else text.textContent = "Press Next to follow the request.";
    log.textContent = seen.filter((s) => s.log).map((s) => s.log).join("\n");
    counter.textContent = `${i + 1} / ${o.steps.length}`;
    (back as HTMLButtonElement).disabled = i < 0; (nxt as HTMLButtonElement).disabled = i >= o.steps.length - 1;
    o.onStep?.(i);
  }
  back.addEventListener("click", () => { i = Math.max(-1, i - 1); show(); });
  nxt.addEventListener("click", () => { i = Math.min(o.steps.length - 1, i + 1); sfx(o.steps[i].bad ? "miss" : "tick", 0.2); show(); });
  play.addEventListener("click", async () => {
    if (playing) return; playing = true; i = -1; show();
    for (let k = 0; k < o.steps.length; k++) { i = k; show(); sfx(o.steps[k].bad ? "miss" : "tick", 0.15); await wait(1100); }
    playing = false;
  });
  bench.append(row, h("div.bench-grid", { style: "margin-top:12px" },
    h("div.ai-col", {}, text, h("div.row", {}, back, nxt, play, counter), o.extra ?? null), log), takeaway(o.take));
  show();
  return { go(k: number) { i = k; show(); } };
}

/* ── Toggles: switch defenses / layers on and off, then run the scenario ── */
export type Outcome = { lines: string[]; verdict: string; ok: boolean };
export function toggles(bench: HTMLElement, o: { opts: { id: string; label: string; on?: boolean }[]; run: (on: Record<string, boolean>) => Outcome; button?: string; take: string; intro?: string; side?: HTMLElement }) {
  const boxes = o.opts.map((x) => { const i = h("input", { type: "checkbox", id: x.id }) as HTMLInputElement; i.checked = !!x.on; return { x, i }; });
  const log = term(180), verdict = h("p", { style: "margin:0; font-weight:700", "aria-live": "polite" });
  const go = h("button.btn.primary", { type: "button" }, o.button ?? "Run it");
  async function run(animate = true) {
    const on = Object.fromEntries(boxes.map(({ x, i }) => [x.id, i.checked]));
    const r = o.run(on);
    log.textContent = ""; verdict.textContent = "";
    for (const l of r.lines) { log.textContent += l + "\n"; if (animate) await wait(160); }
    verdict.textContent = r.verdict; verdict.className = r.ok ? "ai-ok" : "ai-bad";
    if (animate) sfx(r.ok ? "hit" : "miss", 0.2);
  }
  go.addEventListener("click", () => run());
  boxes.forEach(({ i }) => i.addEventListener("change", () => run(false)));
  bench.append(h("div.bench-grid", {},
    h("div.ai-col", {}, o.intro ? h("p.dim", { style: "margin:0" }, o.intro) : null,
      h("div.ai-checks", {}, ...boxes.map(({ x, i }) => h("label", { for: x.id }, i, x.label))), go, verdict, o.side ?? null),
    log), takeaway(o.take));
  run(false);
}

/* ── Picker: one scenario at a time, choose an answer, see why ── */
export type Pick = { q: string; ctx?: string; options: { t: string; ok: boolean; why: string }[] };
export function picker(bench: HTMLElement, o: { items: Pick[]; take: string }) {
  let k = 0, score = 0, answered = 0;
  const card = h("div.ai-card");
  const sc = h("span.chip", {}, "");
  function draw() {
    const it = o.items[k];
    const out = h("p", { style: "margin:0", "aria-live": "polite" });
    const opts = it.options.map((op) => {
      const b = h("button.btn", { type: "button" }, op.t) as HTMLButtonElement;
      b.addEventListener("click", () => {
        if (b.dataset.done) return;
        opts.forEach((x) => { x.disabled = true; x.dataset.done = "1"; });
        answered++; if (op.ok) score++;
        const right = it.options.find((x) => x.ok)!;
        out.innerHTML = "";
        out.append(h("b", { class: op.ok ? "ai-ok" : "ai-bad" }, op.ok ? "Yes. " : "Not quite. "), op.ok ? op.why : `${op.why} Better: ${right.t}. ${right.why}`);
        sfx(op.ok ? "hit" : "miss", 0.2); sc.textContent = `${score} / ${answered} right`;
        if (k < o.items.length - 1) card.append(nextBtn);
      });
      return b;
    });
    const nextBtn = h("button.btn.primary", { type: "button" }, "Next scenario →");
    nextBtn.addEventListener("click", () => { k++; draw(); });
    card.innerHTML = "";
    card.append(h("span.eyebrow", {}, `Scenario ${k + 1} of ${o.items.length}`), h("h3", {}, it.q), it.ctx ? h("p.dim", { style: "margin:0" }, it.ctx) : "", h("div.ai-opts", {}, ...opts), out);
  }
  sc.textContent = `0 / 0 right`;
  bench.append(card, h("div.row", { style: "margin-top:10px" }, sc), takeaway(o.take));
  draw();
}

/* ── Sliders: inputs in, live stats and bars out ── */
export type Input = { id: string; label: string; min: number; max: number; step: number; value: number; fmt: (v: number) => string };
export function sliders(bench: HTMLElement, o: { inputs: Input[]; stats: [string, string][]; bars?: { label: string; colour: string }[]; compute: (v: Record<string, number>) => { stats: string[]; bars?: number[]; barLabels?: string[]; max?: number; say?: string }; take: string; extra?: HTMLElement; note?: string }) {
  const ins = o.inputs.map((x) => {
    const r = h("input", { type: "range", id: x.id, min: x.min, max: x.max, step: x.step, value: x.value }) as HTMLInputElement;
    const out = h("output", {});
    return { x, r, out, el: h("label.field", { for: x.id }, h("span", {}, `${x.label}: `, out), r) };
  });
  const st = o.stats.map(([k, c]) => stat(k, c));
  const br = o.bars ? bars(o.bars) : null;
  const text = say();
  function upd() {
    const v = Object.fromEntries(ins.map(({ x, r, out }) => { out.textContent = x.fmt(+r.value); return [x.id, +r.value]; }));
    const res = o.compute(v);
    res.stats.forEach((s, k) => (st[k].v.textContent = s));
    if (br && res.bars) br.set(res.bars, res.barLabels ?? res.bars.map((b) => fmt(b)), res.max);
    text.textContent = res.say ?? "";
  }
  ins.forEach(({ r }) => r.addEventListener("input", upd));
  bench.append(h("div.bench-grid", {},
    h("div.ai-col", {}, ...ins.map((i) => i.el), o.extra ?? null),
    h("div.ai-col", {}, h("div.stats", {}, ...st.map((s) => s.el)), br ? br.el : null, text)),
    o.note ? note(o.note) : "", takeaway(o.take));
  upd();
  return { update: upd };
}

/** Weighted random pick with a temperature, used by the next-word and sampling labs. */
export function sample(probs: number[], temp: number, rnd: () => number) {
  if (temp <= 0.01) return probs.indexOf(Math.max(...probs));
  const w = probs.map((p) => Math.pow(p, 1 / temp)), s = w.reduce((a, b) => a + b, 0);
  let r = rnd() * s;
  for (let i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) return i; }
  return w.length - 1;
}
/** Re-weighted probabilities at a temperature (what the sampler actually uses). */
export const reweight = (probs: number[], temp: number) => {
  if (temp <= 0.01) { const m = Math.max(...probs); return probs.map((p) => (p === m ? 1 : 0)); }
  const w = probs.map((p) => Math.pow(p, 1 / temp)), s = w.reduce((a, b) => a + b, 0);
  return w.map((x) => x / s);
};

/** Hero card: a big claim from the hook, a line under it, and optional live content. */
export function heroCard(big: string, small: string, ...kids: (HTMLElement | null)[]) {
  return h("div.ai-hero", {}, h("span.eyebrow", {}, "From the hook"), h("div.big", {}, big), h("p.dim", { style: "margin:0" }, small), ...kids);
}
/** Small seeded random generator (same run for every visitor). */
export const rng = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
