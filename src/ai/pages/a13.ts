import { aiPage } from "../kit/page";
import { h, heroCard, stepper, picker, toggles, note } from "../kit/widgets";

/** A13 · The agent loop: reason, act, observe, with your code holding the brakes. */
export default function () {
  const hero = heroCard("≈ 4× tokens", "Agents use about four times the tokens of a chat (Anthropic, 2025). In return, the model chooses the steps, in a loop, until the goal is met.",
    h("div.ai-nodes", {}, h("div.node.on", {}, "Decide"), h("div.node", {}, "Act (tool)"), h("div.node", {}, "Observe"), h("div.node", {}, "↺ or answer")));

  aiPage({
    id: "a13",
    title: ["Chatbots answer. ", h("em", {}, "Agents act.")],
    lede: "Leo can't make Friday. Swap his tickets for Saturday. That's a small job with steps, and each step depends on the last. Watch an agent adapt when Saturday sells out, choose between a workflow and an agent, and fit the brakes.",
    hero,
    labs: [
      { id: "loop", title: "Seven steps to a swap", scene: "s11", colour: "ram", lede: "Each time round the loop, the model decides the next step and asks for a tool. Your code runs it and hands back the result.", mount: loopLab },
      { id: "which", title: "Workflow or agent?", scene: "s03", colour: "net", lede: "If you can write the steps down in advance, write them down. Use an agent when you can't.", mount: whichLab },
      { id: "brakes", title: "Fit the brakes", scene: "s09", colour: "bad", lede: "A tool keeps failing and the agent keeps retrying. Which limits stop it, and which steps need a person?", mount: brakesLab },
    ],
    quiz: {
      lede: "Asked to design an agent? Five questions on the strong answer.",
      items: [
        { q: "What is an agent?", options: ["A bigger model", "A model calling tools in a loop, observing results and choosing the next action until it answers", "A chatbot with a name", "A scheduled job"], answer: 1, why: "Decide, act, observe, repeat, until it writes a final answer instead of another tool request." },
        { q: "When should you prefer a deterministic workflow?", options: ["Never", "When the path is predictable and you can write the steps down", "Only for big tasks", "When tokens are cheap"], answer: 1, why: "Use the simplest thing that works. Agents are for open-ended tasks." },
        { q: "Who enforces the maximum number of steps?", options: ["The model, if asked nicely", "The orchestrator, in code", "The user", "Nobody"], answer: 1, why: "Maximum steps, time and cost are hard limits in code. You can't rely on the model deciding to stop." },
        { q: "Which step needs a person's approval?", options: ["Checking Sunday's availability", "Holding seats for a few minutes", "Swapping paid tickets", "Finding the booking"], answer: 2, why: "Irreversible or high-impact actions need approval, enforced in code." },
        { q: "Why log every step?", options: ["For fun", "For debugging and evaluation: what did it see, decide and do?", "It's free", "To slow it down"], answer: 1, why: "Agent runs differ every time; the log is the only way to know what happened." },
      ],
    },
    closing: "An agent is a model choosing its next step in a loop, with your code holding the brakes.",
  });
}

function loopLab(bench: HTMLElement) {
  stepper(bench, {
    nodes: ["Decide", "Tool call", "Observe", "Ask Leo", "Answer"],
    steps: [
      { at: 0, say: "Goal: swap Leo's Friday tickets for Saturday. The model writes a short note, then a tool request. (ReAct: reasoning and acting.)", log: "note: need Leo's booking first" },
      { at: 1, say: "Step 1. Find the booking.", log: "1 find_booking(Leo) → Friday, C12–C13" },
      { at: 1, say: "Step 2. Check Saturday.", log: "2 check_availability(Sat) → sold out" },
      { at: 2, say: "The model reads that result and adapts. No script said what to do if Saturday sold out.", log: "note: Saturday is gone, try Sunday" },
      { at: 1, say: "Step 3. Check Sunday.", log: "3 check_availability(Sun) → 2 together, row D" },
      { at: 1, say: "Step 4. Hold them. A hold expires in a few minutes, so it can be undone: the agent may do it alone.", log: "4 hold_seats(Sun, D8–D9) → held" },
      { at: 3, say: "Step 5. Ask Leo. Swapping paid tickets moves money, so the code requires his tap.", log: "5 ask: \"Saturday's sold out. Sunday row D works, +$10. Confirm?\"\n  Leo taps yes" },
      { at: 1, say: "Step 6. Swap.", log: "6 swap_tickets(C12–C13 → D8–D9) → done" },
      { at: 4, say: "Step 7. Send the receipt, and write a final answer instead of another tool request. Seven steps, well under the limit.", log: "7 send_receipt → sent\nfinal: \"Done: Sunday, row D, seats 8 and 9.\"" },
    ],
    take: "The model chooses each next step from what the last one returned.",
  });
  bench.append(note("Seat codes, the $10 difference and step counts are examples."));
}

function whichLab(bench: HTMLElement) {
  const O = ["Workflow: fixed steps in code", "Agent: model chooses the steps"];
  const it = (q: string, right: number, why: string) => ({ q, options: O.map((t, i) => ({ t, ok: i === right, why: i === right ? why : "" })) });
  picker(bench, {
    items: [
      it("Every refund request: look up booking, check policy, issue refund or say no.", 0, "Same path every time. Write the steps down: cheaper, faster, testable."),
      it("\"I can't make Friday, sort it out\": dates, seats and prices vary, and each answer changes the next step.", 1, "Open-ended, with steps that depend on results. That's what the loop is for."),
      it("Send each fan a reminder email the day before their show.", 0, "No decisions to make. A scheduled job."),
      it("\"Find ten seats together, a hotel nearby and a plan for the evening.\"", 1, "Many paths and searches; the model has to decide what to try. (More on splitting this up in A16.)"),
      it("Translate the help center into French, page by page.", 0, "A fixed loop over pages, one model call each. No agent needed."),
    ],
    take: "Use the simplest thing that works. If you can write the steps down, it's a workflow.",
  });
}

function brakesLab(bench: HTMLElement) {
  toggles(bench, {
    intro: "The seat tool starts timing out. The agent keeps trying.",
    opts: [
      { id: "b-steps", label: "Maximum 15 steps per task, enforced by the orchestrator" },
      { id: "b-cost", label: "Token budget per task" },
      { id: "b-ask", label: "Swaps and payments need the fan's tap, enforced in code" },
    ],
    button: "Run the stuck agent",
    run: (on) => {
      const L = ["1 find_booking → ok", "2 check_availability(Sun) → timeout", "3 check_availability(Sun) → timeout", "4 check_availability(Sun) → timeout", "…"];
      if (on["b-steps"]) L.push("15 limit reached → stop. \"Sorry, I couldn't finish. A person will follow up.\"");
      else if (on["b-cost"]) L.push("budget used up after ~40 steps → stop");
      else L.push("200 check_availability(Sun) → timeout", "… still going. Multiply by 1,000 stuck tasks a day.");
      L.push("", on["b-ask"] ? "If it had tried swap_tickets: blocked until the fan taps yes." : "If it had tried swap_tickets: nothing would stop it.");
      const ok = (on["b-steps"] || on["b-cost"]) && on["b-ask"];
      return { ok, lines: L, verdict: ok ? "Stopped early, and it couldn't move money alone." : !on["b-steps"] && !on["b-cost"] ? "A loop with no limit burns tokens until someone notices." : "It stops, but a fooled or confused agent could still swap paid tickets." };
    },
    take: "Hard limits on steps, time and cost, and a person's yes for anything that can't be undone. All in code.",
  });
  bench.append(note("15 steps and 1,000 tasks a day are the video's example numbers."));
}
