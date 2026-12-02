import { aiPage } from "../kit/page";
import { h, sfx, heroCard, seg, stat, takeaway, say, fmt, note, sliders, rng, wait } from "../kit/widgets";

/** A09 · Vector search: brute force vs approximate, graph search and recall, filters. */
export default function () {
  const hero = heroCard("A billion points", "Comparing a question with every one of them takes far too long. Approximate search looks only where the answer probably is, and checks a tiny fraction.",
    h("div.stats", {}, h("div.stat", {}, h("span.v", { style: "color:var(--good)" }, "9 / 10"), h("span.k", {}, "recall: true top 10 found (example)")), h("div.stat", {}, h("span.v", { style: "color:var(--ram)" }, "≈ 0.01%"), h("span.k", {}, "of points checked (example)"))));

  aiPage({
    id: "a09",
    title: ["Finding the ", h("em", {}, "closest point"), " among a billion"],
    lede: "TixRush has millions of support conversations, each an embedding. Find the closest ones to a new question, fast. Count the work, hop through a graph, and watch a filter shrink ten results to two.",
    hero,
    labs: [
      { id: "brute", title: "Compare with everything?", scene: "s03", colour: "storage", lede: "Exact search checks every vector. Grow the collection and see what that costs, next to an approximate index.", mount: bruteLab },
      { id: "graph", title: "Hop through a graph of shortcuts", scene: "s08", colour: "cache", lede: "Every point links to a few neighbors. Start somewhere, keep hopping closer, and measure recall against the true top ten.", mount: graphLab },
      { id: "filter", title: "Filter after, or filter during?", scene: "s12", colour: "bad", lede: "Find the closest conversations, but only from one small venue. Where you apply the filter decides how many results survive.", mount: filterLab },
    ],
    quiz: {
      lede: "Asked how to search billions of embeddings? Five questions on the strong answer.",
      items: [
        { q: "How does exact search scale?", options: ["Constant time", "Linearly with the number of vectors", "Logarithmically", "It doesn't need to scale"], answer: 1, why: "Every query compares against every vector, so twice the data is twice the work." },
        { q: "What does HNSW trade for speed?", options: ["Nothing", "A little recall, and a lot of memory", "Accuracy of embeddings", "Disk space only"], answer: 1, why: "Graphs give high recall and low latency at a memory cost." },
        { q: "What does recall of 9 out of 10 mean?", options: ["9 seconds per search", "The fast search returned 9 of the true top 10", "90% of users were happy", "9 servers answered"], answer: 1, why: "Tune for recall against latency, measured on real queries." },
        { q: "Where should a metadata filter (one venue) go?", options: ["After the search", "Inside the search", "In the prompt", "Nowhere"], answer: 1, why: "Filter after searching and you can end up with two results instead of ten." },
        { q: "What should a small team start with?", options: ["A dedicated vector database cluster", "A vector extension in the existing database, like pgvector", "Brute force on a laptop", "Keyword search only"], answer: 1, why: "Unless scale requires a dedicated store." },
      ],
    },
    closing: "Vector search trades a little accuracy for a lot of speed, by only looking where the answer probably is.",
  });
}

function bruteLab(bench: HTMLElement) {
  sliders(bench, {
    inputs: [
      { id: "v-n", label: "Vectors in the collection (10ⁿ)", min: 3, max: 9, step: 0.5, value: 6, fmt: (v) => fmt(Math.pow(10, v)) },
      { id: "v-d", label: "Dimensions per vector", min: 128, max: 3072, step: 128, value: 1536, fmt: (v) => fmt(v) },
    ],
    stats: [["exact search, one query", "--bad"], ["approximate, one query", "--good"]],
    bars: [{ label: "points compared, exact", colour: "--bad" }, { label: "points compared, approximate", colour: "--good" }],
    compute: (v) => {
      const N = Math.pow(10, v["v-n"]), D = v["v-d"];
      const rate = 1e10; // multiply-adds per second on one core-ish machine (illustrative)
      const exact = (N * D) / rate, approxPts = Math.max(1000, N * 0.0001), approx = (approxPts * D) / rate + 0.001;
      const f = (s: number) => (s < 1 ? `${fmt(s * 1000, s < 0.01 ? 1 : 0)} ms` : s < 120 ? `${fmt(s, 1)} s` : `${fmt(s / 60)} min`);
      return { stats: [f(exact), f(approx)], bars: [N, approxPts], barLabels: [fmt(N), fmt(approxPts)], say: `Exact search compares the question with all ${fmt(N)} vectors; the index checks about ${fmt(approxPts)}.` };
    },
    note: "Illustrative: 10 billion multiply-adds a second, and an index that checks about 0.01% of points (at least a thousand). Real numbers depend on hardware and index settings.",
    take: "Exact search grows with the data. Approximate search barely does.",
  });
}

type Pt = { x: number; y: number };
function graphLab(bench: HTMLElement) {
  const R = rng(9), N = 140;
  const pts: Pt[] = Array.from({ length: N }, () => ({ x: R(), y: R() }));
  let M = 4, ef = 16;
  const q: Pt = { x: 0.78, y: 0.3 };
  const d = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
  let links: number[][] = [];
  const build = () => { links = pts.map((p, i) => pts.map((o, j) => [j, d(p, o)] as [number, number]).filter(([j]) => j !== i).sort((a, b) => a[1] - b[1]).slice(0, M).map(([j]) => j)); links.forEach((ls, i) => ls.forEach((j) => { if (!links[j].includes(i)) links[j].push(i); })); };
  const truth = () => pts.map((p, i) => [i, d(p, q)] as [number, number]).sort((a, b) => a[1] - b[1]).slice(0, 10).map(([i]) => i);
  function search() {
    // Greedy beam search (one layer of HNSW) from a fixed entry point: W holds the best `ef` so far.
    const dq = (i: number) => d(pts[i], q);
    const start = 0, seen = new Set([start]);
    const C = [start]; let W = [start]; const path = [start];
    while (C.length) {
      C.sort((a, b) => dq(a) - dq(b));
      const c = C.shift()!;
      if (W.length >= ef && dq(c) > dq(W[W.length - 1])) break;
      if (c !== start) path.push(c);
      for (const n of links[c]) if (!seen.has(n)) {
        seen.add(n);
        if (W.length < ef || dq(n) < dq(W[W.length - 1])) { C.push(n); W.push(n); W.sort((a, b) => dq(a) - dq(b)); if (W.length > ef) W.pop(); }
      }
    }
    return { found: W.slice(0, 10), checked: seen.size, path };
  }
  const svgBox = h("div", { style: "max-width:460px" });
  const sR = stat("recall (true top 10 found)", "--good"), sC = stat("points checked", "--ram");
  const m = say();
  async function draw(animate: boolean) {
    build();
    const r = search(), t = new Set(truth()), hit = r.found.filter((i) => t.has(i)).length;
    const S = 300, X = (p: Pt) => 10 + p.x * (S - 20), Y = (p: Pt) => 10 + p.y * (S - 20);
    let lines = "";
    links.forEach((ls, i) => ls.forEach((j) => { if (j > i) lines += `<line x1="${X(pts[i])}" y1="${Y(pts[i])}" x2="${X(pts[j])}" y2="${Y(pts[j])}" stroke="var(--line)" stroke-width=".6"/>`; }));
    const dots = pts.map((p, i) => `<circle cx="${X(p)}" cy="${Y(p)}" r="${t.has(i) ? 3.6 : 2.4}" fill="${r.found.includes(i) && t.has(i) ? "var(--good)" : t.has(i) ? "var(--bad)" : "var(--faint)"}"/>`).join("");
    const base = `<svg viewBox="0 0 ${S} ${S}" class="fill" role="img" aria-label="Graph search: ${hit} of 10 true neighbors found">${lines}${dots}<circle cx="${X(q)}" cy="${Y(q)}" r="6" fill="var(--net)"/>`;
    const steps = r.path;
    if (animate) for (let k = 1; k <= steps.length; k++) {
      const pl = steps.slice(0, k).map((i) => `${X(pts[i])},${Y(pts[i])}`).join(" ");
      svgBox.innerHTML = `${base}<polyline points="${pl}" fill="none" stroke="var(--cache)" stroke-width="2"/></svg>`; await wait(140);
    }
    const pl = steps.map((i) => `${X(pts[i])},${Y(pts[i])}`).join(" ");
    svgBox.innerHTML = `${base}<polyline points="${pl}" fill="none" stroke="var(--cache)" stroke-width="2"/></svg>`;
    sR.v.textContent = `${hit} / 10`; sC.v.textContent = `${r.checked} of ${N}`;
    m.textContent = hit === 10 ? "Every true neighbor found, checking only part of the collection." : `Missed ${10 - hit} of the true top ten (red). Keep more candidates, or add links, to raise recall.`;
    if (animate) sfx(hit >= 9 ? "hit" : "miss", 0.15);
  }
  const mSeg = seg("Links per point", [["2", 2], ["4", 4], ["8", 8]], M, (v) => { M = v; draw(true); });
  const eSeg = seg("Candidates kept", [["10", 10], ["16", 16], ["40", 40]], ef, (v) => { ef = v; draw(true); });
  bench.append(h("div.bench-grid", {}, svgBox, h("div.ai-col", {},
    h("span.eyebrow", {}, "Links per point"), mSeg, h("span.eyebrow", {}, "Candidates kept while searching"), eSeg, h("div.stats", {}, sR.el, sC.el), m,
    note("Blue: the question. Green: true neighbors found. Red: true neighbors missed. Purple: the hops. One-layer graph; HNSW adds faster top layers."))),
    takeaway("More links and more candidates raise recall, and cost memory and time. That's the dial you tune."));
  draw(false);
}

function filterLab(bench: HTMLElement) {
  let mode: "after" | "during" = "after";
  const tbl = h("div.ai-chips");
  const s = stat("results returned (wanted 10)", "--good");
  const m = say();
  // Example: the 10 nearest overall; only 2 are from the small venue. 1 in 50 of all points is from that venue.
  const near = ["Arena", "Small Hall", "Arena", "Stadium", "Arena", "Stadium", "Small Hall", "Arena", "Arena", "Stadium"];
  function upd() {
    tbl.innerHTML = "";
    if (mode === "after") {
      near.forEach((v) => tbl.append(h(`span${v === "Small Hall" ? "" : ".off"}`, { style: `--c: var(${v === "Small Hall" ? "--good" : "--faint"})` }, v)));
      s.v.textContent = "2"; s.v.style.color = "var(--bad)";
      m.textContent = "Search for the 10 nearest, then throw away everything not from the Small Hall. Two survive.";
    } else {
      Array.from({ length: 10 }, () => "Small Hall").forEach((v) => tbl.append(h("span", { style: "--c: var(--good)" }, v)));
      s.v.textContent = "10"; s.v.style.color = "var(--good)";
      m.textContent = "The index only follows points that pass the filter, so it keeps going until it has ten.";
    }
  }
  bench.append(h("div.row", {}, seg("Filter", [["After the search", "after"], ["Inside the search", "during"]], mode, (v) => { mode = v as typeof mode; upd(); sfx("pop", 0.15); })),
    h("div.bench-grid", { style: "margin-top:12px" }, h("div.ai-col", {}, h("span.eyebrow", {}, "Nearest conversations, by venue"), tbl), h("div.ai-col", {}, s.el, m)),
    note("Example: the question asks only about the Small Hall, a venue with few conversations."),
    takeaway("Push metadata filters into the search, not after it."));
  upd();
}
