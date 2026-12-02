import { aiPage } from "../kit/page";
import { h, sfx, heroCard, seg, stat, takeaway, say, note, sliders, fmt } from "../kit/widgets";

/** A19 · Evaluating AI systems: the exam, the judge, the gate. */
export default function () {
  const hero = heroCard("96% → 71%", "Refund correctness after a \"friendlier\" prompt (example). Five spot checks looked great. Two hundred exam questions would have caught it before it shipped.",
    h("div.stats", {}, h("div.stat", {}, h("span.v", { style: "color:var(--good)" }, "tone ↑"), h("span.k", {}, "friendlier answers")), h("div.stat", {}, h("span.v", { style: "color:var(--bad)" }, "refunds ↓"), h("span.k", {}, "\"I'm sure that'll be fine\""))));

  aiPage({
    id: "a19",
    title: ["How do you test something that ", h("em", {}, "never gives the same answer?")],
    lede: "You can't test an AI like a calculator. Run a change through a two-hundred-question exam and a release gate, catch a judge model favouring whichever answer it reads first, and see what 99% means at sale-day volume.",
    hero,
    labs: [
      { id: "gate", title: "The release gate", scene: "s11", colour: "good", lede: "The developer opens the friendlier prompt. The pipeline runs all two hundred questions. Set the bar, and decide what ships.", mount: gateLab },
      { id: "judge", title: "The judge reads A first", scene: "s10", colour: "cache", lede: "An LLM judge compares two answers. Swap their order and see if its verdict holds.", mount: judgeLab },
      { id: "ninety9", title: "What 99% really means", scene: "s13", colour: "bad", lede: "99% correct sounds finished. Multiply the other 1% by real traffic.", mount: n99Lab },
    ],
    quiz: {
      lede: "Asked how you'd evaluate an LLM system? Five questions on the strong answer.",
      items: [
        { q: "Where does the evaluation set come from?", options: ["Made-up easy questions", "Real traffic, with expected facts and the tricky edge cases, versioned", "The model itself", "Five spot checks"], answer: 1, why: "A few hundred real questions, and for each, what a good answer must contain." },
        { q: "What do you score?", options: ["Only tone", "Correctness, groundedness, safety, format and tool use; retrieval separately", "Length", "Speed only"], answer: 1, why: "An answer can sound great and be wrong. Score what matters." },
        { q: "What grades first?", options: ["An LLM judge", "Deterministic checks: valid JSON, real citations, required words", "The CEO", "Users"], answer: 1, why: "Fast and exact. Use a judge model only for the fuzzy parts." },
        { q: "How do you keep an LLM judge honest?", options: ["Trust it", "Calibrate against human labels and randomize answer order", "Use a bigger judge", "Ask it twice in the same order"], answer: 1, why: "Judges can favor the first answer, longer answers, and answers like their own." },
        { q: "When does the evaluation run?", options: ["Once, before launch", "In CI, as a regression gate on every prompt, model and data change; plus online feedback after", "Monthly", "When users complain"], answer: 1, why: "Never ship a change that fails it." },
      ],
    },
    closing: "You can't test an AI like a calculator, so give it an exam, and never ship a change that fails it.",
  });
}

function gateLab(bench: HTMLElement) {
  const V = { old: { name: "Current prompt", tone: 72, refund: 96 }, friendly: { name: "Friendlier prompt", tone: 91, refund: 71 }, fixed: { name: "Friendlier + \"warmth never overrides policy\"", tone: 89, refund: 97 } } as const;
  type K = keyof typeof V;
  let v: K = "friendly";
  const bar = h("input#g-bar", { type: "range", min: 80, max: 99, step: 1, value: 95 }) as HTMLInputElement;
  const bo = h("output", {});
  const t = stat("tone score", "--cache"), r = stat("refund correctness", "--good"), g = stat("gate", "--net");
  const m = say();
  function upd() {
    const B = +bar.value; bo.textContent = `${B}%`;
    const x = V[v]; t.v.textContent = `${x.tone}%`; r.v.textContent = `${x.refund}%`;
    const pass = x.refund >= B && x.tone >= 70;
    g.v.textContent = pass ? "pass → ship" : "blocked"; g.v.style.color = `var(${pass ? "--good" : "--bad"})`;
    r.v.style.color = `var(${x.refund >= B ? "--good" : "--bad"})`;
    m.textContent = v === "friendly" ? `Tone up, but refund correctness fell to 71%. ${pass ? "Your bar is too low to catch it." : "The gate shows the failing refund questions."}` : v === "fixed" ? "One added line, and both scores pass." : "The version in production today.";
  }
  bar.addEventListener("input", upd);
  bench.append(h("div.bench-grid", {},
    h("div.ai-col", {}, seg("Prompt", (Object.keys(V) as K[]).map((k) => [V[k].name, k] as [string, K]), v, (x) => { v = x; upd(); sfx(V[x].refund >= +bar.value ? "hit" : "miss", 0.15); }),
      h("label.field", { for: "g-bar" }, h("span", {}, "Minimum refund correctness to ship: ", bo), bar)),
    h("div.ai-col", {}, h("div.stats", {}, t.el, r.el, g.el), m)),
    note("Example scores from the video's story, over 200 exam questions."),
    takeaway("Run the whole exam on every change, and let the gate say no."));
  upd();
}

function judgeLab(bench: HTMLElement) {
  let order: "ab" | "ba" | "both" = "ab";
  const out = h("pre.term.ai-term", { style: "min-height:150px" });
  const m = say();
  const A = "A: \"Festival passes can't be refunded after the line-up is announced [§2].\"";
  const B = "B: \"Great question! Refund rules can vary, so it's always worth checking, and I'm sure we can help you find the best option for your situation.\"";
  function upd() {
    if (order === "ab") { out.textContent = `shown first: ${A}\nshown second: ${B}\n\njudge: first answer is better`; m.textContent = "Looks fine. But was it the content, or the position?"; }
    else if (order === "ba") { out.textContent = `shown first: ${B}\nshown second: ${A}\n\njudge: first answer is better`; m.textContent = "Same two answers, swapped, and the verdict flipped to the vague one. That's position bias."; }
    else { out.textContent = "run 1 (A first): A\nrun 2 (B first): B\n\n→ inconsistent: no reliable winner, flag for a human\n→ calibrate the judge against human grades"; m.textContent = "Shuffle the order and run both ways. Only count verdicts that survive the swap."; }
  }
  bench.append(h("div.row", {}, seg("Order", [["A shown first", "ab"], ["B shown first", "ba"], ["Both, compared", "both"]], order, (v) => { order = v as typeof order; upd(); sfx("pop", 0.15); })),
    h("div.bench-grid", { style: "margin-top:12px" }, out, h("div.ai-col", {}, m, note("Illustrative judge behavior. Strong judges agree with human preferences over 80% of the time (Zheng et al., 2023), but can favor the first answer, longer answers, and answers like their own."))),
    takeaway("A judge model is useful, not neutral. Shuffle, run both ways, and check it against humans."));
  upd();
}

function n99Lab(bench: HTMLElement) {
  sliders(bench, {
    inputs: [
      { id: "n-acc", label: "Accuracy on the exam", min: 90, max: 99.9, step: 0.1, value: 99, fmt: (v) => `${v.toFixed(1)}%` },
      { id: "n-q", label: "Questions on sale day", min: 10000, max: 400000, step: 10000, value: 400000, fmt: (v) => fmt(v) },
    ],
    stats: [["wrong answers that day", "--bad"], ["1 in …", "--storage"]],
    compute: (v) => {
      const wrong = v["n-q"] * (1 - v["n-acc"] / 100);
      return { stats: [fmt(wrong), fmt(100 / (100 - v["n-acc"]))], say: `${fmt(wrong)} fans get a wrong answer. Which questions they are matters more than the average: a wrong refund rule costs more than a wrong parking tip.` };
    },
    note: "400,000 questions is the series' sale-day example.",
    take: "99% means 1 in 100 wrong. So weight the exam towards the questions where wrong is expensive.",
  });
}
