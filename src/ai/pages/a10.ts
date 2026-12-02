import { aiPage } from "../kit/page";
import { h, sfx, heroCard, seg, stat, takeaway, say, fmt, note, bars } from "../kit/widgets";

/** A10 · The full RAG pipeline: chunking, hybrid search with RRF, reranking. */
export default function () {
  const b = bars([{ label: "contextual embeddings + BM25", colour: "--ram" }, { label: "… plus reranking", colour: "--good" }]);
  b.set([49, 67], ["−49%", "−67%"], 70);
  const hero = heroCard("−67%", "fewer retrieval failures in Anthropic's tests (2024), from better chunks, hybrid search and reranking. Same model; better pages handed to it.", b.el,
    h("p.note", { style: "margin:0" }, "Top-20 retrieval failure rate, Anthropic's own benchmarks."));

  aiPage({
    id: "a10",
    title: ["Why most AI chatbots ", h("em", {}, "quote the wrong page")],
    lede: "Leo asks about refunds for a festival ticket. The rule is in section 2; the festival exception sits right under it. Cut the policy into chunks, merge two searches, and rerank, so the exception reaches the model.",
    hero,
    labs: [
      { id: "chunk", title: "Where you cut decides what's found", scene: "s07", colour: "storage", lede: "Cut every 200 characters, or along the document's own headings. Does the festival exception stay with the rule?", mount: chunkLab },
      { id: "rrf", title: "Two searches, one list", scene: "s08", colour: "net", lede: "Keyword search and meaning search each return a ranked list. Reciprocal rank fusion merges them by rank, not score.", mount: rrfLab },
      { id: "rerank", title: "Rerank the top twenty", scene: "s09", colour: "good", lede: "Only five chunks fit in the prompt. A reranker reads each one with the question, side by side, and picks.", mount: rerankLab },
    ],
    quiz: {
      lede: "Asked to design a RAG system? Five questions on the strong answer.",
      items: [
        { q: "How should documents be chunked?", options: ["Every N characters", "Along their structure (headings, sections), with metadata", "One chunk per document", "Randomly"], answer: 1, why: "Cut at headings, so a rule and its exception stay in the same chunk, and keep the title and section with it." },
        { q: "What is hybrid retrieval?", options: ["Two models answering", "BM25 plus vector search, run in parallel and fused", "Retrieval plus fine-tuning", "Cache plus database"], answer: 1, why: "Keywords catch exact terms; vectors catch meaning. Reciprocal rank fusion merges the lists." },
        { q: "What does a cross-encoder reranker do?", options: ["Embeds every document again", "Reads the question and each candidate together and scores the match", "Writes the final answer", "Deletes old chunks"], answer: 1, why: "More accurate than the first search, but slower, so it only sees the top twenty or so." },
        { q: "Where are permissions enforced?", options: ["In the prompt: \"don't show private documents\"", "In retrieval: filter by what this user may see", "In the reranker", "Nowhere"], answer: 1, why: "A prompt can be talked out of a rule. Filter before the model ever sees the text." },
        { q: "What should the grounded prompt say?", options: ["Be creative", "Answer only from the passages, cite them, say you don't know if they don't contain it", "Use your training data", "Summarize everything"], answer: 1, why: "And evaluate retrieval and answers separately." },
      ],
    },
    closing: "In RAG, the answer is only as good as the five chunks you hand the model, so most of the work is choosing them.",
  });
}

const POLICY = [
  ["§1 Overview", "Tickets can be refunded in the cases below. Refunds go back to the original card."],
  ["§2 Refund window", "You can ask for a refund up to 30 days before the event. Festival day passes: no refunds after the line-up is announced."],
  ["§3 Canceled shows", "If a show is canceled you get a full refund automatically."],
  ["§4 Moved shows", "If a show is moved, you can keep your ticket or ask for a refund within 30 days of the new date."],
];

function chunkLab(bench: HTMLElement) {
  let mode: "size" | "head" = "size";
  const list = h("div.ai-col");
  const m = say();
  function upd() {
    list.innerHTML = "";
    let chunks: string[];
    if (mode === "head") chunks = POLICY.map(([t, b]) => `[Refund policy › ${t}] ${b}`);
    else { const all = POLICY.map(([t, b]) => `${t} ${b}`).join(" "); chunks = all.match(/.{1,120}(\s|$)/g)!.map((c) => c.trim()); }
    chunks.forEach((c, i) => {
      const rule = /30 days before/.test(c), exc = /Festival day passes/.test(c);
      list.append(h("div.ai-card", { style: `border-color:var(${rule && exc ? "--good" : rule || exc ? "--bad" : "--line"})` }, h("span.eyebrow", {}, `chunk ${i + 1}`), h("span", { style: "font-size:.85rem" }, c)));
    });
    const together = chunks.some((c) => /30 days before/.test(c) && /Festival day passes/.test(c));
    m.innerHTML = ""; m.append(h("b", { class: together ? "ai-ok" : "ai-bad" }, together ? "Rule and exception in one chunk. " : "The rule and the festival exception were split. "),
      together ? "Search finds them together, with the title and section attached as metadata." : "Search can return the rule without the exception, and the helper says yes to a festival refund.");
  }
  bench.append(h("div.row", {}, seg("Chunking", [["Every 120 characters", "size"], ["At headings", "head"]], mode, (v) => { mode = v as typeof mode; upd(); sfx("pop", 0.15); })),
    h("div.bench-grid", { style: "margin-top:12px" }, list, h("div.ai-col", {}, m, note("Example policy (the 30 days and section numbers are from the video's example). Real chunks are a few paragraphs each."))),
    takeaway("Cut along the document's own structure, and keep the title and section with each chunk."));
  upd();
}

function rrfLab(bench: HTMLElement) {
  const kw = ["§2 Refund window", "§3 Canceled shows", "Festival FAQ", "§4 Moved shows", "Gift cards"];
  const vec = ["Festival FAQ", "§2 Refund window", "Money back guide", "§1 Overview", "§3 Canceled shows"];
  const k = h("input#r-k", { type: "range", min: 1, max: 100, step: 1, value: 60 }) as HTMLInputElement;
  const ko = h("output", {});
  const tbl = h("table.dtable", {});
  function upd() {
    const K = +k.value; ko.textContent = String(K);
    const sc = new Map<string, number>();
    [kw, vec].forEach((l) => l.forEach((d, i) => sc.set(d, (sc.get(d) ?? 0) + 1 / (K + i + 1))));
    const r = [...sc.entries()].sort((a, b) => b[1] - a[1]);
    tbl.innerHTML = ""; tbl.append(h("tr", {}, h("th", {}, "Fused rank"), h("th", {}, "Chunk"), h("th", {}, "Keyword rank"), h("th", {}, "Meaning rank"), h("th", {}, "RRF score")));
    r.forEach(([d, s], i) => tbl.append(h("tr", { class: i < 2 ? "hi" : "" }, h("td", {}, String(i + 1)), h("td", {}, d), h("td", {}, kw.includes(d) ? String(kw.indexOf(d) + 1) : "–"), h("td", {}, vec.includes(d) ? String(vec.indexOf(d) + 1) : "–"), h("td", {}, fmt(s, 4)))));
  }
  k.addEventListener("input", upd);
  bench.append(h("div.bench-grid", {},
    h("div.ai-col", {}, h("p.dim", { style: "margin:0" }, "Question: can I get a refund on my festival day pass?"),
      h("span.eyebrow", {}, "Keyword search (BM25)"), h("div.ai-chips", {}, ...kw.map((x, i) => h("span", { style: "--c: var(--storage)" }, `${i + 1}. ${x}`))),
      h("span.eyebrow", {}, "Meaning search (vectors)"), h("div.ai-chips", {}, ...vec.map((x, i) => h("span", { style: "--c: var(--cache)" }, `${i + 1}. ${x}`))),
      h("label.field", { for: "r-k" }, h("span", {}, "k: ", ko), k)),
    h("div", { style: "overflow-x:auto" }, tbl)),
    note("score = Σ 1 / (k + rank) over both lists. 60 is the usual k. Documents found by both searches rise to the top. Example rankings."),
    takeaway("Run keyword and meaning search in parallel, then merge by rank with reciprocal rank fusion."));
  upd();
}

function rerankLab(bench: HTMLElement) {
  let on = false;
  const C = Array.from({ length: 20 }, (_, i) => ({ t: i === 0 ? "§2 Refund window (rule only, old chunk)" : i === 7 ? "§2 Refund window (rule + festival exception)" : i === 3 ? "Festival FAQ: parking" : `Candidate ${i + 1}`, first: 20 - i, rr: i === 7 ? 0.96 : i === 0 ? 0.71 : i === 3 ? 0.4 : 0.1 + ((i * 37) % 50) / 100 }));
  const list = h("div.ai-chips", { style: "font-size:.75rem" });
  const s = stat("answer chunk in the prompt?", "--good");
  const m = say();
  function upd() {
    const order = [...C].sort((a, b) => (on ? b.rr - a.rr : b.first - a.first));
    const top5 = order.slice(0, 5);
    list.innerHTML = "";
    order.forEach((c, i) => list.append(h(`span${i >= 5 ? ".off" : ""}`, { style: `--c: var(${c.t.includes("exception") ? "--good" : "--net"})` }, `${i + 1}. ${c.t}`)));
    const ok = top5.some((c) => c.t.includes("exception"));
    s.v.textContent = ok ? "yes" : "no"; s.v.style.color = `var(${ok ? "--good" : "--bad"})`;
    m.textContent = ok ? "The reranker read each chunk with the question and moved the one that actually answers it into the five." : "The chunk with the exception was 8th in the first search. Only the top five go into the prompt.";
  }
  bench.append(h("div.row", {}, seg("After hybrid search", [["Take the top 5", false], ["Rerank 20 → 5", true]], on, (v) => { on = v; upd(); sfx(v ? "hit" : "miss", 0.15); })),
    h("div.bench-grid", { style: "margin-top:12px" }, list, h("div.ai-col", {}, s.el, m, note("Example scores. Rerankers are slower than the first search, so they only read the top twenty or so."))),
    takeaway("Retrieve wide, rerank, and hand the model only the five best chunks."));
  upd();
}
