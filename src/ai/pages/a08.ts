import { aiPage } from "../kit/page";
import { h, sfx, heroCard, seg, stat, takeaway, say, fmt, note, toggles } from "../kit/widgets";

/** A08 · Embeddings and semantic search: a map of meaning, cosine similarity, blind spots. */

// Example 2D positions on a "map of meaning" (real embeddings have hundreds to thousands of dimensions).
type P = { t: string; x: number; y: number; doc?: boolean };
const PTS: P[] = [
  { t: "Refund policy", x: 0.92, y: 0.36, doc: true }, { t: "Canceled shows", x: 0.8, y: 0.55, doc: true }, { t: "How refunds are paid", x: 0.95, y: 0.2, doc: true },
  { t: "Cheap seats", x: -0.3, y: 0.93, doc: true }, { t: "Affordable tickets guide", x: -0.15, y: 0.98, doc: true },
  { t: "Bag policy", x: -0.9, y: 0.4, doc: true }, { t: "Bringing pets", x: -0.95, y: 0.1, doc: true }, { t: "Parking and trains", x: -0.6, y: -0.8, doc: true },
  { t: "VIP lounge", x: 0.2, y: -0.98, doc: true },
];
const QUERIES: P[] = [
  { t: "I want my money back", x: 0.97, y: 0.3 }, { t: "budget tickets", x: -0.22, y: 0.97 }, { t: "can I bring my dog", x: -0.97, y: 0.2 }, { t: "where do I leave the car", x: -0.65, y: -0.75 },
];
const cos = (a: P, b: P) => (a.x * b.x + a.y * b.y) / (Math.hypot(a.x, a.y) * Math.hypot(b.x, b.y));

function mapSvg(q: P | null, near: P[]) {
  const S = 300, c = S / 2, R = 125;
  const sx = (x: number) => c + x * R, sy = (y: number) => c - y * R;
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg"); svg.setAttribute("viewBox", `0 0 ${S} ${S}`); svg.setAttribute("class", "fill"); svg.setAttribute("role", "img"); svg.setAttribute("aria-label", "Map of meaning with documents and a query");
  const add = (tag: string, a: Record<string, string | number>, text?: string) => { const e = document.createElementNS(ns, tag); for (const [k, v] of Object.entries(a)) e.setAttribute(k, String(v)); if (text) e.textContent = text; svg.append(e); return e; };
  add("circle", { cx: c, cy: c, r: R, fill: "none", stroke: "var(--line)" });
  if (q) near.forEach((n) => add("line", { x1: sx(q.x), y1: sy(q.y), x2: sx(n.x), y2: sy(n.y), stroke: "var(--ram)", "stroke-width": 2 }));
  PTS.forEach((p) => { add("circle", { cx: sx(p.x), cy: sy(p.y), r: 5, fill: near.includes(p) ? "var(--good)" : "var(--storage)" }); add("text", { x: sx(p.x) + (p.x > 0 ? -6 : 6), y: sy(p.y) - 8, fill: "var(--dim)", "font-size": 9, "text-anchor": p.x > 0 ? "end" : "start" }, p.t); });
  if (q) { add("circle", { cx: sx(q.x), cy: sy(q.y), r: 7, fill: "var(--net)" }); }
  return svg;
}

export default function () {
  const box = h("div", { style: "max-width:340px" });
  const qsel = h("div.row");
  const draw = (q: P | null) => { box.innerHTML = ""; const near = q ? [...PTS].sort((a, b) => cos(q, b) - cos(q, a)).slice(0, 2) : []; box.append(mapSvg(q, near)); };
  QUERIES.slice(0, 2).forEach((q) => { const b = h("button.btn", { type: "button" }, `"${q.t}"`); b.addEventListener("click", () => { draw(q); sfx("pop", 0.15); }); qsel.append(b); });
  draw(null);
  const hero = heroCard("cheap ≈ affordable", "They share almost no letters. On a map of meaning they sit side by side, so search can find one from the other.", box, qsel,
    h("p.note", { style: "margin:0" }, "Example positions in two directions. Real embeddings use hundreds or thousands."));

  aiPage({
    id: "a08",
    title: ["How a computer knows ", h("em", {}, "cheap"), " means affordable"],
    lede: "Leo types \"I want my money back\". No article contains those words. Put every article on a map of meaning, measure the angle between two arrows, then find where meaning-based search goes wrong.",
    hero,
    labs: [
      { id: "map", title: "Find the nearest meaning", scene: "s07", colour: "cache", lede: "Every article was embedded in advance. Pick a question: the same model embeds it, and the nearest points win.", mount: mapLab },
      { id: "cosine", title: "Measure the angle", scene: "s09", colour: "ram", lede: "Cosine similarity: same direction scores close to one, right angles score near zero.", mount: cosineLab },
      { id: "blind", title: "Where meaning search fails", scene: "s12", colour: "bad", lede: "Seat A12 and seat A21 mean nearly the same to an embedding. So do \"refund\" and \"no refund\". Turn on hybrid search.", mount: blindLab },
    ],
    quiz: {
      lede: "Asked how semantic search works? Five questions on the strong answer.",
      items: [
        { q: "What does an embedding model produce?", options: ["A list of keywords", "A dense vector: a position on a map of meaning", "A summary", "A posting list"], answer: 1, why: "Similar text ends up at nearby positions, so similar meaning has high cosine similarity." },
        { q: "Documents are embedded at index time. What about the query?", options: ["Embedded with any model", "Embedded at search time with the same model", "Not embedded", "Embedded once a day"], answer: 1, why: "Different models make different maps. Positions from two models aren't comparable." },
        { q: "Why apply a score threshold?", options: ["To save memory", "So a query with no good match returns nothing instead of the least-bad article", "To speed up training", "It isn't needed"], answer: 1, why: "The nearest neighbor always exists, even when it isn't relevant." },
        { q: "Which is a known weakness?", options: ["Synonyms", "Exact identifiers like A12 vs A21, negation, unseen names", "Typos", "Long questions"], answer: 1, why: "Combine it with keyword search, which matches exact codes perfectly." },
        { q: "You switch to a new embedding model. What now?", options: ["Nothing", "Re-embed the whole corpus", "Only embed new documents", "Lower the threshold"], answer: 1, why: "Every vector has to come from the same model, so the old ones must be replaced." },
      ],
    },
    closing: "An embedding turns meaning into a position, so finding similar text means finding nearby points.",
  });
}

function mapLab(bench: HTMLElement) {
  let q = QUERIES[0];
  const svgBox = h("div", { style: "max-width:420px" });
  const tbl = h("table.dtable", {});
  const thr = h("input#m-thr", { type: "range", min: 0.5, max: 0.99, step: 0.01, value: 0.8 }) as HTMLInputElement;
  const to = h("output", {});
  function upd() {
    const T = +thr.value; to.textContent = T.toFixed(2);
    const ranked = [...PTS].map((p) => [p, cos(q, p)] as [P, number]).sort((a, b) => b[1] - a[1]);
    const near = ranked.filter((r) => r[1] >= T).slice(0, 3).map((r) => r[0]);
    svgBox.innerHTML = ""; svgBox.append(mapSvg(q, near));
    tbl.innerHTML = ""; tbl.append(h("tr", {}, h("th", {}, "Article (example)"), h("th", {}, "Cosine")));
    ranked.slice(0, 5).forEach(([p, s]) => tbl.append(h("tr", { class: s >= T ? "hi" : "" }, h("td", {}, p.t), h("td", { class: s >= T ? "ai-ok" : "" }, fmt(s, 2)))));
  }
  const pick = seg("Question", QUERIES.map((x) => [`"${x.t}"`, x] as [string, P]), q, (v) => { q = v; upd(); sfx("pop", 0.15); });
  thr.addEventListener("input", upd);
  bench.append(h("div", { style: "margin-bottom:12px; overflow-x:auto" }, pick), h("div.bench-grid", {}, svgBox,
    h("div.ai-col", {}, h("label.field", { for: "m-thr" }, h("span", {}, "Score threshold: ", to), thr), tbl, note("Rows above the threshold are returned. Scores are computed from the example positions."))),
    takeaway("Embed the documents ahead of time, embed the question with the same model, and return the nearest neighbors above a threshold."));
  upd();
}

function cosineLab(bench: HTMLElement) {
  const r = h("input#c-ang", { type: "range", min: 0, max: 180, step: 1, value: 34 }) as HTMLInputElement;
  const ro = h("output", {});
  const s = stat("cosine similarity", "--ram");
  const svgBox = h("div", { style: "max-width:280px" });
  const m = say();
  const ns = "http://www.w3.org/2000/svg";
  function upd() {
    const a = +r.value, c = Math.cos((a * Math.PI) / 180);
    ro.textContent = `${a}°`; s.v.textContent = fmt(c, 2);
    const S = 220, o = 110, L = 90, rad = (a * Math.PI) / 180;
    svgBox.innerHTML = `<svg viewBox="0 0 ${S} ${S}" class="fill" role="img" aria-label="Two arrows ${a} degrees apart" xmlns="${ns}">
      <line x1="${o}" y1="${o}" x2="${o + L}" y2="${o}" stroke="var(--storage)" stroke-width="4"/>
      <line x1="${o}" y1="${o}" x2="${o + L * Math.cos(rad)}" y2="${o - L * Math.sin(rad)}" stroke="var(--net)" stroke-width="4"/>
      <text x="${o + L - 4}" y="${o + 18}" fill="var(--dim)" font-size="11" text-anchor="end">"refund"</text>
      <text x="${o + L * Math.cos(rad)}" y="${o - L * Math.sin(rad) - 8}" fill="var(--dim)" font-size="11" text-anchor="middle">question</text></svg>`;
    m.textContent = c > 0.8 ? "Pointing the same way: very similar. (The video's example: 0.83.)" : c > 0.3 ? "Somewhat related." : c > -0.2 ? "Near right angles: unrelated. (The video's example: 0.11.)" : "Pointing apart. Rare for typical text embeddings.";
  }
  r.addEventListener("input", upd);
  bench.append(h("div.bench-grid", {}, svgBox, h("div.ai-col", {}, h("label.field", { for: "c-ang" }, h("span", {}, "Angle between the two arrows: ", ro), r), s.el, m,
    note("Cosine ranges from −1 to 1. It only cares about direction, not length."))),
    takeaway("Compare embeddings by the angle between them: cosine similarity."));
  upd();
}

function blindLab(bench: HTMLElement) {
  toggles(bench, {
    intro: "Three searches meaning-based search gets wrong.",
    opts: [{ id: "b-hyb", label: "Hybrid search: also run keyword search, and merge the results (A10)" }, { id: "b-thr", label: "Apply a score threshold of 0.8" }],
    button: "Run the three searches",
    run: (on) => {
      const L: string[] = [];
      L.push("1. \"swap seat A12\"");
      L.push(on["b-hyb"] ? "   ✓ keyword match on the exact code A12 ranks it first" : "   ✗ A12 and A21 embed almost identically → seat A21's page ranks first");
      L.push("2. \"shows with no refund\"");
      L.push(on["b-hyb"] ? "   ~ keywords help a little; negation is still hard, test it" : "   ✗ \"no refund\" sits right next to \"refund\" → the refund page ranks first");
      L.push("3. \"Neon Harbor tour\" (a band added last week)");
      L.push(on["b-hyb"] ? "   ✓ keyword match on the new name" : "   ✗ a name the model never saw lands somewhere vague");
      L.push(on["b-thr"] ? "   + below-threshold matches dropped: fewer confident wrong results" : "   (no threshold: the least-bad article is always returned)");
      return { ok: on["b-hyb"], lines: L, verdict: on["b-hyb"] ? "Keywords catch exact codes and new names. Negation still needs tests." : "Meaning search alone matches meaning, not exact spelling." };
    },
    take: "Meaning search misses exact codes, negation and new names, so pair it with keyword search.",
  });
  bench.append(note("Illustrative outcomes; the band name is made up."));
}
