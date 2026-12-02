import { aiPage } from "../kit/page";
import { h, sfx, heroCard, stat, takeaway, say, fmt, note } from "../kit/widgets";

/** A07 · Keyword search: the inverted index, analysis, BM25. */

// Example help-center documents (IDs from the video: 3, 17, 205, 40).
const DOCS: Record<number, string> = {
  3: "Refund requests: how to ask for a refund on your order.",
  17: "Refund policy. If a show is canceled you get a full refund. Refunds for a canceled show are paid in 5 days. Moved shows: see section 2.",
  205: "Canceled shows and what happens to your tickets. Refund or keep your ticket.",
  40: "Show times, doors and parking for every venue.",
  88: "Booking reference TX-48213 not found? Check your email for the reference.",
};
const STOP = new Set(["a", "the", "for", "to", "of", "on", "if", "you", "your", "and", "or", "in", "is", "are", "how", "what", "see", "every"]);
type Opts = { lower: boolean; punct: boolean; stem: boolean; stop: boolean };
const stem = (w: string) => (w.length > 4 ? w.replace(/lled$/, "l").replace(/(ing|ed|s)$/, "") : w);
function analyze(text: string, o: Opts): string[] {
  let t = o.lower ? text.toLowerCase() : text;
  let w = o.punct ? t.split(/[^A-Za-z0-9-]+/) : t.split(/\s+/);
  w = w.filter(Boolean);
  if (o.stop) w = w.filter((x) => !STOP.has(x.toLowerCase()));
  if (o.stem) w = w.map((x) => (/^[a-z]+$/i.test(x) ? stem(x) : x));
  return w;
}
const ALL: Opts = { lower: true, punct: true, stem: true, stop: true };

export default function () {
  const hero = heroCard("Hundreds of billions", "of pages in Google's index, well over 100,000,000 GB. A search still answers in a fraction of a second, because the reading was done in advance.",
    h("div.ai-nodes", {}, h("div.node", {}, "refund → 3, 17, 205"), h("div.node", {}, "cancel → 17, 205"), h("div.node", {}, "show → 17, 40, 205")),
    h("p.note", { style: "margin:0" }, "Posting lists from the video's example documents."));

  aiPage({
    id: "a07",
    title: ["How search finds ", h("em", {}, "one page"), " in a billion"],
    lede: "Leo searches \"refund for canceled show\". Build the index that makes that instant, clean text into terms, and tune the ranking formula behind most search boxes.",
    hero,
    labs: [
      { id: "index", title: "Build an inverted index", scene: "s07", colour: "storage", lede: "Read every document once, in advance. For every term, write down which documents contain it. Then a search only opens a few drawers.", mount: indexLab },
      { id: "analyze", title: "Turn text into terms", scene: "s08", colour: "net", lede: "Refund and refunds, Canceled and cancel. Switch each cleaning step on and off and see what still matches.", mount: analyseLab },
      { id: "bm25", title: "Rank with BM25", scene: "s10", colour: "cpu", lede: "Term frequency, rare words count more, and long documents don't win just for being long. Move the two dials.", mount: bm25Lab },
    ],
    quiz: {
      lede: "Asked how full-text search works? Five questions on the strong answer.",
      items: [
        { q: "When is the inverted index built?", options: ["At query time", "At write time, before anyone searches", "Never, search reads every document", "Once a year"], answer: 1, why: "Do the reading once, in advance, so every question only opens a few drawers." },
        { q: "What does the index map each term to?", options: ["A vector", "A posting list of document IDs", "A web page", "A probability"], answer: 1, why: "refund → 3, 17, 205. Combine the lists for the query's terms." },
        { q: "Why must queries go through the same analysis as documents?", options: ["To save memory", "So Refund, refunds and refund become the same term on both sides", "For security", "It isn't needed"], answer: 1, why: "Lowercasing, tokenizing and stemming have to match, or terms won't meet." },
        { q: "BM25 combines which three ideas?", options: ["Speed, cost, size", "Term frequency, inverse document frequency, length normalization", "Vectors, angles, distance", "Clicks, likes, shares"], answer: 1, why: "Frequent in this document, rare across all documents, and adjusted for length." },
        { q: "Where is keyword search weak?", options: ["Exact codes like TX-48213", "Names", "Synonyms: \"money back\" vs \"refund\"", "Rare words"], answer: 2, why: "It matches spelling, not meaning, so production systems often pair it with semantic search (A08)." },
      ],
    },
    closing: "Keyword search reads everything once, in advance, so every question only opens a few drawers. But it matches spelling, not meaning.",
  });
}

function buildIndex(o: Opts) {
  const idx = new Map<string, Set<number>>();
  for (const [id, t] of Object.entries(DOCS)) for (const term of analyze(t, o)) { if (!idx.has(term)) idx.set(term, new Set()); idx.get(term)!.add(+id); }
  return idx;
}

function indexLab(bench: HTMLElement) {
  const idx = buildIndex(ALL);
  const q = h("input", { type: "text", value: "refund for canceled show", "aria-label": "Search", style: "width:100%" }) as HTMLInputElement;
  const lists = h("pre.term.ai-term", { style: "min-height:110px" });
  const res = h("div.ai-col");
  const docs = h("table.dtable", {}, h("tr", {}, h("th", {}, "ID"), h("th", {}, "Document (example)")), ...Object.entries(DOCS).map(([id, t]) => h("tr", {}, h("td", {}, id), h("td", {}, t))));
  const looked = stat("documents read at search time", "--good");
  function upd() {
    const terms = analyze(q.value, ALL);
    lists.textContent = terms.map((t) => `${t.padEnd(10)} → ${[...(idx.get(t) ?? [])].join(", ") || "(no documents)"}`).join("\n") || "type a search";
    const count = new Map<number, number>();
    terms.forEach((t) => idx.get(t)?.forEach((d) => count.set(d, (count.get(d) ?? 0) + 1)));
    const ranked = [...count.entries()].sort((a, b) => b[1] - a[1]);
    res.innerHTML = "";
    ranked.forEach(([d, c]) => res.append(h("div", {}, h("b", { class: c === terms.length ? "ai-ok" : "" }, `Doc ${d}`), ` · matches ${c} of ${terms.length} terms`)));
    looked.v.textContent = "0";
  }
  q.addEventListener("input", upd);
  bench.append(h("div.bench-grid", {},
    h("div.ai-col", {}, q, h("span.eyebrow", {}, "Drawers opened"), lists, looked.el),
    h("div.ai-col", {}, h("span.eyebrow", {}, "Results"), res)),
    h("div", { style: "overflow-x:auto; margin-top:12px" }, docs),
    note("The index was built once, when the documents were added. A search only reads posting lists, never the documents."),
    takeaway("Documents in every list match every word. In two lists, they're close."));
  upd();
}

function analyseLab(bench: HTMLElement) {
  const o: Opts = { lower: false, punct: false, stem: false, stop: false };
  const labels: [keyof Opts, string][] = [["lower", "Lowercase everything"], ["punct", "Split into words, drop punctuation"], ["stop", "Drop very common words"], ["stem", "Cut words to a common stem (canceled → cancel)"]];
  const boxes = labels.map(([k, l]) => { const i = h("input", { type: "checkbox", id: `an-${k}` }) as HTMLInputElement; i.addEventListener("change", () => { o[k] = i.checked; upd(); sfx("pop", 0.1); }); return h("label", { for: `an-${k}` }, i, l); });
  const qa = h("div.ai-chips"), da = h("div.ai-chips");
  const m = say();
  const Q = "Refund for Canceled show", D = "Refunds for a canceled show are paid in 5 days.";
  function chips(el: HTMLElement, terms: string[], other: string[]) { el.innerHTML = ""; terms.forEach((t) => el.append(h("span", { style: `--c: var(${other.includes(t) ? "--good" : "--faint"})` }, t))); }
  function upd() {
    const a = analyze(Q, o), b = analyze(D, o);
    chips(qa, a, b); chips(da, b, a);
    const hits = a.filter((t) => b.includes(t)).length;
    m.innerHTML = ""; m.append(h("b", { class: hits === a.length ? "ai-ok" : "ai-bad" }, `${hits} of ${a.length} query terms match`), hits === a.length ? ". Same cleaning on both sides, so the terms meet." : ". Spelling differences stop the match.");
  }
  bench.append(h("div.bench-grid", {}, h("div.ai-checks", {}, ...boxes),
    h("div.ai-col", {}, h("span.eyebrow", {}, `Query: "${Q}"`), qa, h("span.eyebrow", {}, `Document 17: "${D}"`), da, m)),
    takeaway("Clean the documents and the query the same way, every time."));
  upd();
}

function bm25Lab(bench: HTMLElement) {
  const idsAll = Object.keys(DOCS).map(Number);
  const toks = Object.fromEntries(idsAll.map((id) => [id, analyze(DOCS[id], ALL)]));
  const avg = idsAll.reduce((a, id) => a + toks[id].length, 0) / idsAll.length;
  const k1 = h("input#bm-k", { type: "range", min: 0, max: 3, step: 0.1, value: 1.2 }) as HTMLInputElement;
  const bb = h("input#bm-b", { type: "range", min: 0, max: 1, step: 0.05, value: 0.75 }) as HTMLInputElement;
  const ko = h("output", {}), bo = h("output", {});
  const q = analyze("refund canceled show", ALL);
  const tbl = h("table.dtable", {});
  function upd() {
    const K = +k1.value, B = +bb.value; ko.textContent = K.toFixed(1); bo.textContent = B.toFixed(2);
    const N = idsAll.length;
    const scores = idsAll.map((id) => {
      let s = 0;
      for (const t of q) {
        const n = idsAll.filter((d) => toks[d].includes(t)).length; if (!n) continue;
        const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
        const f = toks[id].filter((x) => x === t).length;
        s += idf * (f * (K + 1)) / (f + K * (1 - B + B * (toks[id].length / avg)));
      }
      return [id, s] as [number, number];
    }).sort((a, b) => b[1] - a[1]);
    const max = scores[0][1] || 1;
    tbl.innerHTML = ""; tbl.append(h("tr", {}, h("th", {}, "Rank"), h("th", {}, "Doc"), h("th", {}, "Score"), h("th", {}, "")));
    scores.forEach(([id, s], i) => tbl.append(h("tr", { class: i === 0 ? "hi" : "" }, h("td", {}, String(i + 1)), h("td", {}, `${id}`), h("td", {}, fmt(s, 2)), h("td", { style: "width:40%" }, h("div", { style: `height:10px; border-radius:5px; background:var(--cpu); width:${(s / max) * 100}%` })))));
  }
  k1.addEventListener("input", upd); bb.addEventListener("input", upd);
  bench.append(h("div.bench-grid", {},
    h("div.ai-col", {}, h("p.dim", { style: "margin:0" }, "Query terms: refund, cancel, show"),
      h("label.field", { for: "bm-k" }, h("span", {}, "k1 (how fast repeats stop counting): ", ko), k1),
      h("label.field", { for: "bm-b" }, h("span", {}, "b (how much length is penalized): ", bo), bb),
      note("Defaults 1.2 and 0.75 are common starting values. k1 = 0 ignores repeats entirely; b = 0 ignores document length.")),
    h("div", { style: "overflow-x:auto" }, tbl)),
    takeaway("Frequent here, rare everywhere else, and fair to short documents. That's BM25, the default in Elasticsearch and OpenSearch."));
  upd();
}
