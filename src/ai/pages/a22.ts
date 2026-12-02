import { aiPage } from "../kit/page";
import { h, sfx, heroCard, seg, stat, takeaway, say, note, bars, fmt, money } from "../kit/widgets";

/** A22 · Cutting AI cost and latency: prompt caching, answer caches, semantic caches, routing, batching. */
export default function () {
  const hero = heroCard("≈ $1,200", "for one ten-minute sale at example prices: 400,000 questions × 2,000 input tokens and 200 output tokens. And there are sales every week.",
    h("div.stats", {}, h("div.stat", {}, h("span.v", {}, "800 M"), h("span.k", {}, "input tokens")), h("div.stat", {}, h("span.v", {}, "80 M"), h("span.k", {}, "output tokens"))),
    h("p.note", { style: "margin:0" }, "Example prices: $1 per million input tokens, $5 per million output. Not any provider's real prices."));

  aiPage({
    id: "a22",
    title: ["How to cut an AI bill by ", h("em", {}, "ninety percent")],
    lede: "Same fans, same answers, a fraction of the bill. Switch on each saving and rerun the sale-day bill, see why one timestamp at the top of a prompt breaks caching, and set a semantic cache that can't tell Saturday from Sunday.",
    hero,
    labs: [
      { id: "bill", title: "Rerun the sale-day bill", scene: "s11", colour: "good", lede: "One saving at a time. Each one has a way to go wrong, so check the quality line too.", mount: billLab },
      { id: "prefix", title: "Order the prompt for the cache", scene: "s07", colour: "cache", lede: "Prompt caching reuses a shared opening. It only works if the opening is byte-for-byte the same every time.", mount: prefixLab },
      { id: "semantic", title: "How similar is \"the same question\"?", scene: "s09", colour: "bad", lede: "A semantic cache serves a stored answer when a new question is close enough. Set the threshold.", mount: semLab },
    ],
    quiz: {
      lede: "Asked how to reduce the cost of an LLM feature? Five questions on the strong answer.",
      items: [
        { q: "What comes first?", options: ["Switch to the cheapest model", "Measure cost per request from token usage", "Cache everything", "Cut the prompt in half"], answer: 1, why: "You can't cut what you haven't measured." },
        { q: "What does prompt caching need?", options: ["A stable prefix: the same opening on every request", "A random seed", "Short prompts", "A new model"], answer: 0, why: "Put the system prompt, tools and policies first, and anything that changes last." },
        { q: "What should never go in the answer cache?", options: ["Door times for a show", "Live data like seat availability", "General policies", "Venue addresses"], answer: 1, why: "A cached \"tickets available\" after the show sold out is a wrong answer served fast." },
        { q: "How do you know a router isn't hurting quality?", options: ["You don't", "Validate it with evals: hard cases must still reach the big model", "Ask users", "Use only small models"], answer: 1, why: "Track quality alongside cost, so savings never cost correctness." },
        { q: "What suits a batch API (50% off, results within 24 hours)?", options: ["Live chat answers", "Offline work like end-of-day summaries", "Sale-day questions", "Nothing"], answer: 1, why: "Anything nobody is waiting for." },
      ],
    },
    closing: "Don't pay twice for the same work, and don't send a truck to deliver a letter.",
  });
}

function billLab(bench: HTMLElement) {
  const Q = 400000, IN = 2000, OUT = 200, PI = 1, PO = 5, SHARED = 1800;
  const opts: [string, string][] = [["pc", "Prompt caching on the shared 1,800-token opening (cache reads 0.1× input price)"], ["ac", "Answer cache for repeated general questions"], ["rt", "Route simple questions to a small model (example: 1/5 the price)"], ["bt", "End-of-day summaries in a batch (50% off)"]];
  const on: Record<string, boolean> = {};
  const boxes = opts.map(([k, l]) => { const i = h("input", { type: "checkbox", id: `bl-${k}` }) as HTMLInputElement; i.addEventListener("change", () => { on[k] = i.checked; upd(); sfx(i.checked ? "hit" : "pop", 0.15); }); return h("label", { for: `bl-${k}` }, i, l); });
  const hit = h("input#bl-hit", { type: "range", min: 0, max: 60, step: 5, value: 30 }) as HTMLInputElement;
  const ho = h("output", {});
  const small = h("input#bl-sm", { type: "range", min: 0, max: 90, step: 5, value: 70 }) as HTMLInputElement;
  const so = h("output", {});
  const total = stat("sale-day bill", "--good"), saved = stat("saved", "--net"), night = stat("nightly summaries", "--storage");
  const b = bars([{ label: "input", colour: "--net" }, { label: "output", colour: "--cpu" }, { label: "summaries", colour: "--storage" }]);
  const m = say();
  function upd() {
    ho.textContent = `${hit.value}%`; so.textContent = `${small.value}%`;
    const asked = Q * (on.ac ? 1 - +hit.value / 100 : 1);
    const inPer = on.pc ? (IN - SHARED) + SHARED * 0.1 : IN;
    const routeShare = on.rt ? +small.value / 100 : 0;
    const priceMult = (1 - routeShare) + routeShare * 0.2;
    const inCost = (asked * inPer * PI * priceMult) / 1e6, outCost = (asked * OUT * PO * priceMult) / 1e6;
    const sum = on.bt ? 50 : 100; // example: $100 of end-of-day summaries
    const t = inCost + outCost, base = (Q * IN * PI) / 1e6 + (Q * OUT * PO) / 1e6;
    night.v.textContent = money(sum); total.v.textContent = money(t); saved.v.textContent = `${fmt((1 - t / base) * 100)}%`;
    b.set([inCost, outCost, sum], [money(inCost), money(outCost), money(sum)], (Q * IN * PI) / 1e6);
    const risks = [];
    if (on.ac) risks.push("never cache live facts like seats");
    if (on.rt) risks.push("hard refund cases must still reach the big model (check with evals)");
    if (on.pc) risks.push("keep timestamps out of the opening, or every request misses");
    m.textContent = risks.length ? "Watch: " + risks.join("; ") + "." : "No savings on: every question pays full price for every token.";
  }
  hit.addEventListener("input", upd); small.addEventListener("input", upd);
  bench.append(h("div.bench-grid", {},
    h("div.ai-col", {}, h("div.ai-checks", {}, ...boxes), h("label.field", { for: "bl-hit" }, h("span", {}, "Answer-cache hit rate: ", ho), hit), h("label.field", { for: "bl-sm" }, h("span", {}, "Share routed to the small model: ", so), small)),
    h("div.ai-col", {}, h("div.stats", {}, total.el, saved.el, night.el), b.el, m)),
    note("Example arithmetic. $1 / $5 per million tokens and $100 of nightly summaries are made up. Cache reads at 0.1× input and batch at 50% off are the published discounts the video cites (Anthropic prompt caching; OpenAI Batch API). Cache writes and first requests are ignored."),
    takeaway("Cache the shared opening, cache repeat answers, route by difficulty, batch what can wait. Then check quality."));
  upd();
}

function prefixLab(bench: HTMLElement) {
  let mode: "bad" | "good" = "bad";
  const blocks = h("div.ai-col");
  const res = h("pre.term.ai-term", { style: "min-height:110px" });
  const P = { ts: "Current time: 19:02:17 ← changes every request", sys: "System prompt (role, rules)", tools: "Tool list", pol: "Policies", hist: "This fan's chat", q: "This fan's question" };
  function upd() {
    const order = mode === "bad" ? [P.ts, P.sys, P.tools, P.pol, P.hist, P.q] : [P.sys, P.tools, P.pol, P.ts, P.hist, P.q];
    blocks.innerHTML = "";
    order.forEach((t, i) => { const stable = t === P.sys || t === P.tools || t === P.pol; const cached = mode === "good" && i < 3; blocks.append(h("div.node", { style: `justify-content:flex-start; border-color:var(${cached ? "--good" : stable ? "--line" : "--storage"})` }, `${i + 1}. ${t}${cached ? "  ✓ cached" : ""}`)); });
    res.textContent = mode === "bad" ? "request 1: prefix stored\nrequest 2: first line differs → cache miss\nrequest 3: cache miss\n…\nhit rate: 0%  (every token at full price)" : "request 1: prefix stored\nrequest 2: same opening → cache hit\nrequest 3: cache hit\n…\nhit rate: high  (1,800 tokens at 0.1×)";
  }
  bench.append(h("div.row", {}, seg("Prompt order", [["Timestamp first", "bad"], ["Stable parts first", "good"]], mode, (v) => { mode = v as typeof mode; upd(); sfx(v === "good" ? "hit" : "miss", 0.15); })),
    h("div.bench-grid", { style: "margin-top:12px" }, blocks, res),
    note("Caches match from the start of the prompt, so one changing line at the top breaks it for everything after. Default cache life is a few minutes (Anthropic docs)."),
    takeaway("Stable parts first, changing parts last."));
  upd();
}

function semLab(bench: HTMLElement) {
  const pairs: [string, string, number, boolean][] = [
    ["When do doors open Saturday?", "What time can we get in on Saturday?", 0.94, true],
    ["When do doors open Saturday?", "Saturday doors time?", 0.97, true],
    ["When do doors open Saturday?", "When do doors open Sunday?", 0.95, false],
    ["Can I bring a bag?", "Are bags allowed?", 0.92, true],
    ["Can I get a refund?", "Can I get a refund for a moved show?", 0.88, false],
    ["Where's the box office?", "Is there parking?", 0.41, false],
  ];
  const r = h("input#sm-t", { type: "range", min: 0.8, max: 0.99, step: 0.01, value: 0.9 }) as HTMLInputElement;
  const ro = h("output", {});
  const tbl = h("table.dtable", {});
  const hits = stat("cache hits", "--good"), wrong = stat("wrong answers served", "--bad");
  function upd() {
    const T = +r.value; ro.textContent = T.toFixed(2);
    let hh = 0, ww = 0;
    tbl.innerHTML = ""; tbl.append(h("tr", {}, h("th", {}, "Stored question"), h("th", {}, "New question"), h("th", {}, "Similarity"), h("th", {}, "Result")));
    pairs.forEach(([a, b, s, same]) => {
      const hit = s >= T; if (hit) hh++; if (hit && !same) ww++;
      tbl.append(h("tr", {}, h("td", {}, a), h("td", {}, b), h("td", {}, s.toFixed(2)), h("td", { class: hit ? (same ? "ai-ok" : "ai-bad") : "" }, hit ? (same ? "hit ✓" : "hit ✗ wrong answer") : "miss → model")));
    });
    hits.v.textContent = String(hh); wrong.v.textContent = String(ww);
  }
  r.addEventListener("input", upd);
  bench.append(h("label.field", { for: "sm-t" }, h("span", {}, "Threshold: ", ro), r), h("div", { style: "overflow-x:auto; margin-top:10px" }, tbl), h("div.stats", { style: "margin-top:10px" }, hits.el, wrong.el),
    note("Example similarity scores. Saturday and Sunday sit very close in meaning: a threshold strict enough to block Sunday also loses most real repeats. Key the cache on the show date as well."),
    takeaway("Semantic caching only with a strict threshold, and never across details like dates."));
  upd();
}
