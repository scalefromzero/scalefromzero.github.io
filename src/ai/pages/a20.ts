import { aiPage } from "../kit/page";
import { h, sfx, heroCard, stat, takeaway, say, note, sliders, picker } from "../kit/widgets";

/** A20 · Tracing one AI request: traces and spans, dashboards and alerts, redaction. */
const SPANS: { name: string; ms: number; start: number; colour: string; detail: string[] }[] = [
  { name: "retrieval", ms: 120, start: 0, colour: "--storage", detail: ["query: \"Saturday upgrade price\"", "top passage: upgrades page, indexed last month", "  \"Upgrade to the front block: $30\"", "score 0.81"] },
  { name: "model call", ms: 1800, start: 130, colour: "--cpu", detail: ["model: example-model-v3", "input 2,100 tokens · output 64 tokens", "time to first token 0.4 s", "prompt included: \"Upgrade … $30\"", "reply: \"The Saturday upgrade is $30.\""] },
  { name: "tool: get_price", ms: 40, start: 1940, colour: "--net", detail: ["not called: the model answered from the passage"] },
];

export default function () {
  const hero = heroCard("$30 vs $45", "Ask TixRush quoted $30 for Maya's upgrade. Checkout said $45. Support can see the question and the answer. That's all. Was it the model, the page, or a tool?",
    h("div.ai-nodes", {}, h("div.node", {}, "retrieval 120 ms"), h("div.node", {}, "model 1.8 s"), h("div.node", {}, "tool 40 ms")),
    h("p.note", { style: "margin:0" }, "Example spans and timings."));

  aiPage({
    id: "a20",
    title: ["What was your AI thinking? ", h("em", {}, "Follow one request.")],
    lede: "A trace follows one request from start to finish; each step is a span. Open Maya's trace and find the cause, set the alerts that would have fired, and keep personal details out of the logs.",
    hero,
    labs: [
      { id: "trace", title: "Open the trace", scene: "s11", colour: "net", lede: "Click each span. Which one explains the $30?", mount: traceLab },
      { id: "alerts", title: "Dashboards and alerts", scene: "s09", colour: "storage", lede: "Add it all up, per feature and per model. Move today's numbers and see which alerts fire.", mount: alertLab },
      { id: "redact", title: "Keep personal details out", scene: "s12", colour: "bad", lede: "Traces record prompts and answers, which means they record what fans type. Redact before you store.", mount: redactLab },
    ],
    quiz: {
      lede: "Asked how you'd monitor an LLM application? Five questions on the strong answer.",
      items: [
        { q: "What's a span?", options: ["A whole conversation", "One step inside a trace: retrieval, a model call, a tool call", "A log file", "A dashboard"], answer: 1, why: "A trace follows one request; spans record each step's timing and details." },
        { q: "What should a model-call span record?", options: ["Only latency", "Inputs, outputs, model and version, tokens, cost, latency and time to first token", "Nothing personal, so nothing at all", "The user's password"], answer: 1, why: "Enough to replay exactly what the model was given and what it did." },
        { q: "Maya's trace shows the model repeated $30 from a month-old page. What's the fix?", options: ["A new model", "Re-index the price page, and add a test question about upgrade prices", "A higher temperature", "Delete the trace"], answer: 1, why: "The model was faithful. The data was stale." },
        { q: "What should alerts watch?", options: ["Only uptime", "Cost per request, latency percentiles, error and refusal rates", "Number of employees", "Model size"], answer: 1, why: "Alerts fire when something moves: cost jumps, time to first token climbs, tool errors rise." },
        { q: "What happens to user feedback?", options: ["It's ignored", "Attached to the trace, and failures go into the evaluation set", "Emailed to the model", "Deleted"], answer: 1, why: "A thumbs-down points straight at the request that caused it." },
      ],
    },
    closing: "Record every step of every AI request, so a bad answer becomes a fix, not a mystery.",
  });
}

function traceLab(bench: HTMLElement) {
  const total = 1980;
  const lanes = h("div.ai-col");
  const detail = h("pre.term.ai-term", { style: "min-height:150px" }, "Click a span.");
  SPANS.forEach((s, i) => {
    const b = h("button.btn", { type: "button", style: `display:block; width:100%; text-align:left; position:relative; padding:10px` },
      h("span", {}, `${s.name} · ${s.ms >= 1000 ? (s.ms / 1000).toFixed(1) + " s" : s.ms + " ms"}`),
      h("div", { style: `margin-top:6px; height:8px; border-radius:4px; background:var(${s.colour}); margin-left:${(s.start / total) * 100}%; width:${Math.max(2, (s.ms / total) * 100)}%` }));
    b.addEventListener("click", () => { detail.textContent = `span: ${s.name}\n` + s.detail.join("\n"); sfx("tick", 0.15); });
    lanes.append(b); void i;
  });
  bench.append(h("div.bench-grid", {}, h("div.ai-col", {}, h("span.eyebrow", {}, "Trace: Maya, \"how much is the Saturday upgrade?\""), lanes), detail));
  const q = h("div", { style: "margin-top:12px" });
  bench.append(q);
  picker(q, {
    items: [{ q: "Where did $30 come from?", options: [
      { t: "The model invented it", ok: false, why: "The model-call span shows $30 was in its prompt. It repeated it faithfully." },
      { t: "Retrieval returned last month's upgrades page", ok: true, why: "The fix isn't a new model. Re-index the price page, and add a test question about upgrade prices." },
      { t: "The price tool returned the wrong value", ok: false, why: "The tool span shows it was never called." }] }],
    take: "With a trace, \"the AI was wrong\" becomes \"this span, this input\": a fix, not a mystery.",
  });
}

function alertLab(bench: HTMLElement) {
  sliders(bench, {
    inputs: [
      { id: "a-cost", label: "Cost per question today", min: 0.1, max: 2, step: 0.05, value: 0.3, fmt: (v) => `${v.toFixed(2)}¢` },
      { id: "a-ttft", label: "Time to first token, p95", min: 0.2, max: 4, step: 0.1, value: 0.8, fmt: (v) => `${v.toFixed(1)} s` },
      { id: "a-err", label: "Tool error rate", min: 0, max: 10, step: 0.5, value: 0.5, fmt: (v) => `${v}%` },
      { id: "a-down", label: "Thumbs-down rate", min: 0, max: 20, step: 0.5, value: 3, fmt: (v) => `${v}%` },
    ],
    stats: [["alerts firing", "--bad"], ["status", "--good"]],
    compute: (v) => {
      const fired: string[] = [];
      if (v["a-cost"] > 0.5) fired.push("cost per question jumped (> 0.5¢)");
      if (v["a-ttft"] > 1.5) fired.push("time to first token p95 > 1.5 s");
      if (v["a-err"] > 2) fired.push("tool errors > 2%");
      if (v["a-down"] > 8) fired.push("thumbs-down > 8%");
      return { stats: [String(fired.length), fired.length ? "investigate" : "normal"], say: fired.length ? "Firing: " + fired.join("; ") + ". Each alert links to example traces." : "Everything inside its normal range." };
    },
    note: "Example thresholds. Real ones come from your own normal range, per feature and per model.",
    take: "Watch cost, latency, errors and feedback, and alert when they move.",
  });
}

function redactLab(bench: HTMLElement) {
  const raw = "Maya Patel (maya.patel@example.com, +44 7700 900123) asked: can I upgrade booking TX-48213 for Saturday?";
  const red = raw.replace(/[\w.]+@[\w.]+/g, "[email]").replace(/\+?\d[\d ]{8,}\d/g, "[phone]").replace(/Maya Patel/g, "[name]");
  let on = false;
  const out = h("pre.term.ai-term", { style: "min-height:90px" });
  const s = stat("retention", "--net");
  const b = h("button.btn.primary", { type: "button" }, "Redact before storing");
  const upd = () => { out.textContent = on ? red : raw; b.textContent = on ? "Show what would be stored without it" : "Redact before storing"; s.v.textContent = on ? "30 days" : "forever"; s.v.style.color = `var(${on ? "--good" : "--bad"})`; };
  b.addEventListener("click", () => { on = !on; upd(); sfx("pop", 0.15); });
  bench.append(h("div.ai-col", {}, out, h("div.row", {}, b), s.el, say("The booking reference stays: support needs it to find the request. The name, email and phone don't.")),
    note("Example details (a reserved test phone number and example.com address). Retention period is an example; minimize and limit storage, as data-protection law expects."),
    takeaway("Redact personal data before it's stored, and set retention limits."));
  upd();
}
