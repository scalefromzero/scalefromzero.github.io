import { aiPage } from "../kit/page";
import { h, heroCard, picker, toggles, sliders, fmt } from "../kit/widgets";

/** A06 · Why the model doesn't know your data: prompt, fine-tune or retrieve. */
export default function () {
  const hero = heroCard("400 articles", "TixRush's help center (example). The model has never read one of them. Three ways to fix that, and only one fits facts that change.",
    h("div.ai-nodes", {}, h("div.node", {}, "Put it all in the prompt"), h("div.node", {}, "Fine-tune"), h("div.node.on", {}, "Retrieve, then answer")));

  aiPage({
    id: "a06",
    title: ["The AI doesn't know ", h("em", {}, "your refund policy")],
    lede: "Act two starts here. Pick the right way to give a model knowledge it wasn't trained on, watch the prompt-stuffing bill grow with every article, and break a tiny retrieval system with an old document.",
    hero,
    labs: [
      { id: "options", title: "Prompt, fine-tune or retrieve?", scene: "s07", colour: "storage", lede: "Three ways to give a model knowledge. Each scenario has a best fit.", mount: optionsLab },
      { id: "stuff", title: "Paste it all in, every time", scene: "s05", colour: "cpu", lede: "Stuffing every article into each question works for a few. Grow the help center and watch tokens per question.", mount: stuffLab },
      { id: "rag", title: "A tiny retrieval system", scene: "s11", colour: "ram", lede: "Leo: my show was moved to another date, can I get my money back? Retrieval finds three passages. Now leave an old copy of the policy in the store.", mount: ragLab },
    ],
    quiz: {
      lede: "How do you make a model answer from company data? Five questions on the strong answer.",
      items: [
        { q: "What's the standard pattern?", options: ["Fine-tune on every document", "Retrieval augmented generation: retrieve passages, put them in the prompt", "A bigger model", "Higher temperature"], answer: 1, why: "Index the documents, retrieve the top passages for each query, and answer only from them, with citations." },
        { q: "What is fine-tuning good for?", options: ["Facts that change weekly", "Style and format", "Live seat availability", "Security"], answer: 1, why: "It's a poor way to store facts: slow to update, and the model can still blend them up." },
        { q: "Why not paste all 400 articles into every question?", options: ["It's against the rules", "It gets slow and expensive, and long inputs are used less reliably", "The model refuses", "It works perfectly"], answer: 1, why: "Cost and waiting grow with every article, and the middle of long inputs gets lost." },
        { q: "Name the two key risks of retrieval.", options: ["Poor retrieval and stale documents", "Too many GPUs and too few users", "Low temperature and short prompts", "None"], answer: 0, why: "If the right passage isn't found, or an old one is, the answer is wrong however good the model." },
        { q: "What should the prompt tell the model to do when the passages don't contain the answer?", options: ["Guess", "Say it doesn't know", "Use its training data", "Ask another model"], answer: 1, why: "Answer only from the passages, cite them, and abstain when they don't support an answer." },
      ],
    },
    closing: "Don't teach the model your facts. Hand it the right page, every time.",
  });
}

function optionsLab(bench: HTMLElement) {
  const O = ["Put it in the prompt", "Fine-tune", "Retrieve the right passages"];
  const it = (q: string, right: number, why: string, wrong: string) => ({ q, options: O.map((t, i) => ({ t, ok: i === right, why: i === right ? why : wrong })) });
  picker(bench, {
    items: [
      it("TixRush's refund policy changed on Monday and will change again.", 2, "Update the document, and the next answer uses it. No retraining.", "Facts that change need a source you can update in seconds."),
      it("The helper should always answer in TixRush's friendly, short house style.", 1, "Style and format are what fine-tuning is good at.", "That's about how to sound, not what's true."),
      it("A one-page FAQ for a single small event.", 0, "A page or two fits easily; simple is fine.", "With so little text, the simplest option works."),
      it("Four hundred help articles, and fans ask about any of them.", 2, "Search for the handful of passages most likely to hold the answer, and send only those.", "That's too much to paste in every time, and too much changing data to train in."),
      it("Leo asks which seats are left right now.", 2, "Close, but live data like this is better fetched with a tool (A12). Of these three, retrieval is the only one that can be current.", "Neither a prompt written this morning nor a model trained last month knows what sold an hour ago."),
    ],
    take: "Fine-tuning changes how a model sounds. Retrieval changes what it knows, this second.",
  });
}

function stuffLab(bench: HTMLElement) {
  sliders(bench, {
    inputs: [
      { id: "s-n", label: "Help articles", min: 5, max: 1000, step: 5, value: 400, fmt: (v) => fmt(v) },
      { id: "s-t", label: "Tokens per article", min: 100, max: 1500, step: 50, value: 400, fmt: (v) => fmt(v) },
      { id: "s-q", label: "Questions a day", min: 1000, max: 500000, step: 1000, value: 50000, fmt: (v) => fmt(v) },
    ],
    stats: [["tokens per question, stuffing", "--bad"], ["tokens per question, retrieval", "--good"]],
    bars: [{ label: "paste everything", colour: "--bad" }, { label: "retrieve 3 passages", colour: "--good" }],
    compute: (v) => {
      const stuff = v["s-n"] * v["s-t"] + 500, rag = 3 * 300 + 500;
      return { stats: [fmt(stuff), fmt(rag)], bars: [stuff * v["s-q"], rag * v["s-q"]], barLabels: [`${fmt((stuff * v["s-q"]) / 1e6)} M / day`, `${fmt((rag * v["s-q"]) / 1e6)} M / day`],
        say: stuff > 128000 ? "It no longer fits in a typical context window at all." : `Stuffing sends ${fmt(stuff / rag, 0)}× more tokens per question.` };
    },
    note: "Example sizes: 500 tokens for the question and instructions; retrieval sends three passages of about 300 tokens. Every input token costs money and adds waiting.",
    take: "Stuffing grows with your documents. Retrieval stays the same size, however many articles you add.",
  });
}

function ragLab(bench: HTMLElement) {
  toggles(bench, {
    intro: "Question: \"My show was moved to another date, can I get my money back?\"",
    opts: [
      { id: "r-old", label: "An old copy of the refund policy is still in the store" },
      { id: "r-only", label: "Prompt says: answer only from these passages, cite them, say you don't know if they don't cover it", on: true },
    ],
    button: "Retrieve and answer",
    run: (on) => {
      const top = on["r-old"]
        ? ["[1] Refund policy (2023 copy) §4: \"Moved shows: no refunds; tickets stay valid.\"", "[2] Refund policy §2: \"Rescheduled events: full refund within 30 days.\"", "[3] How refunds are paid"]
        : ["[1] Refund policy §2: \"Rescheduled events: full refund within 30 days.\"", "[2] Rescheduled events: what happens to your ticket", "[3] How refunds are paid"];
      const lines = ["search → top 3 passages:", ...top.map((x) => "  " + x), ""];
      if (on["r-old"]) return { ok: false, lines: [...lines, on["r-only"] ? "answer: \"There are conflicting rules [1][2]…\" or picks [1]: \"No refund.\"" : "answer: \"Sorry, moved shows can't be refunded.\"", "", "✗ retrieval found a stale document; the model followed it"], verdict: "Retrieval worked, the data didn't. Keep one current source of truth." };
      return { ok: on["r-only"], lines: [...lines, "answer: \"Yes. If your show was moved, you can get a full", "         refund within 30 days of the new date [1].\"", "", on["r-only"] ? "✓ every claim is cited to a passage" : "~ right this time, but nothing stops a guess when passages miss"], verdict: on["r-only"] ? "Grounded and cited." : "Correct, but the prompt doesn't tell it what to do when the passages fall short." };
    },
    take: "Retrieval is only as good as what it finds. Poor search and stale documents are the two big risks.",
  });
  bench.append(h("p.note", {}, "Policy text and section numbers are examples; TixRush is fictional."));
}
