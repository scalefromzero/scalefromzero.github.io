import { aiPage } from "../kit/page";
import { h, sfx, heroCard, seg, note, toggles, stepper } from "../kit/widgets";

/** A12 · Tool calling: the model asks, your code checks and runs. */
export default function () {
  const out = h("div.stats", {},
    h("div.stat", {}, h("span.v", { style: "color:var(--bad)" }, "47,398"), h("span.k", {}, "model's guess (example)")),
    h("div.stat", {}, h("span.v", { style: "color:var(--good)" }, "47,508"), h("span.k", {}, "calculator: 1,284 × 37")));
  const hero = heroCard("1,284 × 37", "A model writes digits as tokens, one likely piece at a time, so long sums can go wrong. A calculator never does. So let the model ask for one.", out);

  aiPage({
    id: "a12",
    title: ["The AI can't do math, so it ", h("em", {}, "asks a calculator")],
    lede: "Leo asks how much two seats in row A cost, with fees. The model's number is wrong twice: stale prices, bad sums. Give it tools, follow one tool call through your code's checks, and decide which tools need a person's yes.",
    hero,
    labs: [
      { id: "price", title: "Guess, or look it up?", scene: "s02", colour: "cpu", lede: "Prices change minute by minute on sale day. Switch the tools on and see where each number comes from.", mount: priceLab },
      { id: "call", title: "One tool call, checked by your code", scene: "s08", colour: "net", lede: "The model replies with a structured request, not a sentence. Pick a request and walk it through the checks.", mount: callLab },
      { id: "write", title: "Reading is safe. Writing needs a yes.", scene: "s14", colour: "bad", lede: "The model asks to hold 200 seats. Which guard rails stop it?", mount: writeLab },
    ],
    quiz: {
      lede: "Asked how a model uses tools? Five questions on the strong answer.",
      items: [
        { q: "What does the app send along with the question?", options: ["Its database password", "Tool definitions: name, description and input schema", "The whole database", "Nothing"], answer: 1, why: "The model can only ask for tools it's been told about, with inputs in the given shape." },
        { q: "Who runs the tool?", options: ["The model", "Your application code", "The provider", "The user"], answer: 1, why: "The model asks. Your code decides, and does." },
        { q: "What must your code do before running a tool call?", options: ["Nothing, trust the model", "Validate it, and check this user is allowed to do it", "Ask the model again", "Log out the user"], answer: 1, why: "Is it a real tool? Are the inputs valid? Is this user allowed?" },
        { q: "A call fails because row Z doesn't exist. What should the tool return?", options: ["A stack trace", "An actionable error: rows A to M exist", "Nothing", "A random row"], answer: 1, why: "A clear error lets the model correct itself on the next try." },
        { q: "Which tools should require confirmation?", options: ["All read tools", "Write tools: anything that changes bookings or moves money", "None", "Only the calculator"], answer: 1, why: "Keep read and write tools separate, and log every call." },
      ],
    },
    closing: "The model asks. Your code decides, and does.",
  });
}

function priceLab(bench: HTMLElement) {
  toggles(bench, {
    intro: "Leo: how much are two seats in row A, with fees?",
    opts: [{ id: "p-get", label: "Tool: get_seat_price(section, row) → live database" }, { id: "p-calc", label: "Tool: calculate_total(seats, price, fee) → exact math in code" }],
    button: "Ask the helper",
    run: (on) => {
      const L = ["documents in the prompt: price list from this morning", ""];
      const price = on["p-get"] ? "$84.00 (live, from get_seat_price)" : "$82.20 (this morning's list, now out of date)";
      L.push(`seat price → ${price}`);
      if (on["p-calc"]) L.push(`total → calculate_total: 2 × ${on["p-get"] ? "$84.00" : "$82.20"} + $6.00 fee = ${on["p-get"] ? "$174.00" : "$170.40"}`);
      else L.push(`total → the model writes the sum itself: "${on["p-get"] ? "$176.20" : "$172.40"}"`);
      const ok = on["p-get"] && on["p-calc"];
      L.push("", ok ? "\"Two seats in row A are $174.00 in total, including fees.\"" : "✗ a confident number that isn't TixRush's");
      return { ok, lines: L, verdict: ok ? "Every number came from TixRush's own systems." : !on["p-get"] && !on["p-calc"] ? "Wrong twice: stale price, and a sum done by guessing." : "Wrong once. Both the price and the math need a tool." };
    },
    take: "Live data and exact math belong in tools, not in the model's guesses.",
  });
  bench.append(note("Prices, the fee and the wrong totals are examples; $174.00 is the video's total."));
}

function callLab(bench: HTMLElement) {
  const reqs: Record<string, { json: string; fail?: [number, string] }> = {
    ok: { json: '{ "tool": "get_seat_price", "section": "A", "row": "A" }' },
    unknown: { json: '{ "tool": "give_discount", "percent": 50 }', fail: [1, '✗ not a tool → error: "Unknown tool give_discount. Available: get_seat_price, calculate_total."'] },
    bad: { json: '{ "tool": "get_seat_price", "section": "A", "row": "Z" }', fail: [2, '✗ invalid input → error: "Row Z doesn\'t exist. Rows A to M are valid."'] },
    auth: { json: '{ "tool": "get_booking", "booking": "TX-48213" }', fail: [3, '✗ not allowed → error: "This booking belongs to another account."'] },
  };
  let pick = "ok";
  const jsonBox = h("pre.term.json", { style: "min-height:auto; margin:0" });
  const wrap = h("div");
  function build() {
    const r = reqs[pick];
    jsonBox.textContent = r.json;
    const base = [
      { at: 0, say: "The model replies with a tool request instead of text. It's structured data, so code can read it.", log: `model → ${r.json}` },
      { at: 1, say: "Check one: is this a real tool?", log: "check: tool exists?" },
      { at: 2, say: "Check two: are the inputs valid against the schema?", log: "check: inputs valid?" },
      { at: 3, say: "Check three: is this user allowed to ask for it?", log: "check: user allowed?" },
      { at: 4, say: "Your code runs the tool for real, against TixRush's live database.", log: "run: SELECT price … → $84.00" },
      { at: 5, say: "The result goes back to the model as a new message. It can ask for another tool, or write the answer.", log: "tool result → model: { \"price\": 84.00 }" },
    ];
    const steps = r.fail ? [...base.slice(0, r.fail[0] + 1), { at: r.fail[0], bad: true, say: "The check fails. Instead of running anything, your code sends back a clear error the model can act on.", log: r.fail[1] }, { at: 5, say: "The error goes back to the model as a message. Nothing ran against the database.", log: "error → model (it can fix the request and try again)" }] : base;
    wrap.innerHTML = "";
    stepper(wrap, { nodes: ["Model asks", "Real tool?", "Valid inputs?", "Allowed?", "Run it", "Result back"], steps, take: "Validate, authorize, run, and return the result, or an actionable error, as a message." });
  }
  bench.append(h("div.row", {}, seg("Request", [["Valid", "ok"], ["Unknown tool", "unknown"], ["Row Z", "bad"], ["Someone else's booking", "auth"]], pick, (v) => { pick = v; build(); sfx("pop", 0.15); })), h("div", { style: "margin:12px 0" }, jsonBox), wrap);
  build();
}

function writeLab(bench: HTMLElement) {
  toggles(bench, {
    intro: "The model asks: hold_seats(show: \"Sat\", count: 200). Maybe the user asked for it, maybe a page it read told it to.",
    opts: [
      { id: "w-sep", label: "Separate read tools from write tools; this helper only gets read tools" },
      { id: "w-lim", label: "Limit in tool code: at most 10 seats per booking" },
      { id: "w-conf", label: "Writes need the user to confirm on a button" },
      { id: "w-log", label: "Log every tool call" },
    ],
    button: "Send the request",
    run: (on) => {
      const L = ["model → hold_seats(Sat, 200)"];
      if (on["w-sep"]) return { ok: true, lines: [...L, "✗ no such tool for this helper → error returned", on["w-log"] ? "log: blocked write attempt recorded" : "(nobody will know it was tried)"], verdict: "Blocked: a question-answering helper never had write tools." };
      if (on["w-lim"]) L.push("✗ count 200 > limit 10 → error: \"At most 10 seats per booking.\"");
      else L.push("✓ inputs valid");
      if (!on["w-lim"] && on["w-conf"]) return { ok: true, lines: [...L, "→ waiting for the user: \"Hold 200 seats for Saturday?\" [Yes] [No]", "user taps No", on["w-log"] ? "log: recorded" : ""], verdict: "Stopped by a person's no." };
      if (on["w-lim"]) return { ok: true, lines: [...L, on["w-log"] ? "log: recorded" : ""], verdict: "Stopped by a limit enforced in code." };
      return { ok: false, lines: [...L, "✓ ran: 200 seats held on sale day", "   real fans now see Saturday as sold out", on["w-log"] ? "log: recorded, after the damage" : ""], verdict: "Nothing stopped it. The prompt saying \"be careful\" isn't a guard rail." };
    },
    take: "Keep read and write tools separate, enforce limits in code, confirm every write, and log every call.",
  });
}
