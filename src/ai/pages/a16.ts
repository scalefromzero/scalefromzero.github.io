import { aiPage } from "../kit/page";
import { h, heroCard, picker, toggles, sliders, fmt, bars } from "../kit/widgets";

/** A16 · Multi-agent systems: orchestrator and workers, briefs, and when to split. */
export default function () {
  const b = bars([{ label: "chat", colour: "--net" }, { label: "one agent", colour: "--storage" }, { label: "multi-agent", colour: "--bad" }]);
  b.set([1, 4, 15], ["1×", "≈ 4×", "≈ 15×"], 15);
  const hero = heroCard("+90.2%", "Anthropic's multi-agent research system beat a single agent by 90.2% on its internal research eval (2025), and used about 15 times the tokens of a chat.", b.el);

  aiPage({
    id: "a16",
    title: ["When one AI agent ", h("em", {}, "isn't enough")],
    lede: "Ten friends, one Saturday night: seats together, a hotel near the venue, an evening plan, under $200 each. Run the jobs in parallel, write a brief a sub-agent can't misread, and decide when splitting is worth the tokens.",
    hero,
    labs: [
      { id: "parallel", title: "One long loop, or three at once?", scene: "s09", colour: "ram", lede: "The seat, hotel and travel searches don't depend on each other. Run them in sequence, or in parallel, and pay for it in tokens.", mount: parLab },
      { id: "brief", title: "Write the brief", scene: "s08", colour: "storage", lede: "A sub-agent only sees what the orchestrator tells it. Leave something out and see what comes back.", mount: briefLab },
      { id: "split", title: "Split, or not?", scene: "s13", colour: "net", lede: "Multi-agent works best for independent, breadth-first work. Decide for each task.", mount: splitLab },
    ],
    quiz: {
      lede: "Asked when to use multiple agents? Five questions on the strong answer.",
      items: [
        { q: "What's the default?", options: ["Many agents", "A single agent or a deterministic workflow", "One agent per tool", "No agents"], answer: 1, why: "Split only when the task's parts are independent and benefit from parallelism or separate contexts." },
        { q: "What does the orchestrator do?", options: ["Runs every tool itself", "Plans, writes briefs for sub-agents, and merges and checks their results", "Only answers the user", "Stores memory"], answer: 1, why: "A lead agent with helpers, each with one clear job and only the tools it needs." },
        { q: "Why must briefs be complete?", options: ["To use more tokens", "A sub-agent doesn't see the whole conversation, only its brief", "For logging", "They don't"], answer: 1, why: "Ten people, Saturday, seats together, under $200 each: everything it needs, in a structured brief." },
        { q: "What's the cost?", options: ["None", "Several times the tokens, about 15× a chat in Anthropic's system", "Fewer tokens", "Only latency"], answer: 1, why: "Set budgets, and trace every agent for debugging." },
        { q: "Where are results checked?", options: ["Each sub-agent trusts itself", "In one place: the orchestrator merges and validates them", "By the user", "Nowhere"], answer: 1, why: "Do the seats and the hotel work for the same night?" },
      ],
    },
    closing: "Split the work across agents only when the parts are independent, and pay for it with tokens and tracing.",
  });
}

function parLab(bench: HTMLElement) {
  sliders(bench, {
    inputs: [
      { id: "p-s", label: "Seat search", min: 10, max: 120, step: 5, value: 40, fmt: (v) => `${v} s` },
      { id: "p-h", label: "Hotel search", min: 10, max: 120, step: 5, value: 60, fmt: (v) => `${v} s` },
      { id: "p-t", label: "Travel plan", min: 10, max: 120, step: 5, value: 35, fmt: (v) => `${v} s` },
    ],
    stats: [["one agent, one long loop", "--storage"], ["orchestrator + 3 sub-agents", "--good"]],
    bars: [{ label: "time, one agent", colour: "--storage" }, { label: "time, parallel", colour: "--good" }, { label: "tokens, one agent", colour: "--net" }, { label: "tokens, multi-agent", colour: "--bad" }],
    compute: (v) => {
      const seq = v["p-s"] + v["p-h"] + v["p-t"], par = Math.max(v["p-s"], v["p-h"], v["p-t"]) + 15; // + planning and merging (example)
      return { stats: [`${seq} s`, `${par} s`], bars: [seq, par, 4, 15], barLabels: [`${seq} s`, `${par} s`, "≈ 4×", "≈ 15×"], max: Math.max(seq, 15),
        say: `Parallel is ${fmt(seq / par, 1)}× faster here, and uses several times the tokens.` };
    },
    note: "Example durations; 15 s for planning and merging. Token multiples (≈ 4× and ≈ 15× a chat) are from Anthropic's 2025 write-up. Bars mix seconds and token multiples, so compare within each pair.",
    take: "Parallel saves time only when the jobs are independent, and it always costs tokens.",
  });
}

function briefLab(bench: HTMLElement) {
  toggles(bench, {
    intro: "Orchestrator → seat agent. Tick what the brief includes.",
    opts: [
      { id: "b-n", label: "10 people", on: true },
      { id: "b-day", label: "Saturday's show" },
      { id: "b-tog", label: "Seats together" },
      { id: "b-bud", label: "Under $200 each (with the hotel's share)" },
      { id: "b-fmt", label: "Return up to 3 options as JSON: block, price, seat numbers" },
    ],
    button: "Send the brief",
    run: (on) => {
      const L = ["seat agent searches…"];
      const miss: string[] = [];
      if (!on["b-day"]) miss.push("✗ searched Friday and Sunday too; returned a Friday block");
      if (!on["b-tog"]) miss.push("✗ 10 seats spread across three rows");
      if (!on["b-bud"]) miss.push("✗ best view in the house: $180 a seat, leaving $20 for the hotel");
      if (!on["b-fmt"]) miss.push("~ a paragraph of prose the orchestrator has to parse");
      if (!on["b-n"]) miss.push("✗ found 2 seats");
      const ok = miss.length === 0;
      return { ok, lines: ok ? [...L, "→ 3 options: blocks of 10 together on Saturday,", "   $62–$78 a seat, as JSON", "orchestrator merges with the hotel and travel results ✓"] : [...L, ...miss], verdict: ok ? "A complete, structured brief: results the orchestrator can merge." : `The sub-agent did exactly what it was told. ${miss.length} gap${miss.length > 1 ? "s" : ""} in the brief.` };
    },
    take: "A sub-agent only knows its brief. Make it complete and ask for a structured answer.",
  });
}

function splitLab(bench: HTMLElement) {
  const O = ["One agent (or a workflow)", "Orchestrator + sub-agents"];
  const it = (q: string, right: number, why: string) => ({ q, options: O.map((t, i) => ({ t, ok: i === right, why: i === right ? why : "" })) });
  picker(bench, {
    items: [
      it("Seats, a hotel and a travel plan for ten friends.", 1, "Three independent searches, each with its own tools. Run them in parallel, then merge."),
      it("Swap one fan's tickets from Friday to Saturday.", 0, "Each step depends on the last. One agent loop (A13)."),
      it("Research ten venues' accessibility policies for a report.", 1, "Breadth-first, independent directions: the kind of task multi-agent research suits."),
      it("Write one email to a fan about their refund.", 0, "Small and single-threaded. A second agent just adds tokens."),
      it("Fix a bug that touches three files that call each other.", 0, "Tightly coupled work with many dependencies. Separate agents would step on each other."),
    ],
    take: "Independent parts: split. Dependent steps: one loop.",
  });
}
