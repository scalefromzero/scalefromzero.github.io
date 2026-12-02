import { aiPage } from "../kit/page";
import { h, sfx, heroCard, bars, picker, toggles, takeaway, say, rng, sample, fmt } from "../kit/widgets";

/** A01 · What a language model really does: next-word prediction, training vs inference, hallucination. */
export default function () {
  // Hero: "The cat sat on the …" with the example probabilities from the video.
  const words = ["mat", "floor", "sofa", "moon"], p = [0.41, 0.18, 0.09, 0.001];
  const b = bars(words.map((w) => ({ label: w, colour: "--cpu" })));
  b.set(p, p.map((x) => fmt(x, 3)), 0.45);
  const line = h("p", { style: "margin:0; font:600 var(--step-1) var(--mono)" }, "The cat sat on the ___");
  const r = rng(7);
  const go = h("button.btn.primary", { type: "button" }, "Let the model pick");
  go.addEventListener("click", () => { const i = sample(p, 1, r); line.textContent = `The cat sat on the ${words[i]}.`; sfx("pop", 0.2); });
  const hero = heroCard("175 billion", "dials in GPT-3 (2020). Each answer is built one predicted word at a time.", line, b.el, go,
    h("p.note", { style: "margin:0" }, "Probabilities are an example. A real model scores every token it has, tens of thousands of them."));

  aiPage({
    id: "a01",
    title: ["It's ", h("em", {}, "guessing"), " the next word. Very well."],
    lede: "Unless it's given a search tool, a chatbot answering you isn't looking anything up. It predicts the next word, then the next. Play the guessing game, see when the dials are set, and watch a fluent answer go wrong.",
    hero,
    labs: [
      { id: "guess", title: "Build an answer one word at a time", scene: "s07", colour: "cpu",
        lede: "Leo asks whether he can bring a bag. At each step the model scores possible next words and picks one. You can pick, or let it sample.",
        mount: guessLab },
      { id: "train", title: "Training once, inference every time", scene: "s08", colour: "cache",
        lede: "Training sets the dials, once, at great cost. Inference runs those fixed dials every time Leo asks. Which happens when?",
        mount: trainLab },
      { id: "wrong", title: "Fluent, detailed and wrong", scene: "s12", colour: "bad",
        lede: "The model has never seen TixRush's bag policy. Ask it anyway, then give it the facts inside the question.",
        mount: wrongLab },
    ],
    quiz: {
      lede: "If an interviewer asks what a language model is, can you answer in five parts?",
      items: [
        { q: "What is a language model trained to do?", options: ["Look up answers in a database", "Predict the next token", "Store every web page it reads", "Check facts before answering"], answer: 1, why: "It's a neural network trained on huge amounts of text to predict the next token. Everything else is built around that." },
        { q: "When are the model's dials (parameters) changed?", options: ["Every time a user asks a question", "During training, which happens once and is expensive", "Whenever the website updates", "Never, they're written by hand"], answer: 1, why: "Training adjusts the parameters. Inference runs the fixed parameters to produce an answer." },
        { q: "Leo asks about TixRush's bag policy. With no tools and no policy in the prompt, what does the model do?", options: ["Reads TixRush's website", "Says it doesn't know, every time", "Writes the most likely continuation, which may be a policy TixRush doesn't have", "Refuses to answer"], answer: 2, why: "It writes what usually comes next. If the facts weren't given, the likely answer can be fluent, detailed and wrong: a hallucination." },
        { q: "Why do chat models answer questions instead of just continuing the text?", options: ["They search the web", "Extra training on helpful conversations and human preference ratings", "A bigger context window", "A lower temperature"], answer: 1, why: "A model trained only on the next-word game continues text. Instruction examples and human ratings teach it to respond helpfully." },
        { q: "Which sentence matches the episode's mental model?", options: ["A model predicts the truest next piece of text", "A model predicts the most likely next piece of text, not the truest one", "A model is a search engine with a nicer interface", "A model remembers every conversation"], answer: 1, why: "Likely isn't the same as true. The rest of the series is about making them the same thing." },
      ],
    },
    closing: "A language model predicts the most likely next piece of text, not the truest one.",
  });
}

function guessLab(bench: HTMLElement) {
  // Each step: candidate next words with example probabilities. The "most likely" path sounds like a real policy.
  const steps: [string, number][][] = [
    [["Small", 0.38], ["Yes", 0.27], ["Bags", 0.2], ["Unfortunately", 0.15]],
    [["bags", 0.62], ["items", 0.2], ["backpacks", 0.12], ["dogs", 0.06]],
    [["are", 0.71], ["may", 0.19], ["must", 0.1]],
    [["allowed", 0.66], ["welcome", 0.2], ["banned", 0.14]],
    [["up to a certain size.", 0.48], ["at all venues.", 0.3], ["with a bag check at gate B.", 0.22]],
  ];
  const r = rng(11);
  let text: string[] = [], k = 0;
  const out = h("p", { style: "margin:0; font:600 var(--step-1)/1.4 var(--body); min-height:2.8em" });
  const q = h("p.dim", { style: "margin:0" }, "Leo: can I bring a bag to the concert?");
  const opts = h("div.row");
  const b = bars([0, 1, 2, 3].map(() => ({ label: "", colour: "--cpu" })));
  const note = say();
  const auto = h("button.btn.primary", { type: "button" }, "Let the model pick");
  const reset = h("button.btn", { type: "button" }, "Start again");
  function draw() {
    out.textContent = text.length ? text.join(" ") : "…";
    opts.innerHTML = "";
    if (k >= steps.length) { note.textContent = "Done. It sounds exactly like TixRush. But no step checked TixRush's real policy: every word was chosen because it was likely."; (auto as HTMLButtonElement).disabled = true; b.el.style.opacity = ".3"; return; }
    (auto as HTMLButtonElement).disabled = false; b.el.style.opacity = "1";
    const c = steps[k];
    const rows = b.el.children;
    [...rows].forEach((row, i) => { (row as HTMLElement).style.display = i < c.length ? "" : "none"; if (c[i]) (row.firstChild as HTMLElement).textContent = c[i][0]; });
    b.set(c.map((x) => x[1]).concat([0, 0, 0, 0]).slice(0, 4), c.map((x) => fmt(x[1], 2)).concat(["", "", "", ""]).slice(0, 4), 1);
    c.forEach(([w], i) => { const bt = h("button.btn", { type: "button" }, w); bt.addEventListener("click", () => pick(i)); opts.append(bt); });
    note.textContent = `Step ${k + 1}: the model scores every option. You can choose, or let it sample by probability.`;
  }
  function pick(i: number) { if (k >= steps.length || !steps[k][i]) return; text.push(steps[k][i][0]); k++; sfx("pop", 0.15); draw(); }
  auto.addEventListener("click", () => k < steps.length && pick(sample(steps[k].map((x) => x[1]), 1, r)));
  reset.addEventListener("click", () => { text = []; k = 0; draw(); });
  bench.append(h("div.bench-grid", {},
    h("div.ai-col", {}, q, out, opts, h("div.row", {}, auto, reset)),
    h("div.ai-col", {}, b.el, note)),
    h("p.note", { style: "margin:0" }, "Example probabilities, made up to show the idea. A real model picks tokens, not whole words, and scores tens of thousands of them at every step."),
    takeaway("Each word is chosen because it's likely after the words before it. Nothing in the loop checks whether it's true."));
  draw();
}

function trainLab(bench: HTMLElement) {
  picker(bench, {
    items: [
      { q: "The model reads books, websites and code, guesses the next word, checks the real one and nudges its numbers. When does this happen?", options: [
        { t: "Training", ok: true, why: "That's the game played during training: billions of times, once, and it's expensive." },
        { t: "Inference", ok: false, why: "Inference doesn't change any numbers." }] },
      { q: "Leo types a question and an answer appears a few seconds later. Which is this?", options: [
        { t: "Training", ok: false, why: "Nothing is learned from Leo's question." },
        { t: "Inference", ok: true, why: "His words run through the fixed dials, and the model predicts what comes next." }] },
      { q: "During inference, does the model read TixRush's website to answer Leo?", options: [
        { t: "Yes, it checks the site", ok: false, why: "It doesn't search the internet or read TixRush's site, unless the app gives it a tool to." },
        { t: "No, unless the app gives it a tool or puts the text in the question", ok: true, why: "By default it only has the fixed dials and the words it was sent." }] },
      { q: "TixRush changed its refund rules this morning. What does a model trained last year produce about them?", options: [
        { t: "The new rules", ok: false, why: "It learned about the world only up to the day its training data ended, and never saw TixRush's private policies." },
        { t: "Whatever is most likely, which may be outdated or invented", ok: true, why: "Real products put the current facts in the question instead. That's act two." }] },
      { q: "Ask a plain next-word model a question and it might just write more questions. What fixes that?", options: [
        { t: "Extra training on helpful conversations and human preference ratings", ok: true, why: "That's how chat models learn to respond like an assistant." },
        { t: "A faster GPU", ok: false, why: "Speed doesn't change what the model has learned to produce." }] },
    ],
    take: "Training sets the dials once. Inference only reads them. New facts have to arrive with the question.",
  });
}

function wrongLab(bench: HTMLElement) {
  toggles(bench, {
    intro: "Leo: can I bring a bag to the concert?",
    opts: [
      { id: "w-pol", label: "Put TixRush's bag policy in the question (fetched from TixRush's own documents)" },
      { id: "w-only", label: "Tell the model: answer only from that policy; if it isn't there, say you don't know" },
    ],
    button: "Ask the helper",
    run: (on) => {
      if (!on["w-pol"]) return { ok: false, verdict: "Confident, polite and invented. TixRush never wrote this rule.", lines: [
        "input:  Leo's question, nothing else", "", "model:  the most likely continuation of a question", "        about bags at a concert…", "",
        "reply:  \"Small bags are allowed, up to a certain size,", "         and there's a bag check at gate B.\"", "", "✗ no step looked at TixRush's real policy"] };
      return { ok: true, verdict: on["w-only"] ? "Answered from the policy, and told not to fill gaps with guesses." : "Better: the facts are in front of the model. Add the instruction so gaps aren't filled with guesses.", lines: [
        "input:  Leo's question", "        + TixRush bag policy (example):", "          \"Clear bags only, up to 30 × 30 cm. No backpacks.\"",
        on["w-only"] ? "        + \"Answer only from the policy. If it isn't covered, say you don't know.\"" : "", "",
        "reply:  \"Clear bags up to 30 × 30 cm are allowed.", "         Backpacks aren't.\"", "", "✓ every fact came from TixRush's own text"].filter((x) => x !== "") };
    },
    take: "When the model doesn't have the facts, by default it doesn't say so. Give it the facts, and tell it what to do when they're missing.",
  });
  bench.append(h("p.note", {}, "The policy text is an example; TixRush is fictional."));
}
