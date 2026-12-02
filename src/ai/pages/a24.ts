import { aiPage } from "../kit/page";
import { h, heroCard, sliders, toggles, picker, fmt } from "../kit/widgets";

/** A24 · Finale: Ask TixRush for two million fans, designed from a blank page. */
export default function () {
  const hero = heroCard("≈ 700 a second", "Two million fans in ten minutes; one in five asks something. That's 400,000 questions, about 667 every second at the peak.",
    h("div.stats", {},
      h("div.stat", {}, h("span.v", { style: "color:var(--good)" }, "< 1 s"), h("span.k", {}, "time to first token (target)")),
      h("div.stat", {}, h("span.v", { style: "color:var(--good)" }, "≥ 99%"), h("span.k", {}, "on policy evals (target)")),
      h("div.stat", {}, h("span.v", { style: "color:var(--good)" }, "< 0.5¢"), h("span.k", {}, "per question (target)"))));

  aiPage({
    id: "a24",
    title: ["Ask TixRush: AI help for ", h("em", {}, "two million fans")],
    lede: "The whole series as one interview answer. Do the estimates, add each box from the five acts and watch the risks fall away, then answer the interviewer's favorite question: what breaks first?",
    hero,
    labs: [
      { id: "estimate", title: "Estimates first", scene: "s03", colour: "net", lede: "Requirements, then numbers. No single server, and no single provider account, handles this without planning.", mount: estLab },
      { id: "design", title: "Build it box by box", scene: "s04", colour: "good", lede: "Each act added a box. Switch them on and run sale day.", mount: designLab },
      { id: "breaks", title: "What breaks first?", scene: "s12", colour: "bad", lede: "Then what breaks next. Answer like you would in the interview.", mount: breaksLab },
    ],
    quiz: {
      lede: "Design an AI assistant for a ticketing site at flash-sale scale. Five questions on the shape of a strong answer.",
      items: [
        { q: "Where do you start?", options: ["Pick a model", "Requirements and estimates", "Draw the database", "Write the prompt"], answer: 1, why: "≈ 700 questions a second and well over a million input tokens a second shape everything else." },
        { q: "What sits in front of the model?", options: ["Nothing", "An answer cache and a model router", "A bigger model", "A second prompt"], answer: 1, why: "The cheap answers first: repeated general questions never reach a model, and most others go to a small one." },
        { q: "Where do seat availability and prices come from?", options: ["Retrieved documents", "Permission-checked tools on the live systems", "The model", "The answer cache"], answer: 1, why: "Live data never comes from documents or caches. Anything that changes money or bookings needs the fan's tap." },
        { q: "What breaks first at 700 questions a second?", options: ["The database", "The model provider's rate limits", "The CDN", "Nothing"], answer: 1, why: "Spread load across two providers, back off with jitter, keep a fallback model, and degrade gracefully." },
        { q: "What breaks next?", options: ["Stale answers: a cached \"seats available\" after the sell-out", "Fonts", "DNS", "Disk space"], answer: 0, why: "Live facts never go in the answer cache; policy answers get short expiry, cleared when the policy changes." },
      ],
    },
    closing: "The model is the easy part. Everything around it is the system.",
  });
}

function estLab(bench: HTMLElement) {
  sliders(bench, {
    inputs: [
      { id: "e-f", label: "Fans arriving", min: 100000, max: 5000000, step: 100000, value: 2000000, fmt: (v) => fmt(v) },
      { id: "e-s", label: "Share who ask something", min: 5, max: 50, step: 5, value: 20, fmt: (v) => `1 in ${fmt(100 / v, 1)}` },
      { id: "e-w", label: "Window", min: 5, max: 60, step: 5, value: 10, fmt: (v) => `${v} min` },
      { id: "e-i", label: "Input tokens per question", min: 500, max: 8000, step: 100, value: 2000, fmt: (v) => fmt(v) },
    ],
    stats: [["questions", "--net"], ["questions per second", "--storage"], ["input tokens per second", "--cpu"], ["output tokens per second", "--ram"]],
    compute: (v) => {
      const q = v["e-f"] * (v["e-s"] / 100), qps = q / (v["e-w"] * 60);
      return { stats: [fmt(q), fmt(qps), fmt(qps * v["e-i"]), fmt(qps * 200)], say: `About ${fmt(qps)} questions every second. At ${fmt(qps * v["e-i"] / 1e6, 1)} million input tokens a second, provider limits and cost decide the design.` };
    },
    note: "The video's estimate: 2,000,000 fans, 1 in 5 ask, 10 minutes → ≈ 667/s; × 2,000 input tokens ≈ 1.3 M tokens/s; × 200 output ≈ 130 k tokens/s.",
    take: "Do the arithmetic out loud. It tells the interviewer which problems you'll solve.",
  });
}

function designLab(bench: HTMLElement) {
  toggles(bench, {
    intro: "Doors open. Seven hundred questions a second.",
    opts: [
      { id: "d-front", label: "Front door: streaming, timeouts, backoff with jitter, two providers (A04)" },
      { id: "d-cheap", label: "Answer cache + router to a small model + prompt caching (A22)" },
      { id: "d-ground", label: "Hybrid retrieval, reranking, quoted citations (A07–A10)" },
      { id: "d-tools", label: "Live data through permission-checked tools; swaps wait for the fan's tap (A12–A13)" },
      { id: "d-mem", label: "Recent turns + summary, pinned booking facts, checkpoints (A02, A14)" },
      { id: "d-safe", label: "Untrusted content marked; the reader has no write tools (A18)" },
      { id: "d-know", label: "Traces on every request, evals gate every release (A19–A20)" },
    ],
    button: "Run sale day",
    run: (on) => {
      const R: [string, string, string][] = [
        ["d-front", "provider says 429 → retries spread out, second provider takes the overflow", "provider says 429 → retry storm, helper hangs"],
        ["d-cheap", "most questions answered by cache or small model; cost under target (in this estimate)", "every question to the big model: over budget, over the rate limit"],
        ["d-ground", "\"Can I get a refund?\" → quoted from the current policy", "refund question → a plausible policy TixRush never had"],
        ["d-tools", "\"Which seats are left?\" → live database; swaps confirmed by tap", "seats named from this morning's documents; a swap made without asking"],
        ["d-mem", "\"What's my seat again?\" → pinned fact", "fan's seat forgotten after a long chat"],
        ["d-safe", "partner page with a hidden instruction → nothing to misuse", "hidden instruction → free upgrade"],
        ["d-know", "a bad answer → its trace shows why; the fix gets a test", "a bad answer → nobody can tell why; the next change makes it worse"],
      ];
      const lines = R.map(([k, good, bad]) => (on[k] ? "✓ " + good : "✗ " + bad));
      const n = R.filter(([k]) => on[k]).length;
      return { ok: n === R.length, lines, verdict: n === R.length ? "Every box in the series, working together." : `${R.length - n} box${R.length - n > 1 ? "es" : ""} missing. Same model throughout.` };
    },
    take: "Every box came from one episode. Together they're the system.",
  });
}

function breaksLab(bench: HTMLElement) {
  picker(bench, {
    items: [
      { q: "Interviewer: at 700 questions a second, what breaks first?", options: [
        { t: "The model provider's rate limits", ok: true, why: "Spread load across two providers, retry with backoff and jitter, keep a small self-run model as a fallback (A04, A23), and if everything's overloaded, say \"busy\" and point to the help pages instead of hanging." },
        { t: "The answer cache runs out of memory", ok: false, why: "A cache is cheap to size. The provider's limits are the first wall." },
        { t: "The embedding model", ok: false, why: "Documents were embedded ahead of time; queries are small." }] },
      { q: "Ten minutes in, Saturday sells out. What breaks next?", options: [
        { t: "Cached answers that implied seats were available", ok: true, why: "Live facts never go in the answer cache; seat checks always go through tools." },
        { t: "The tokenizer", ok: false, why: "Nothing about the sell-out changes tokenization." }] },
      { q: "A refund policy changes on a sale day. What must happen at the same moment?", options: [
        { t: "Re-index its chunks and clear its cached answers", ok: true, why: "Otherwise retrieval or the cache serves the old rule (A21's lesson)." },
        { t: "Retrain the model", ok: false, why: "Facts live in documents, not in the model (A06)." }] },
    ],
    take: "Name what breaks first, then next, and how you'd handle each. That's the strong answer.",
  });
}
