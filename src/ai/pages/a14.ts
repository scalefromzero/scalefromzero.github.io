import { aiPage } from "../kit/page";
import { h, sfx, heroCard, seg, stat, takeaway, say, note, toggles } from "../kit/widgets";

/** A14 · Agent memory and state: short-term, long-term, checkpoints. */
export default function () {
  const hero = heroCard("\"I don't have any information about a swap.\"", "The helper did the swap itself, yesterday. Models are stateless: memory is whatever your app saves and hands back.",
    h("div.ai-grid2", {}, h("div.ai-card", {}, h("span.eyebrow", {}, "State"), h("span", {}, "Where a task is right now: step 4 of 7, seats held.")), h("div.ai-card", {}, h("span.eyebrow", {}, "Memory"), h("span", {}, "What's worth knowing later: Leo, Sunday, D8–D9."))));

  aiPage({
    id: "a14",
    title: ["Why your AI agent forgets ", h("em", {}, "what it did yesterday")],
    lede: "Leo opens a new chat: did my swap go through, and can I add parking for the same night? Give the agent long-term memory, squeeze a long chat into a summary, and crash a server halfway through a payment.",
    hero,
    labs: [
      { id: "longterm", title: "The next day", scene: "s09", colour: "storage", lede: "A new chat starts empty. Save facts between conversations, and check the system of record before trusting them.", mount: longLab },
      { id: "short", title: "Fifty messages, three lines", scene: "s08", colour: "ram", lede: "Short-term memory is the context window. Keep recent turns word for word, and summarize the rest.", mount: shortLab },
      { id: "checkpoint", title: "Crash at step four", scene: "s10", colour: "bad", lede: "The server dies at step four of seven, right after charging a card. What does the new server do?", mount: checkLab },
    ],
    quiz: {
      lede: "Asked how an agent should handle memory? Five questions on the strong answer.",
      items: [
        { q: "Where does an agent's memory live?", options: ["Inside the model", "In external storage your app controls", "In the GPU", "In the user's browser only"], answer: 1, why: "Models are stateless, so state and memory live outside them." },
        { q: "What is short-term memory?", options: ["The context: recent turns plus summaries", "A database of every chat ever", "The model's training data", "A cache of answers"], answer: 0, why: "Keep recent messages word for word, and replace older ones with a short summary." },
        { q: "A memory says Leo's booking is Sunday. What's the source of truth?", options: ["The memory", "The booking system, the system of record", "The model", "Leo's last message"], answer: 1, why: "Memories carry a source and a timestamp, but the real booking wins if they disagree." },
        { q: "Why checkpoint after each step?", options: ["For speed", "So a crash resumes from the last step instead of starting again", "To save tokens", "Because the model asks"], answer: 1, why: "And make steps idempotent, so a repeat can't charge a card twice." },
        { q: "What does memory need besides storage?", options: ["Nothing", "Privacy rules, retention limits and user controls", "A bigger model", "A higher temperature"], answer: 1, why: "Users should be able to see, edit and switch off what's remembered." },
      ],
    },
    closing: "An agent's memory is just notes your app chooses to keep, and chooses to hand back.",
  });
}

function longLab(bench: HTMLElement) {
  toggles(bench, {
    intro: "New chat. Leo: did my swap go through, and can I add a parking pass for the same night?",
    opts: [
      { id: "l-mem", label: "Long-term memory: save confirmed facts with a source and timestamp, search them at the start of each chat" },
      { id: "l-sor", label: "Check the booking system (the system of record) before answering" },
    ],
    button: "Answer Leo",
    run: (on) => {
      if (!on["l-mem"] && !on["l-sor"]) return { ok: false, lines: ["context: Leo's new message only", "", "reply: \"I don't have any information about a swap.", "        Which show are you asking about?\""], verdict: "From Leo's side, absurd. It did the swap itself." };
      const L = [];
      if (on["l-mem"]) L.push("memory search → \"Leo: swap confirmed, Sunday, seats D8–D9\"", "                 (source: swap_tickets, yesterday 14:02)");
      if (on["l-sor"]) L.push("get_booking(Leo) → Sunday, D8–D9, paid ✓");
      L.push("", "reply: \"Yes, you're booked for Sunday in seats D8 and D9.", "        Want a parking pass for Sunday night?\"");
      return { ok: on["l-sor"], lines: L, verdict: on["l-sor"] ? (on["l-mem"] ? "Remembered, and checked against the real booking." : "Correct, from the system of record. Memory would have saved Leo repeating himself.") : "Right today. But if the booking changed since, the memory would be stale. Check the source of truth." };
    },
    take: "Save facts worth keeping, but let the system of record win.",
  });
}

function shortLab(bench: HTMLElement) {
  let mode: "trunc" | "sum" = "trunc";
  const box = h("pre.term.ai-term", { style: "min-height:190px" });
  const t = stat("tokens of history sent", "--ram");
  const a = say();
  function upd() {
    if (mode === "trunc") {
      box.textContent = "[messages 1–42 dropped]\n43 Leo: what about food?\n44 helper: there are food stalls by gate C…\n…\n50 Leo: and which seats did I end up with?";
      t.v.textContent = "≈ 640"; a.innerHTML = ""; a.append(h("b.ai-bad", {}, "\"Could you tell me your booking reference?\" "), "The swap was in message 12. It fell off the desk.");
    } else {
      box.textContent = "summary of 1–42 (3 lines):\n  Leo swapped Friday C12–C13 for Sunday D8–D9 (+$10, confirmed).\n  Asked about parking and trains; no booking made.\n  Prefers seats on the aisle.\n43 Leo: what about food?\n…\n50 Leo: and which seats did I end up with?";
      t.v.textContent = "≈ 760"; a.innerHTML = ""; a.append(h("b.ai-ok", {}, "\"Sunday, seats D8 and D9.\" "), "Fifty messages became three lines, plus the last eight word for word.");
    }
  }
  bench.append(h("div.row", {}, seg("Long chat", [["Keep last 8, drop the rest", "trunc"], ["Summary + last 8", "sum"]], mode, (v) => { mode = v as typeof mode; upd(); sfx("pop", 0.15); })),
    h("div.bench-grid", { style: "margin-top:12px" }, box, h("div.ai-col", {}, t.el, a, note("Example chat and token counts. A summary costs a few more tokens and keeps what matters."))),
    takeaway("Recent turns word for word, older ones as a summary, key facts pinned."));
  upd();
}

function checkLab(bench: HTMLElement) {
  toggles(bench, {
    intro: "Task: swap Leo's tickets, 7 steps. Step 4 charges his card $10. The server crashes right after step 4.",
    opts: [
      { id: "c-cp", label: "Checkpoint: save the goal, steps done and results after every step" },
      { id: "c-id", label: "Idempotent steps: the charge carries a key, so repeating it doesn't charge twice" },
    ],
    button: "Crash the server",
    run: (on) => {
      const L = ["1 ✓  2 ✓  3 ✓  4 ✓ charged $10", "💥 server crashes", "new server starts…"];
      if (on["c-cp"]) {
        L.push("loads checkpoint: steps 1–4 done");
        L.push("carries on from step 5 → 6 → 7 ✓");
        return { ok: true, lines: L, verdict: on["c-id"] ? "Resumed at step 5, and even a repeated step 4 would have been harmless." : "Resumed at step 5. Make the charge idempotent too, in case the crash lands mid-step." };
      }
      L.push("no saved state → starts the task again from step 1");
      L.push(on["c-id"] ? "4 charge (same key) → already done, not charged again" : "4 charge → $10 charged AGAIN");
      return { ok: on["c-id"], lines: L, verdict: on["c-id"] ? "No double charge, but all the work was redone." : "Leo paid twice. This is the reliable-queues problem from Season 1, episode 24." };
    },
    take: "Checkpoint after every step, and make every step safe to repeat.",
  });
}
