import { aiPage } from "../kit/page";
import { h, sfx, heroCard, seg, stat, takeaway, say, fmt, note, money, sliders, wait, rng } from "../kit/widgets";
import { chartBox, makeChart } from "../../kit/chart";
import { reducedMotion } from "../../kit/ui";

/** A04 · Calling a model from code: streaming, two clocks, the bill, rate limits and backoff. */
const ANSWER = "Yes. Small bags up to the size on your ticket page are allowed. Bag checks are at every gate, so arrive a little early on sale-day shows.".split(" ");

export default function () {
  const a = h("p", { style: "margin:0; min-height:4.5em" }), b = h("p", { style: "margin:0; min-height:4.5em" });
  const ta = stat("streaming: first word", "--good"), tb = stat("waiting: first word", "--bad");
  const go = h("button.btn.primary", { type: "button" }, "Send the same question twice");
  let busy = false;
  go.addEventListener("click", async () => {
    if (busy) return; busy = true; a.textContent = ""; b.textContent = "…"; ta.v.textContent = "–"; tb.v.textContent = "–";
    const scale = reducedMotion() ? 0 : 100; // 1 s of example time = 100 ms here
    const t0 = performance.now();
    await wait(0.5 * scale); ta.v.textContent = "0.5 s";
    for (const w of ANSWER) { a.textContent += w + " "; await wait((9.5 / ANSWER.length) * scale); }
    b.textContent = ANSWER.join(" "); tb.v.textContent = "10 s"; sfx("pop", 0.2); busy = false; void t0;
  });
  const hero = heroCard("10 s → feels instant", "The model writes one token at a time. Showing each one the moment it exists is what makes a ten-second answer feel fast.",
    go, h("div.ai-grid2", {}, h("div.ai-card", {}, h("span.eyebrow", {}, "Streaming"), a), h("div.ai-card", {}, h("span.eyebrow", {}, "Wait for the whole answer"), b)),
    h("div.stats", {}, ta.el, tb.el), h("p.note", { style: "margin:0" }, "Example timings (0.5 s and 10 s), replayed ten times faster."));

  aiPage({
    id: "a04",
    title: ["Why AI types its answer ", h("em", {}, "one word at a time")],
    lede: "TixRush rents its model from a provider over the internet. On sale day, two million fans arrive in ten minutes. Watch the two clocks, run the bill, and see what retrying does to a rate limit.",
    hero,
    labs: [
      { id: "clocks", title: "Two clocks", scene: "s08", colour: "net", lede: "Time to first token decides whether it feels fast. Total time depends on how long the answer is. Move the sliders.", mount: clocksLab },
      { id: "bill", title: "What one question costs", scene: "s09", colour: "storage", lede: "Every call reports input and output tokens. Multiply by the price, then by every question on sale day.", mount: billLab },
      { id: "retry", title: "429: slow down", scene: "s10", colour: "bad", lede: "Three hundred servers hit the provider's limit at once. Retry straight away, back off, or back off with jitter.", mount: retryLab },
    ],
    quiz: {
      lede: "How does your service call a model? Five questions on the strong answer.",
      items: [
        { q: "Which number decides whether an answer feels fast?", options: ["Total time", "Time to first token", "Number of output tokens", "Price per token"], answer: 1, why: "Track time to first token and total latency separately. Streaming makes the first one small." },
        { q: "The provider replies 429 Too Many Requests. What should your server do?", options: ["Retry immediately, in a loop", "Retry with exponential backoff and jitter, and give up after a few tries", "Switch off the helper", "Send the request twice"], answer: 1, why: "Immediate retries turn a small overload into a stampede: the retry storm from season one." },
        { q: "What should every model call have?", options: ["A timeout and a maximum output length", "A high temperature", "No limits, to be safe", "A second identical request"], answer: 0, why: "A call with no timeout can hang for a minute, holding a server's attention the whole time." },
        { q: "Where do you get the cost of one question?", options: ["Guess from the price page", "The usage numbers every call returns: input and output tokens × their prices", "The model's own estimate", "The number of words on screen"], answer: 1, why: "Log usage on every call, so you can see cost per question climbing as traffic grows." },
        { q: "The provider has a bad day. What keeps the helper working?", options: ["Nothing can", "A fallback: a second provider or model, and a graceful 'busy' message", "Retrying forever", "A longer prompt"], answer: 1, why: "Your app depends on a company you don't control. Design for its outages and limits." },
      ],
    },
    closing: "A model call is a slow, metered, rate-limited network call, so design for it like one.",
  });
}

function clocksLab(bench: HTMLElement) {
  let stream = true;
  const pick = seg("Delivery", [["Streaming", true], ["Wait for all of it", false]], stream, (v) => { stream = v; s.update(); });
  const s = sliders(bench, {
    inputs: [
      { id: "c-tt", label: "Time to first token", min: 0.2, max: 3, step: 0.1, value: 0.5, fmt: (v) => `${v.toFixed(1)} s` },
      { id: "c-n", label: "Answer length", min: 20, max: 800, step: 10, value: 220, fmt: (v) => `${fmt(v)} tokens` },
      { id: "c-r", label: "Generation speed", min: 10, max: 120, step: 5, value: 40, fmt: (v) => `${v} tokens/s` },
    ],
    stats: [["Leo sees the first word after", "--good"], ["last word arrives after", "--net"]],
    bars: [{ label: "blank screen", colour: "--bad" }, { label: "words appearing", colour: "--good" }],
    compute: (v) => {
      const total = v["c-tt"] + v["c-n"] / v["c-r"];
      const first = stream ? v["c-tt"] : total;
      return { stats: [`${first.toFixed(1)} s`, `${total.toFixed(1)} s`], bars: [first, total - first], barLabels: [`${first.toFixed(1)} s`, `${(total - first).toFixed(1)} s`], max: Math.max(total, 1),
        say: stream ? "Streaming: the wait Leo feels is only the time to first token." : "Without streaming, Leo stares at a blank screen for the whole answer." };
    },
    extra: pick,
    note: "Illustrative speeds. Long answers take time either way, because the model writes one token after another; streaming changes what the wait feels like.",
    take: "Stream every user-facing answer, and watch both clocks.",
  });
}

function billLab(bench: HTMLElement) {
  sliders(bench, {
    inputs: [
      { id: "b-in", label: "Input tokens per question", min: 200, max: 8000, step: 100, value: 1800, fmt: (v) => fmt(v) },
      { id: "b-out", label: "Output tokens per question", min: 20, max: 1000, step: 10, value: 220, fmt: (v) => fmt(v) },
      { id: "b-pi", label: "Input price, $ per million tokens", min: 0.1, max: 15, step: 0.1, value: 1, fmt: (v) => `$${v.toFixed(1)}` },
      { id: "b-po", label: "Output price, $ per million tokens", min: 0.5, max: 75, step: 0.5, value: 5, fmt: (v) => `$${v.toFixed(1)}` },
      { id: "b-q", label: "Questions in the sale", min: 10000, max: 2000000, step: 10000, value: 400000, fmt: (v) => fmt(v) },
    ],
    stats: [["one question", "--storage"], ["the whole sale", "--bad"]],
    bars: [{ label: "input share", colour: "--net" }, { label: "output share", colour: "--cpu" }],
    compute: (v) => {
      const ci = (v["b-in"] * v["b-pi"]) / 1e6, co = (v["b-out"] * v["b-po"]) / 1e6, one = ci + co;
      return { stats: [money(one), money(one * v["b-q"])], bars: [ci, co], barLabels: [money(ci), money(co)], max: one,
        say: ci > co ? "Most of the bill is input: the system prompt, history and documents resent on every call." : "Long answers make output the bigger share. Cap the output length." };
    },
    note: "Example prices, not any provider's real ones. Prices are per token, counted separately for input and output; check the provider's pricing page.",
    take: "Usually a fraction of a cent a question, until you multiply by every question.",
  });
}

async function retryLab(bench: HTMLElement) {
  type M = "now" | "back" | "jit";
  let mode: M = "now";
  const box = chartBox("Requests sent to the provider each second", 230);
  const done = stat("requests answered", "--good"), peak = stat("rejected calls (wasted load)", "--bad");
  const text = say();
  const LIMIT = 100, N = 300, T = 30, NEW = 95, NEW_FOR = 15, TOTAL = N + NEW * NEW_FOR;
  function sim(m: M) {
    const r = rng(42);
    const sends = new Array(T).fill(0);
    let pending = Array.from({ length: N }, () => ({ at: 0, tries: 0 }));
    let ok = 0;
    for (let t = 0; t < T; t++) {
      if (t > 0 && t <= NEW_FOR) for (let k = 0; k < NEW; k++) pending.push({ at: t, tries: 0 });
      const now = pending.filter((p) => p.at === t).sort(() => r() - 0.5); pending = pending.filter((p) => p.at !== t);
      sends[t] = now.length;
      now.forEach((p, i) => {
        if (i < LIMIT) { ok++; return; }
        p.tries++;
        if (p.tries > 5) return; // give up
        const base = m === "now" ? 1 : Math.pow(2, p.tries - 1); // 1, 2, 4, 8 s
        const d = m === "jit" ? Math.max(1, Math.round(r() * base * 2)) : base;
        p.at = t + d; pending.push(p);
      });
    }
    return { sends, ok };
  }
  const labels = Array.from({ length: T }, (_, i) => `${i}s`);
  const ch = await makeChart(box, "bar", labels, [{ label: "requests sent", data: sim("now").sends, colour: "--net" }, { label: "provider limit", data: labels.map(() => LIMIT), colour: "--bad", type: "line", dash: true }]);
  function upd() {
    const s = sim(mode); ch.set(0, s.sends); ch.update();
    done.v.textContent = `${fmt((s.ok / TOTAL) * 100)}%`; peak.v.textContent = fmt(s.sends.reduce((a, b) => a + b, 0) - s.ok);
    text.textContent = mode === "now" ? "Everyone retries at the same moment, every second. The rejected crowd keeps hitting the wall together, the load stays far above the limit, and some give up." : mode === "back" ? "Waiting 1, 2, 4 seconds helps, but servers that failed together still retry together, in waves." : "Random jitter spreads the retries out: far fewer wasted calls, and nearly everyone gets an answer.";
  }
  bench.append(h("div.row", {}, seg("Retry strategy", [["Retry immediately", "now"], ["Backoff 1, 2, 4 s", "back"], ["Backoff + jitter", "jit"]], mode, (v) => { mode = v as M; upd(); sfx("pop", 0.15); })),
    box, h("div.stats", {}, done.el, peak.el), text,
    note("Simulation: a burst of 300 requests, then 95 new ones every second for 15 seconds. The provider accepts 100 a second (example). A request gives up after five retries."),
    takeaway("Retry rate limits with exponential backoff and jitter, and give up after a few tries."));
  upd();
}
