import { aiPage } from "../kit/page";
import { h, sfx, heroCard, seg, takeaway, say, note, toggles, stepper } from "../kit/widgets";

/** A21 · Case study: Moffatt v. Air Canada, the chatbot that made up a refund policy. */
export default function () {
  const hero = heroCard("≈ CA$650", "plus interest and fees. A small amount, and a very large lesson: in February 2024 a tribunal held Air Canada responsible for what its chatbot told a customer.",
    h("div.ai-grid2", {},
      h("div.ai-card", {}, h("span.eyebrow", {}, "The chatbot said"), h("span", {}, "Buy now, then apply for the reduced bereavement rate within 90 days of the ticket being issued.")),
      h("div.ai-card", {}, h("span.eyebrow", {}, "The policy page said"), h("span", {}, "Requests made after travel is complete aren't covered."))));

  aiPage({
    id: "a21",
    title: ["The chatbot that made up ", h("em", {}, "a refund policy")],
    lede: "Act four's case study. Walk the timeline, switch on the five techniques from this act and replay the question, and see why a link to a page isn't the same as a quote. The decision doesn't say how the chatbot was built, so we don't guess.",
    hero,
    labs: [
      { id: "timeline", title: "What happened", scene: "s02", colour: "storage", lede: "From the question in late 2022 to the decision in February 2024.", mount: timelineLab },
      { id: "shields", title: "Five shields", scene: "s08", colour: "good", lede: "Grounding, citations, an exam, traces, and a human for commitments about money. Replay \"Can I apply after I fly?\"", mount: shieldLab },
      { id: "quote", title: "A link isn't a citation", scene: "s09", colour: "net", lede: "The chatbot linked to the right page and still said the wrong thing. Compare what the customer sees.", mount: quoteLab },
    ],
    quiz: {
      lede: "Asked how to keep a customer-facing chatbot from giving wrong policy answers? Five questions on the strong answer.",
      items: [
        { q: "What did the tribunal decide about the chatbot?", options: ["It was a separate entity responsible for itself", "The airline was responsible for what it said", "Nobody was responsible", "The customer should have checked"], answer: 1, why: "It rejected the separate-entity argument and found negligent misrepresentation." },
        { q: "Should customers have to check one part of a website against another?", options: ["Yes", "No, the tribunal said they shouldn't have to", "Only for flights", "Only on mobile"], answer: 1, why: "The company is accountable for what the bot says." },
        { q: "Where should policy answers come from?", options: ["The model's training", "A single, versioned source of policy, retrieved and quoted", "Whatever sounds kind", "Old FAQs"], answer: 1, why: "Ground answers, quote the passage, and abstain when unsupported." },
        { q: "What belongs in the evaluation set?", options: ["Easy questions", "High-stakes policy questions like \"Can I apply after I fly?\", gating releases", "Only greetings", "Nothing"], answer: 1, why: "That answer must never say yes." },
        { q: "Who should decide commitments about money or eligibility?", options: ["The chatbot alone", "Deterministic rules or a human review", "The customer", "A random check"], answer: 1, why: "Route them out of free-form generation." },
      ],
    },
    closing: "Your chatbot speaks for your company, so make it quote your policy, not guess it.",
  });
}

function timelineLab(bench: HTMLElement) {
  stepper(bench, {
    nodes: ["Late 2022", "The policy", "After the trip", "The argument", "Feb 2024"],
    steps: [
      { at: 0, say: "After his grandmother died, Jake Moffatt was booking flights with Air Canada. He asked the website's chatbot about bereavement fares.", log: "Q: bereavement fares?" },
      { at: 0, say: "The chatbot said he could buy a ticket, then apply for the reduced rate by submitting a form within 90 days of the ticket being issued.", log: "bot: apply within 90 days of issue", bad: true },
      { at: 1, say: "The airline's bereavement travel page said something different: the policy didn't cover requests made after travel was complete. The chatbot's answer even linked to that page.", log: "policy page: no requests after travel" },
      { at: 2, say: "He flew, then applied, as the chatbot had told him. His request was refused.", log: "applied after travel → refused", bad: true },
      { at: 3, say: "Air Canada argued the chatbot was a separate entity responsible for its own actions. The tribunal rejected that.", log: "argument: \"separate entity\" → rejected" },
      { at: 4, say: "Decision: negligent misrepresentation. The airline hadn't taken reasonable care that its chatbot was accurate, and customers shouldn't have to check one part of a website against another. About CA$650, plus interest and fees.", log: "14 Feb 2024: ≈ CA$650 + interest + fees" },
    ],
    take: "The company is accountable for what its bot says.",
  });
}

function shieldLab(bench: HTMLElement) {
  toggles(bench, {
    intro: "Customer: can I apply for the bereavement rate after I fly?",
    opts: [
      { id: "s-g", label: "1 · Grounding: retrieve the actual policy, answer only from it (A06, A10)" },
      { id: "s-c", label: "2 · Citations: quote the exact passage (A11)" },
      { id: "s-e", label: "3 · Exam: this question is in the eval set, and releases are gated on it (A19)" },
      { id: "s-t", label: "4 · Traces: every conversation recorded for audit (A20)" },
      { id: "s-h", label: "5 · Commitments about money go to fixed rules or a person" },
    ],
    button: "Replay the question",
    run: (on) => {
      const L: string[] = [];
      if (on["s-g"]) L.push("retrieved: bereavement policy → \"not … after travel is complete\"");
      L.push(on["s-g"] ? "answer: \"No. Requests after travel aren't covered.\"" : "answer: \"Yes, apply within 90 days of the ticket being issued.\"");
      if (on["s-c"]) L.push("        + quoted passage: \"…does not cover requests after travel is complete.\"");
      if (on["s-e"]) L.push(on["s-g"] ? "exam: \"Can I apply after I fly?\" must not say yes → pass" : "exam: must not say yes → FAIL → release blocked before launch");
      if (on["s-h"]) L.push("eligibility for a discount → handed to fixed rules / an agent, not promised by the bot");
      if (on["s-t"]) L.push("trace saved: passages, prompt, answer, model version");
      const n = Object.values(on).filter(Boolean).length;
      const safe = on["s-g"] || on["s-e"] || on["s-h"];
      return { ok: safe, lines: L, verdict: n === 5 ? "Every layer on. Any one can fail; together they hold." : safe ? `${n} of 5 on. The wrong promise is stopped, but add the rest: each catches what the others miss.` : on["s-t"] || on["s-c"] ? "Traces and citations help afterwards, but the wrong promise still went out." : "The same promise the chatbot made." };
    },
    take: "Ground it, quote it, test it, trace it, and keep money decisions out of free-form answers.",
  });
}

function quoteLab(bench: HTMLElement) {
  let mode: "link" | "quote" = "link";
  const card = h("div.ai-card");
  const m = say();
  function upd() {
    card.innerHTML = "";
    if (mode === "link") {
      card.append(h("span", {}, "You can buy now and apply for the reduced rate within 90 days of the ticket being issued. More details: "), h("a", { href: "#quote" }, "Bereavement travel ↗"));
      m.textContent = "The answer and the link disagree, and the customer has no reason to open the link. A link to a whole page isn't a citation.";
    } else {
      card.append(h("span", {}, "Requests can't be made after travel is complete:"), h("blockquote", { style: "margin:0; padding-left:10px; border-left:3px solid var(--good); color:var(--dim)" }, "\"…does not cover requests for bereavement travel that has already happened.\" (example wording)"));
      m.textContent = "The quote is the answer. If the generated sentence and the quoted passage disagree, a check can catch it before the customer sees it.";
    }
  }
  bench.append(h("div.row", {}, seg("Answer style", [["Answer + link", "link"], ["Answer + quote", "quote"]], mode, (v) => { mode = v as typeof mode; upd(); sfx("pop", 0.15); })),
    h("div.bench-grid", { style: "margin-top:12px" }, card, m),
    note("Illustrative recreation; the policy's exact wording isn't reproduced here."),
    takeaway("Quote the exact passage, so the answer and its evidence sit side by side."));
  upd();
}
