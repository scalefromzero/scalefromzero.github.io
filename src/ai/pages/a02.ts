import { aiPage } from "../kit/page";
import { h, sfx, heroCard, seg, stat, takeaway, say, fmt, note } from "../kit/widgets";
import { chartBox, makeChart } from "../../kit/chart";

/** A02 · Tokens and the context window: what the model reads, how much fits, and what resending costs. */

// A toy vocabulary: whole common words stay whole; longer words split into pieces. Splits are an example.
const VOCAB = ["un", "believ", "ably", "concert", "ticket", "tickets", "refund", "seat", "row", "the", "a", "I", "can", "my", "is", "in", "to", "and", "of", "for", "bring", "bag", "what", "about", "second", "one", "Tix", "Rush", "park", "ing", "food", "train", "home", "swap", "friend", "weather", "support", "act", "ed", "s", "er", "ly"];
function tokenize(text: string): string[] {
  const out: string[] = [];
  for (const part of text.match(/\s+|[A-Za-z]+|\d+|[^\sA-Za-z\d]/g) ?? []) {
    if (/^\s+$/.test(part)) { out.push(part.length > 1 ? part : " "); continue; }
    if (!/^[A-Za-z]+$/.test(part)) { out.push(part); continue; }
    let w = part;
    while (w.length) {
      let m = "";
      for (const v of VOCAB) if (w.toLowerCase().startsWith(v.toLowerCase()) && v.length > m.length) m = w.slice(0, v.length);
      if (!m) m = w.slice(0, Math.min(4, w.length));
      out.push(m); w = w.slice(m.length);
    }
  }
  // Glue a leading space onto the next word, as many tokenizers do.
  const glued: string[] = [];
  for (const t of out) { if (glued.length && glued[glued.length - 1] === " " && /^[A-Za-z]/.test(t)) glued[glued.length - 1] = " " + t; else glued.push(t); }
  return glued;
}
const idOf = (t: string) => { let x = 7; for (const c of t) x = (x * 31 + c.charCodeAt(0)) % 50000; return x; };

export default function () {
  const ta = h("textarea", { rows: 4, style: "width:100%; background:var(--bg2); color:var(--text); border:1px solid var(--line); border-radius:10px; padding:10px; font:500 var(--step-0) var(--body)", "aria-label": "Text to count" }) as HTMLTextAreaElement;
  ta.value = "I'm in seat A12, row C. What time do doors open?";
  const words = stat("words", "--dim"), toks = stat("tokens (≈ ¾ word each)", "--cpu");
  const upd = () => { const w = (ta.value.match(/\S+/g) ?? []).length; words.v.textContent = fmt(w); toks.v.textContent = `≈ ${fmt(Math.round(w / 0.75))}`; };
  ta.addEventListener("input", upd); upd();
  const hero = heroCard("1 token ≈ ¾ word", "In English, 100 words is about 130 tokens. The model reads tokens, and it has a hard limit on how many it can look at in one go.", ta, h("div.stats", {}, words.el, toks.el),
    h("p.note", { style: "margin:0" }, "Rule of thumb from OpenAI's help center. Real counts depend on the tokenizer."));

  aiPage({
    id: "a02",
    title: ["Why AI ", h("em", {}, "forgets"), " the start of a long chat"],
    lede: "A model has no memory between requests. The app resends the whole conversation every time, counted in tokens, and it all has to fit on the desk. Cut text into tokens, overflow the window, and watch the bill climb.",
    hero,
    labs: [
      { id: "tokens", title: "Cut text into tokens", scene: "s07", colour: "cpu", lede: "The tokenizer turns your text into a list of numbers, one per chunk. Short common words stay whole; long ones split.", mount: tokenLab },
      { id: "window", title: "Forty messages on one desk", scene: "s09", colour: "ram", lede: "Leo told the helper his seat in message one. Shrink the context window, then choose what the app does when the chat no longer fits.", mount: windowLab },
      { id: "resend", title: "Every message resends everything", scene: "s10", colour: "storage", lede: "Each request carries the whole history. See how input tokens grow, message by message, and what a summary does to them.", mount: resendLab },
    ],
    quiz: {
      lede: "How would you handle long conversations? Five questions on the answer from the video.",
      items: [
        { q: "How does a chat app 'remember' earlier messages?", options: ["The model stores them between requests", "The app resends the conversation with every request", "The provider keeps a copy in the model's memory", "It doesn't, ever"], answer: 1, why: "Models are stateless. The app sends the history each time, and that history counts towards the context window." },
        { q: "What has to fit inside the context window?", options: ["Only the user's latest message", "The instructions, the history, any added documents, and the reply being written", "Only the documents", "Just the reply"], answer: 1, why: "Everything the model looks at for one reply, plus what it writes, is counted in tokens." },
        { q: "Why does message forty cost more than message one?", options: ["The model gets tired", "Each request carries the whole history, so input tokens keep growing", "Later messages use a bigger model", "Output tokens get more expensive"], answer: 1, why: "Every reply resends everything before it, so cost and waiting grow with the conversation." },
        { q: "Leo's seat must survive a long chat. What's the reliable fix?", options: ["Hope it stays in the history", "Buy a bigger context window", "Save it as a pinned fact sent with every request", "Ask Leo to repeat it"], answer: 2, why: "Pin important facts, summarize older turns, keep recent ones word for word." },
        { q: "Does a bigger context window solve the problem?", options: ["Yes, completely", "No: it costs more to fill, slows replies, and the middle of long inputs is used less reliably", "Yes, if you use a low temperature", "Only for short chats"], answer: 1, why: "The question of what goes on the desk doesn't change with its size." },
      ],
    },
    closing: "A model can only use what fits on its desk this time, so a good app decides what goes on the desk.",
  });
}

function tokenLab(bench: HTMLElement) {
  const inp = h("input", { type: "text", value: "Unbelievably, my concert tickets refunded!", style: "width:100%", "aria-label": "Text to tokenize" }) as HTMLInputElement;
  const chips = h("div.ai-chips"), ids = h("pre.term.ai-term", { style: "min-height:80px" });
  const n = stat("tokens", "--cpu"), w = stat("words", "--dim");
  const upd = () => {
    const t = tokenize(inp.value);
    chips.innerHTML = ""; t.forEach((x, i) => chips.append(h("span", { style: `--c: var(${["--cpu", "--net", "--ram", "--storage"][i % 4]})` }, x)));
    ids.textContent = "[" + t.map(idOf).join(", ") + "]";
    n.v.textContent = String(t.filter((x) => x.trim() || x.length > 1).length); w.v.textContent = String((inp.value.match(/\S+/g) ?? []).length);
  };
  inp.addEventListener("input", upd);
  const presets = h("div.row", {}, ...["concert", "unbelievably", "I'm in seat A12, row C.", "Konzertkarten"].map((p) => { const b = h("button.btn", { type: "button" }, p); b.addEventListener("click", () => { inp.value = p; upd(); sfx("pop", 0.15); }); return b; }));
  bench.append(h("div.ai-col", {}, inp, presets, chips, h("div.stats", {}, n.el, w.el), h("span.eyebrow", {}, "What the model actually sees"), ids),
    note("Example splits and IDs from a tiny made-up vocabulary. Real tokenizers have tens of thousands of chunks, built before training, and split text differently."),
    takeaway("The model doesn't read words. It reads token IDs, and everything is counted in them."));
  upd();
}

function windowLab(bench: HTMLElement) {
  const topics = ["I'm in seat A12, row C.", "Where can I park?", "What food is there?", "Who's the support act?", "Will it rain?", "Last train home?", "Can I swap with a friend?"];
  const msgs = Array.from({ length: 40 }, (_, i) => (i === 0 ? topics[0] : i === 39 ? "What's my seat again?" : topics[1 + (i % 6)]));
  const per = 60; // tokens per message incl. reply (example)
  const sys = 300;
  let mode: "cut" | "pin" = "cut";
  const r = h("input#w-size", { type: "range", min: 600, max: 3000, step: 100, value: 1500 }) as HTMLInputElement;
  const ro = h("output", {});
  const grid = h("div.ai-chips", { style: "font-size:.72rem" });
  const used = stat("tokens on the desk", "--ram"), dropped = stat("messages cut", "--bad");
  const ans = say();
  const pick = seg("When it doesn't fit", [["Cut the oldest", "cut"], ["Pin facts + summary", "pin"]], mode, (v) => { mode = v as typeof mode; upd(); sfx("pop", 0.15); });
  function upd() {
    const size = +r.value; ro.textContent = `${fmt(size)} tokens`;
    let budget = size - sys - (mode === "pin" ? 80 : 0); // pinned facts + summary ≈ 80 tokens (example)
    const keep = Math.max(1, Math.min(40, Math.floor(budget / per)));
    const cut = 40 - keep;
    grid.innerHTML = "";
    msgs.forEach((m, i) => grid.append(h(`span${i < cut ? ".off" : ""}${i === 0 && mode === "pin" ? ".pin" : ""}`, { title: m, style: `--c: var(${i === 0 ? "--storage" : "--net"})` }, String(i + 1))));
    used.v.textContent = fmt(Math.min(size, sys + keep * per + (mode === "pin" ? 80 : 0)));
    dropped.v.textContent = String(cut);
    const seatKept = cut === 0 || mode === "pin";
    ans.innerHTML = "";
    ans.append(h("b", {}, "Message 40, \"What's my seat again?\" → "), seatKept ? h("span.ai-ok", {}, "\"Seat A12, row C.\"") : h("span.ai-bad", {}, "\"I don't have your seat details. Could you tell me?\""),
      cut > 0 && mode === "cut" ? " The app cut message 1 and nothing told Leo." : cut > 0 ? " Old messages were replaced by a short summary, and the seat was pinned as a fact." : " Everything still fits.");
  }
  r.addEventListener("input", upd);
  bench.append(h("div.bench-grid", {},
    h("div.ai-col", {}, h("label.field", { for: "w-size" }, h("span", {}, "Context window: ", ro), r), pick, h("div.stats", {}, used.el, dropped.el)),
    h("div.ai-col", {}, h("span.eyebrow", {}, "Leo's 40 messages (amber = message 1)"), grid, ans)),
    note("Illustrative: 300 tokens of instructions, about 60 tokens per message and reply, 80 tokens for pinned facts plus summary. Real windows are much bigger, and so are real chats."),
    takeaway("Silent forgetting is the default. Pin the facts that matter and summarize the rest."));
  upd();
}

async function resendLab(bench: HTMLElement) {
  let mode: "all" | "sum" = "all";
  const box = chartBox("Input tokens per request by message number", 230);
  const tot = stat("input tokens across the chat", "--storage"), last = stat("input tokens in message 40", "--cpu");
  const pick = seg("History strategy", [["Resend everything", "all"], ["Summary + last 8", "sum"]], mode, (v) => { mode = v as typeof mode; upd(); });
  const N = 40, sys = 300, per = 60;
  const labels = Array.from({ length: N }, (_, i) => String(i + 1));
  const series = (m: typeof mode) => labels.map((_, i) => sys + (m === "all" ? (i + 1) * per : Math.min(i + 1, 8) * per + (i >= 8 ? 80 : 0)));
  const ch = await makeChart(box, "line", labels, [{ label: "resend everything", data: series("all"), colour: "--storage" }, { label: "this strategy", data: series("all"), colour: "--ram", fill: true }], { xTitle: "message number", yFmt: (v) => fmt(v) });
  function upd() {
    const s = series(mode); ch.set(1, s); ch.update();
    tot.v.textContent = fmt(s.reduce((a, b) => a + b, 0)); last.v.textContent = fmt(s[N - 1]);
  }
  bench.append(h("div.row", {}, pick), box, h("div.stats", {}, tot.el, last.el),
    note("Example sizes: 300 tokens of instructions, 60 per message and reply, an 80-token summary. Providers charge input and output tokens separately; output usually costs several times more per token."),
    takeaway("Every message resends everything before it, so cost and waiting grow with the chat. Summaries keep the curve flat."));
  upd();
}
