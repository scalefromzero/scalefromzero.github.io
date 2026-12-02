import { aiPage } from "../kit/page";
import { h, sfx, heroCard, bars, seg, stat, takeaway, say, fmt, note, rng, sample, reweight } from "../kit/widgets";

/** A03 · Prompts, temperature and structured output. */
export default function () {
  const replies = ["4", "Four.", "2 + 2 = 4", "The answer is 4!", "4, of course."];
  const out = h("pre.term.ai-term", { style: "min-height:120px" });
  const r0 = rng(5);
  const ask = h("button.btn.primary", { type: "button" }, "Ask the chatbot 5 times");
  ask.addEventListener("click", () => { out.textContent = Array.from({ length: 5 }, (_, i) => `${i + 1}. ${replies[Math.floor(r0() * replies.length)]}`).join("\n"); sfx("pop", 0.2); });
  const hero = heroCard("2 + 2", "A calculator gives four every time. A chatbot may word it differently each time. That's a setting, and the words around the question.", ask, out,
    h("p.note", { style: "margin:0" }, "Example replies."));

  aiPage({
    id: "a03",
    title: ["Same question, ", h("em", {}, "different"), " answer"],
    lede: "TixRush's refund button needs yes or no, and a reason, in a shape code can read. Turn the temperature dial, parse real-looking replies, and watch one prompt tweak break three other cases.",
    hero,
    labs: [
      { id: "temp", title: "Turn the temperature dial", scene: "s09", colour: "cpu", lede: "Every possible next word gets a probability. Temperature reshapes those probabilities before one is picked.", mount: tempLab },
      { id: "shape", title: "Parse the reply in code", scene: "s10", colour: "net", lede: "Six replies to \"Am I eligible for a refund?\". Read them by looking for the word yes, or with a schema and checks.", mount: shapeLab },
      { id: "regress", title: "Fix one case, break three", scene: "s12", colour: "bad", lede: "Three versions of the refund prompt against six test questions. Which one would you ship?", mount: regressLab },
    ],
    quiz: {
      lede: "Asked how to get reliable output from a model? Five questions on the strong answer.",
      items: [
        { q: "Where should the role and rules go?", options: ["In the user's message", "In the system prompt", "In the temperature setting", "In the JSON schema"], answer: 1, why: "The system prompt holds the standing instructions, kept apart from the user's message. It's not a security boundary, though." },
        { q: "What do two or three worked examples in the prompt do?", options: ["Make the model faster", "Show the exact format, so the reply continues the pattern", "Add new facts to the model", "Lower the cost"], answer: 1, why: "Show, don't just tell. The model continues the pattern in the same shape and tone." },
        { q: "Which temperature for a refund decision?", options: ["High, for variety", "Low, for steady answers", "It doesn't matter", "Change it every request"], answer: 1, why: "Low for decisions, higher for creative writing. Low makes answers steadier, not truer." },
        { q: "The reply is valid JSON: { eligible: true, reason: … } for a show that went ahead. What does that tell you?", options: ["The answer is right because the JSON is valid", "Valid format and correct answer are different checks", "The schema is broken", "Temperature was too low"], answer: 1, why: "Structured output fixes the shape. You still check the content in code and test it." },
        { q: "How should teams treat prompts in production?", options: ["Edit them live when a user complains", "Like code: version control, review, and a test set run on every change", "Never change them", "Let the model write its own"], answer: 1, why: "A prompt is a program written in plain language, so test it like one." },
      ],
    },
    closing: "A prompt is a program written in plain language, so test it like one.",
  });
}

function tempLab(bench: HTMLElement) {
  const words = ["eligible", "not eligible", "possibly eligible", "entitled to a voucher", "a lucky winner"];
  const p = [0.52, 0.3, 0.12, 0.05, 0.01];
  const r = h("input#t-temp", { type: "range", min: 0, max: 1.5, step: 0.05, value: 0.2 }) as HTMLInputElement;
  const ro = h("output", {});
  const b = bars(words.map((w) => ({ label: w, colour: "--cpu" })));
  const log = h("pre.term.ai-term", { style: "min-height:150px" });
  const distinct = stat("different replies in 10", "--net");
  const rr = rng(3);
  const run = h("button.btn.primary", { type: "button" }, "Generate 10 replies");
  function upd() { const t = +r.value; ro.textContent = t.toFixed(2); const w = reweight(p, t); b.set(w, w.map((x) => `${fmt(x * 100)}%`), 1); }
  run.addEventListener("click", () => {
    const t = +r.value, picks = Array.from({ length: 10 }, () => words[sample(p, t, rr)]);
    log.textContent = picks.map((x, i) => `${String(i + 1).padStart(2)}. You are ${x}.`).join("\n");
    distinct.v.textContent = String(new Set(picks).size); sfx("pop", 0.15);
  });
  r.addEventListener("input", upd);
  bench.append(h("div.bench-grid", {},
    h("div.ai-col", {}, h("p.dim", { style: "margin:0" }, "\"Based on the policy, you are ___\""), h("label.field", { for: "t-temp" }, h("span", {}, "Temperature: ", ro), r), b.el, run, distinct.el),
    log),
    note("Example probabilities. At 0 the model nearly always takes the top word; higher values flatten the bars and give the long shots a chance."),
    takeaway("Low temperature makes answers steadier, not truer. If the top word is wrong, it's wrong every time."));
  upd();
}

function shapeLab(bench: HTMLElement) {
  const R: [string, boolean, string][] = [
    // [reply, truly eligible?, note]
    ["Yes. Your show was canceled, so you can get a full refund.", true, ""],
    ["Yes, but only if the show was canceled, which it wasn't.", false, "the reason contradicts the yes"],
    ["Absolutely! Happy to help.", true, "no yes / no at all"],
    ["sure thing", true, "no yes / no at all"],
    ['{ "eligible": false, "reason": "The show went ahead as planned." }', false, ""],
    ['{ "eligible": "maybe", "reason": "" }', false, "wrong type, empty reason"],
  ];
  let mode: "word" | "schema" = "word";
  const tbl = h("table.dtable", {});
  const ok = stat("read correctly", "--good"), bad = stat("misread or crashed", "--bad");
  function parse(s: string): string {
    if (mode === "word") { const m = s.match(/\b(yes|no)\b/i); return m ? m[1].toLowerCase() === "yes" ? "eligible" : "not eligible" : "?? no yes or no"; }
    try {
      const j = JSON.parse(s);
      if (typeof j.eligible !== "boolean") return "rejected: eligible must be true or false → retry";
      if (!j.reason) return "rejected: reason is empty → retry";
      return j.eligible ? "eligible" : "not eligible";
    } catch { return "rejected: not valid JSON → retry"; }
  }
  function upd() {
    tbl.innerHTML = "";
    tbl.append(h("tr", {}, h("th", {}, "Model reply (example)"), h("th", {}, "What the code got")));
    let g = 0, x = 0;
    R.forEach(([s, truth]) => {
      const got = parse(s);
      const right = got === (truth ? "eligible" : "not eligible") || got.startsWith("rejected");
      right ? g++ : x++;
      tbl.append(h("tr", {}, h("td", { style: "font-family:var(--mono); font-size:.8rem" }, s), h("td", { class: right ? "ai-ok" : "ai-bad" }, got)));
    });
    ok.v.textContent = String(g); bad.v.textContent = String(x);
  }
  const pick = seg("Parser", [["Look for yes / no", "word"], ["Schema + checks", "schema"]], mode, (v) => { mode = v as typeof mode; upd(); sfx("pop", 0.15); });
  bench.append(h("div.row", {}, pick), h("div", { style: "overflow-x:auto" }, tbl), h("div.stats", {}, ok.el, bad.el),
    note("With structured output, the API constrains the reply to the schema, so most of these free-text replies never happen. Rejecting and retrying is the safety net. The second reply shows why you still check the reason against the decision."),
    takeaway("Give the model a schema, then check every reply in code. A valid shape isn't a correct answer."));
  upd();
}

function regressLab(bench: HTMLElement) {
  const cases = ["Show canceled", "Show moved to a new date", "Show went ahead", "Bought 2 years ago", "Resale ticket", "Festival day pass"];
  const V: { name: string; desc: string; pass: boolean[] }[] = [
    { name: "v1", desc: "System prompt with the role and rules.", pass: [true, false, true, true, true, false] },
    { name: "v2", desc: "v1 + one line to fix the festival case: \"Always give the customer the benefit of the doubt.\"", pass: [true, true, false, false, false, true] },
    { name: "v3", desc: "v1 + two worked examples, low temperature, schema output, and a festival rule quoted from the policy.", pass: [true, true, true, true, true, true] },
  ];
  let v = 0;
  const grid = h("table.dtable", {});
  const score = stat("tests passing", "--good"), gate = stat("ship it?", "--net");
  const desc = say();
  function upd() {
    grid.innerHTML = "";
    grid.append(h("tr", {}, h("th", {}, "Test question (example)"), ...V.map((x, i) => h("th", { style: i === v ? "color:var(--text)" : "" }, x.name))));
    cases.forEach((c, k) => grid.append(h("tr", { class: "" }, h("td", {}, c), ...V.map((x, i) => h("td", { class: x.pass[k] ? "ai-ok" : "ai-bad", style: i === v ? "font-weight:700" : "opacity:.55" }, x.pass[k] ? "pass" : "fail")))));
    const n = V[v].pass.filter(Boolean).length;
    score.v.textContent = `${n} / ${cases.length}`;
    gate.v.textContent = n === cases.length ? "yes" : "blocked"; gate.v.style.color = n === cases.length ? "var(--good)" : "var(--bad)";
    desc.textContent = V[v].desc + (v === 1 ? " It fixed one case and quietly broke three others." : "");
  }
  const pick = seg("Prompt version", V.map((x, i) => [x.name, i] as [string, number]), v, (x) => { v = x; upd(); sfx(V[x].pass.every(Boolean) ? "hit" : "miss", 0.15); });
  bench.append(h("div.bench-grid", {}, h("div.ai-col", {}, pick, desc, h("div.stats", {}, score.el, gate.el)), h("div", { style: "overflow-x:auto" }, grid)),
    note("Example results. The point: you only see the breakage if you run every test on every change."),
    takeaway("Keep prompts in version control, and run a fixed test set on every change before it ships."));
  upd();
}
