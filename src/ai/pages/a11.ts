import { aiPage } from "../kit/page";
import { h, heroCard, fmt, sliders, picker, bars, rng } from "../kit/widgets";

/** A11 · Case study: how an AI search engine answers with sources (Perplexity). */
export default function () {
  const b = bars([{ label: "before", colour: "--bad" }, { label: "after", colour: "--good" }]);
  b.set([800, 65], ["≈ 800 ms", "≈ 65 ms"], 800);
  const hero = heroCard("800 → 65 ms", "Perplexity reports its slowest 1% of searches dropped from about 800 to about 65 milliseconds for retrieval and ranking (Sep 2026, self-reported).", b.el);

  aiPage({
    id: "a11",
    title: ["How Perplexity answers ", h("em", {}, "with sources")],
    lede: "An answer engine is RAG at the scale of the web. Fan a question out to hundreds of shards and feel the tail, cut billions of pages down in two rounds of ranking, and catch a citation that doesn't say what the answer claims.",
    hero,
    labs: [
      { id: "shards", title: "Fan out, wait for the slowest", scene: "s05", colour: "net", lede: "The index is split into shards, and every query asks all of them at once. The answer waits for the slowest one.", mount: shardLab },
      { id: "funnel", title: "Rank twice", scene: "s06", colour: "cpu", lede: "A cheap first round on everything that matches, an expensive second round on the few survivors.", mount: funnelLab },
      { id: "cite", title: "Check the citations", scene: "s09", colour: "good", lede: "Tap a number and read the source. Which claim isn't supported by the passage it cites?", mount: citeLab },
    ],
    quiz: {
      lede: "Asked to design an answer engine? Five questions on the skeleton.",
      items: [
        { q: "When is the web index built?", options: ["At query time", "Offline, separate from serving", "By the language model", "Never"], answer: 1, why: "Crawl and index offline into a sharded inverted index, plus vectors if needed." },
        { q: "Why does a fanned-out query care about tail latency?", options: ["It doesn't", "It waits for the slowest of many shards, so rare slow shards become common slow queries", "Shards are always equally fast", "Only the first shard matters"], answer: 1, why: "Track tail latency per stage, not just the average." },
        { q: "Why rank in stages?", options: ["Fashion", "An expensive ranker can't score millions of candidates in time; a cheap one narrows them first", "Stage two is cheaper", "To use more GPUs"], answer: 1, why: "Rank in stages, then merge in a broker." },
        { q: "What makes citations valuable?", options: ["They look professional", "You can verify each claim in seconds instead of trusting it", "They make answers longer", "They're required by law"], answer: 1, why: "Number the passages, and every claim carries its source." },
        { q: "What should you measure besides speed?", options: ["Nothing", "Freshness and citation accuracy", "Number of pages crawled only", "Font size"], answer: 1, why: "A fast answer from a stale page, or a citation that doesn't support the claim, is still wrong." },
      ],
    },
    closing: "An answer engine is RAG at the scale of the web: search in parallel, rank twice, and cite everything.",
  });
}

function shardLab(bench: HTMLElement) {
  const R = rng(4);
  // Each shard: usually ~20 ms, 1% of the time ~300 ms (example).
  const draws = Array.from({ length: 20000 }, () => (R() < 0.01 ? 250 + R() * 150 : 12 + R() * 16));
  let k = 0;
  const shard = () => draws[k++ % draws.length];
  sliders(bench, {
    inputs: [{ id: "sh-n", label: "Shards per query", min: 1, max: 300, step: 1, value: 100, fmt: (v) => fmt(v) }],
    stats: [["typical query (p50)", "--net"], ["slowest 1% (p99)", "--bad"]],
    bars: [{ label: "p50", colour: "--net" }, { label: "p99", colour: "--bad" }, { label: "queries hitting a slow shard", colour: "--storage" }],
    compute: (v) => {
      const n = v["sh-n"]; k = 0;
      const q = Array.from({ length: 500 }, () => { let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, shard()); return m; }).sort((a, b) => a - b);
      const p50 = q[250], p99 = q[494], slow = q.filter((x) => x > 200).length / q.length;
      return { stats: [`${fmt(p50)} ms`, `${fmt(p99)} ms`], bars: [p50, p99, slow * 400], barLabels: [`${fmt(p50)} ms`, `${fmt(p99)} ms`, `${fmt(slow * 100)}%`], max: 400,
        say: `With ${n} shards, ${fmt(slow * 100)}% of queries wait on at least one slow shard.` };
    },
    note: "Simulation with example numbers: each shard answers in about 20 ms, but 1 time in 100 takes about 300 ms.",
    take: "One slow shard in a hundred becomes most queries being slow. Tail latency per stage is what to fix.",
  });
}

function funnelLab(bench: HTMLElement) {
  sliders(bench, {
    inputs: [
      { id: "f-m", label: "Pages matching the query terms", min: 100000, max: 50000000, step: 100000, value: 5000000, fmt: (v) => fmt(v) },
      { id: "f-k", label: "Kept after the cheap first round", min: 100, max: 20000, step: 100, value: 1000, fmt: (v) => fmt(v) },
    ],
    stats: [["work, two rounds", "--good"], ["work, expensive ranker on everything", "--bad"]],
    bars: [{ label: "two rounds", colour: "--good" }, { label: "expensive on all", colour: "--bad" }],
    compute: (v) => {
      const cheap = 1, dear = 1000; // relative cost per page (example)
      const two = v["f-m"] * cheap + v["f-k"] * dear, all = v["f-m"] * dear;
      return { stats: [fmt(two / 1e6, 1) + " M units", fmt(all / 1e6) + " M units"], bars: [two, all], barLabels: [`${fmt(two / 1e6, 1)} M`, `${fmt(all / 1e6)} M`],
        say: `Two rounds do ${fmt(all / two)}× less work, as long as the first round keeps the good pages.` };
    },
    note: "Example costs: the second-stage ranker is a thousand times more expensive per page than the first. Each shard runs both rounds; a broker merges the winners.",
    take: "Rank cheaply on everything, expensively on the few. Then merge.",
  });
}

function citeLab(bench: HTMLElement) {
  const P = [
    "[1] Venue page: \"Doors open at 6 pm. The main act starts at 8:30 pm.\"",
    "[2] News, 2 days ago: \"The support act has been replaced by Neon Harbor.\"",
    "[3] Venue FAQ: \"Bags larger than A4 are not allowed.\"",
  ];
  bench.append(h("div.ai-card", {}, h("span.eyebrow", {}, "Sources (example)"), ...P.map((p) => h("span", { style: "font-size:.88rem" }, p))));
  const wrap = h("div", { style: "margin-top:12px" });
  bench.append(wrap);
  picker(wrap, {
    items: [{
      q: "Answer: \"Doors open at 6 pm [1]. The support act is now Neon Harbor [2]. Small backpacks are allowed [3].\" Which claim is unsupported?",
      options: [
        { t: "Doors at 6 pm [1]", ok: false, why: "Source 1 says exactly that." },
        { t: "Neon Harbor [2]", ok: false, why: "Source 2 says exactly that, and it's fresh." },
        { t: "Small backpacks [3]", ok: true, why: "Source 3 says bags larger than A4 aren't allowed. It doesn't say backpacks are. The number looks reassuring; the passage doesn't back it." },
      ],
    }, {
      q: "Why measure citation accuracy separately from answer quality?",
      options: [
        { t: "A fluent answer with real-looking numbers can still cite passages that don't support it", ok: true, why: "Readers trust the little numbers. Check that each one holds." },
        { t: "It isn't needed if the model is good", ok: false, why: "Any model can attach a number to a claim its source doesn't make." },
      ],
    }],
    take: "Citations let you verify instead of trust. So check that each one says what the answer claims.",
  });
}
