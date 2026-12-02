import { aiPage } from "../kit/page";
import { h, heroCard, stepper, picker, fmt, note, sliders } from "../kit/widgets";

/** A05 · Case study: one ChatGPT message, seven steps. */
export default function () {
  const steps = ["App", "Front door", "Context", "Safety", "Model", "Stream", "Save"];
  const hero = heroCard("900 million", "weekly users (OpenAI, Feb 2026). Each message makes the same seven-step trip in about a second.",
    h("div.ai-nodes", {}, ...steps.map((s, i) => h("div.node", {}, `${i + 1}. ${s}`))));

  aiPage({
    id: "a05",
    title: ["What happens when you ", h("em", {}, "press Enter"), " in ChatGPT"],
    lede: "Act one, put together. Follow one message through seven steps, pack the context for one reply, and decide what breaks at this scale. OpenAI doesn't publish its full design, so this is the general pattern, not a blueprint.",
    hero,
    labs: [
      { id: "trace", title: "Seven steps, one message", scene: "s03", colour: "net", lede: "Walk the request from your keyboard to the GPUs and back. Each step links to the episode that explains it.", mount: traceLab },
      { id: "pack", title: "Pack the context for one reply", scene: "s05", colour: "ram", lede: "The model has no memory between requests, so the system builds the whole input every time. Decide what goes in, within the window.", mount: packLab },
      { id: "breaks", title: "What breaks at 900 million", scene: "s12", colour: "bad", lede: "Every step can fail at this scale. Match each symptom to the step, and the fix.", mount: breaksLab },
    ],
    quiz: {
      lede: "Asked to design a chat assistant? Five questions on the skeleton of a strong answer.",
      items: [
        { q: "What handles authentication and rate limits?", options: ["The model", "An API gateway at the front door", "The browser", "The safety checker"], answer: 1, why: "Clients call an API gateway that handles authentication and rate limits, behind load balancers." },
        { q: "Why is the whole conversation sent with every message?", options: ["For backups", "The model has no memory between requests, so each reply needs its own context", "To check spelling", "Because users ask for it"], answer: 1, why: "A context service assembles the system prompt, recent history and any memory for each reply." },
        { q: "Where do safety checks run?", options: ["Only after the answer is saved", "On the way in and on the way out", "Only inside the model", "Nowhere, the model is safe"], answer: 1, why: "Some checks run before the model answers, and some watch what comes out." },
        { q: "What sets perceived speed?", options: ["Total time", "The first token", "The number of GPUs", "The length of the history"], answer: 1, why: "Stream replies, because perceived speed is set by the first token." },
        { q: "Why do very long chats get slower?", options: ["The model gets tired", "The whole conversation is resent and read again for every message", "Old messages are encrypted twice", "The GPU overheats"], answer: 1, why: "That's why the app may summarize or drop older parts." },
      ],
    },
    closing: "A chat message is a web request that carries its whole conversation to a model and streams the answer back.",
  });
}

function traceLab(bench: HTMLElement) {
  stepper(bench, {
    nodes: ["1 · App", "2 · Front door", "3 · Context", "4 · Safety", "5 · Model (GPUs)", "6 · Stream", "7 · Save"],
    steps: [
      { at: 0, say: "You press Enter. The app sends your new message over an encrypted HTTPS connection, along with which conversation it belongs to. (Season 1, episode 9.)", log: "POST /conversation  (HTTPS)\n  message: \"Plan a weekend in Lisbon\" (example)" },
      { at: 1, say: "Load balancers spread the requests (Season 1, episode 13). Your account and your plan's limits are checked.", log: "→ load balancer → API servers\n  account ✓  plan limit ✓" },
      { at: 2, say: "The context is assembled: standing instructions, your conversation so far (or as much as fits), and saved memory facts if memory is on. (Episode A02.)", log: "context = system prompt\n        + conversation so far\n        + memory facts (if on)" },
      { at: 3, say: "Automated systems check the request against OpenAI's published usage policies. Some checks also watch what comes out.", log: "safety check (in) ✓" },
      { at: 4, say: "The input goes to servers with GPUs that hold the model in memory. It reads the whole input once, then predicts one token after another. (Episodes A01 and A23.)", log: "GPU server: read input, then\n  token 1 … token 2 … token 3 …" },
      { at: 5, say: "Each token is sent straight back through the open connection. The first words appear in well under a second. (Episode A04.)", log: "stream → \"Here's\" \" a\" \" relaxed\" …" },
      { at: 6, say: "When the reply finishes, the message and the answer are stored with the conversation, so your next message can include them.", log: "save: conversation += message + reply ✓" },
      { at: 2, say: "Second message: everything runs again from step one. The whole conversation is resent and read again. If the question needs fresh facts, a tool like web search can run before the model answers.", log: "\nmessage 2 → steps 1–7 again\n  (whole conversation resent)" },
    ],
    take: "Encrypted request, front door, context, safety, model, stream, save. Then all of it again for the next message.",
  });
  bench.append(note("General pattern. Which models handle which requests, and how safety systems and servers are arranged, aren't public."));
}

function packLab(bench: HTMLElement) {
  sliders(bench, {
    inputs: [
      { id: "p-win", label: "Context window", min: 4000, max: 128000, step: 1000, value: 16000, fmt: (v) => `${fmt(v)} tokens` },
      { id: "p-hist", label: "Conversation so far", min: 0, max: 120000, step: 1000, value: 22000, fmt: (v) => `${fmt(v)} tokens` },
      { id: "p-tool", label: "Search results added", min: 0, max: 8000, step: 500, value: 3000, fmt: (v) => `${fmt(v)} tokens` },
    ],
    stats: [["history that fits", "--ram"], ["history dropped or summarized", "--bad"]],
    bars: [{ label: "system prompt", colour: "--cache" }, { label: "memory facts", colour: "--storage" }, { label: "search results", colour: "--net" }, { label: "history kept", colour: "--ram" }, { label: "room for the reply", colour: "--good" }],
    compute: (v) => {
      const sys = 1500, mem = 300, reply = 1000;
      const room = Math.max(0, v["p-win"] - sys - mem - v["p-tool"] - reply);
      const kept = Math.min(room, v["p-hist"]), cut = v["p-hist"] - kept;
      return { stats: [fmt(kept), fmt(cut)], bars: [sys, mem, v["p-tool"], kept, reply], barLabels: [sys, mem, v["p-tool"], kept, reply].map((x) => fmt(x)), max: v["p-win"],
        say: cut > 0 ? "It doesn't fit. Early messages have to be dropped or summarized, and early details can get lost." : "Everything fits this time." };
    },
    note: "Example sizes for one request. The fixed parts (instructions, memory, room for the reply) come first; history gets what's left.",
    take: "Each message is a fresh request that carries its own context, built within the window.",
  });
}

function breaksLab(bench: HTMLElement) {
  picker(bench, {
    items: [
      { q: "A big launch: demand spikes past the GPUs available.", options: [
        { t: "The service slows down or limits use", ok: true, why: "Capacity is finite. Limits at the front door protect everyone else." },
        { t: "Answers get shorter but stay fast", ok: false, why: "Nothing makes the GPUs appear; requests wait or are limited." }] },
      { q: "A conversation has grown past the context window.", options: [
        { t: "Early details get lost unless they're summarized or pinned", ok: true, why: "Step three can only pack what fits." },
        { t: "The model remembers anyway", ok: false, why: "The model only sees what the context service sends." }] },
      { q: "An answer reads perfectly and is wrong.", options: [
        { t: "Fluent but wrong answers are still possible; checks and sources reduce them", ok: true, why: "The model predicts likely text (A01). Grounding and tools come in acts two and three." },
        { t: "Safety checks prevent all wrong answers", ok: false, why: "Safety checks look for policy problems, not every factual mistake." }] },
      { q: "Where would you put the checks in your own chat app?", options: [
        { t: "Only after the reply is saved", ok: false, why: "By then the user has already seen it." },
        { t: "On the way in and on the way out", ok: true, why: "That's the lesson from step four." }] },
    ],
    take: "At this scale every step can fail, so each one needs its own limit, check or fallback.",
  });
}

