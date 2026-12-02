/** Scale From Zero AI · series hub (A00 "The model is the easy part"): the engine-and-car lab, the five questions, and the act map. */
import "../kit/theme.css";
import "../kit/labs.css";
import "../kit/extra.css";
import "./kit/ai.css";
import { pad } from "../kit/season";
import { footer, h, lab, quiz, takeaway, whenNear } from "../kit/ui";
import { ACTS, SERIES, aiById, mmss } from "./kit/series";
import { aiTopbar, sourcesBlock, AI_FOOTER } from "./kit/page";
import { picker, toggles } from "./kit/widgets";

const app = document.getElementById("app")!;
const a00 = aiById("a00");
aiTopbar(undefined, "./");

/* ── Hero ── */
const stats: [string, string][] = [["≈ 2 s", "for the right answer"], ["1 million", "people asking"], ["< 1¢", "a question"]];
app.append(
  h("section.ep-hero#top", {},
    h("div.wrap", {},
      h("div.copy", {},
        h("span.eyebrow", { style: "color:var(--cache)" }, "Scale From Zero AI · Companion labs"),
        h("h1", {}, "The model is ", h("em", {}, "the easy part.")),
        h("p.lede", {}, "Building an AI chatbot takes an afternoon. Making it give the right answer, in about two seconds, to a million people, for less than a cent a question, is a completely different job. Twenty-five episodes, from what a language model does to designing Ask TixRush for two million fans."),
        h("div.row", {},
          h("a.btn.primary", { href: "a01/index.html" }, "Start with Episode A01 →"),
          h("a.btn", { href: "#acts" }, "See the series"),
          a00.youtube ? h("a.btn", { href: a00.youtube, target: "_blank", rel: "noopener" }, "▶ Watch the trailer") : null),
        h("p.faint", { style: "font-size: var(--step--1)" }, "Free. No sign-up. Works on a phone. For complete beginners: if you've used a chatbot, you're ready."),
      ),
      h("div.ai-hero", {},
        h("span.eyebrow", {}, "Ask TixRush, the targets"),
        h("div.stats", {}, ...stats.map(([v, k]) => h("div.stat", {}, h("span.v", {}, v), h("span.k", {}, k)))),
        h("p.note", { style: "margin:0" }, "Design targets for the series' running example, not measurements."),
        h("div.stats", {},
          h("div.stat", {}, h("span.v", { style: "color:var(--good)" }, "84%"), h("span.k", {}, "of developers use AI tools or plan to")),
          h("div.stat", {}, h("span.v", { style: "color:var(--bad)" }, "46%"), h("span.k", {}, "don't trust how accurate the answers are"))),
        h("p.note", { style: "margin:0" }, "Stack Overflow Developer Survey 2025."),
      ),
    ),
  ),
);

/* ── Lab 1: the engine and the car ── */
{
  const s = a00.ch.s04 ?? 0;
  const { sec, bench } = lab({ id: "car", ep: a00, num: 1, title: "An engine needs a car", lede: "On Friday the demo works. On Monday it invents a refund policy, names sold-out seats, and falls over on sale day. Add the parts of the car and see which Monday failures go away.", chapter: mmss(s), seconds: s, colour: "cache" });
  app.append(sec);
  whenNear(sec, () => toggles(bench, {
    intro: "The model is the engine. Everything else is the system.",
    opts: [
      { id: "c-fuel", label: "Fuel and a map: your own documents, retrieved for each question (act 2)" },
      { id: "c-hands", label: "Hands on the wheel: tools for live data like seats and prices (act 3)" },
      { id: "c-brakes", label: "Brakes and a dashboard: safety checks, tests and tracing (act 4)" },
      { id: "c-budget", label: "A fuel budget: caching, routing and limits for sale day (act 5)" },
    ],
    button: "Run Monday",
    run: (on) => {
      const L = [
        on["c-fuel"] ? "✓ refund question → answered from TixRush's real policy" : "✗ refund question → invents a policy TixRush never had",
        on["c-hands"] ? "✓ which seats are left → checked in the live database" : "✗ which seats are left → names seats that sold out an hour ago",
        on["c-budget"] ? "✓ sale day, 2 million fans in 10 minutes → cached, routed, within limits" : "✗ sale day, 2 million fans in 10 minutes → slow, then over the limit",
        on["c-brakes"] ? "✓ a change to the prompt → tested before it ships, traced after" : "✗ a change to the prompt → nobody can tell if it made things better",
      ];
      const n = L.filter((x) => x.startsWith("✓")).length;
      return { ok: n === 4, lines: ["Monday, Ask TixRush:", "", ...L], verdict: n === 4 ? "A car, not just an engine." : `${4 - n} of 4 Monday failures still happen. Same model every time.` };
    },
    take: "The model is the easy part. Everything around it is the system.",
  }));
}

/* ── Lab 2: the five questions ── */
{
  const s = a00.ch.s05 ?? 0;
  const { sec, bench } = lab({ id: "five", ep: a00, num: 2, title: "Five questions every AI product must answer", lede: "Facts, cost, speed, wrong answers, and knowing a change helped. Match each Monday problem to its question.", chapter: mmss(s), seconds: s, colour: "net" });
  app.append(sec);
  const Q = ["Where do the facts come from?", "What does each answer cost?", "How fast is it?", "What happens when it's wrong?", "How do you know a change made it better?"];
  const item = (q: string, right: number, why: string) => ({ q, options: Q.map((t, i) => ({ t, ok: i === right, why: i === right ? why : "" })) });
  whenNear(sec, () => picker(bench, {
    items: [
      item("The helper has never seen TixRush's refund policy.", 0, "The model learned from the public internet, up to a date. Your policies have to be fetched for it."),
      item("Every word in and out is counted, and two million fans arrive in ten minutes.", 1, "Every word costs money, and sale day multiplies it."),
      item("A fan will wait two seconds, not twenty.", 2, "Speed is a product requirement, not a nice-to-have."),
      item("Sometimes it will be wrong, and confidently.", 3, "Design for it: grounding, checks, a human for anything that moves money."),
      item("Answers change every time, so a normal test that expects one exact output doesn't work.", 4, "You need an exam for the AI: evaluation, in act four."),
    ],
    take: "Facts, cost, speed, wrong answers, testing. Every episode answers one of them.",
  }));
}

/* ── Act map ── */
const acts = h("section.lab#acts", {},
  h("div.wrap", {},
    h("div.lab-head", {}, h("div.intro", {}, h("span.eyebrow", {}, "The series"), h("h2", {}, "Five floors, from the ground up"), h("p.dim", {}, "A new episode every Thursday. Each one has a lab page: three hands-on labs, the interview answer, and the sources."))),
    h("div.bench", {},
      h("div.ai-acts", {}, ...ACTS.map((a) => h("div.ai-act", { style: `--c: var(--${a.colour})` },
        h("h3", {}, `Act ${a.n} · ${a.name}`, h("small", {}, `${SERIES.filter((e) => e.act === a.n).length} episodes`)),
        h("div.ai-eps", {}, ...SERIES.filter((e) => e.act === a.n).map((e) => h("a.ai-ep", { href: `${e.id}/index.html`, style: `--c: var(--${a.colour})` },
          h("small", {}, `A${pad(e.n)} · ${e.release}`), h("b", {}, e.title), h("span", {}, e.blurb))))))),
      takeaway("Remember the one sentence: the model is the easy part. Everything around it is the system."),
    ),
  ),
);
app.append(acts);

/* ── Quiz ── */
{
  const s = a00.ch.s12 ?? 0;
  const { sec, bench } = lab({ id: "quiz", ep: a00, num: 3, title: "Check the big picture", lede: "Five quick questions on the trailer.", chapter: mmss(s), seconds: s, colour: "good" });
  bench.append(quiz([
    { q: "In the series' picture, what is the model?", options: ["The car", "The engine", "The map", "The brakes"], answer: 1, why: "Powerful, but an engine alone doesn't get you anywhere." },
    { q: "Where do TixRush's facts have to come from?", options: ["The model's training data", "TixRush's own documents and systems, fetched for each question", "The user", "A bigger model"], answer: 1, why: "The model has never seen your refund policy. Act two is about giving it the facts." },
    { q: "Why can't you test an AI helper like normal software?", options: ["It's too fast", "The same input can give different outputs", "It has no code", "It can't be run twice"], answer: 1, why: "You test it like an exam, with scored answers: act four." },
    { q: "What is the series' running example?", options: ["A chat app for a bank", "Ask TixRush, the helper on season one's ticket site", "A self-driving car", "A search engine"], answer: 1, why: "It ends with Ask TixRush designed for two million fans in ten minutes." },
    { q: "Do you need math or machine learning to follow the series?", options: ["Yes, linear algebra first", "No: every idea starts with an everyday picture", "Only statistics", "Only for act five"], answer: 1, why: "If you've used a chatbot, you're ready." },
  ]), h("div.row", { style: "margin-top:16px" }, h("a.btn.primary", { href: "a01/index.html" }, "Episode A01: what a language model really does →")));
  app.append(sec);
}

/* ── Season 1 link + sources ── */
app.append(h("section.lab", {}, h("div.wrap", {}, h("div.ai-banner", {},
  h("div", {}, h("span.eyebrow", {}, "Also from Scale From Zero"), h("h2", { style: "margin:4px 0" }, "Season 1: system design from zero"), h("p.dim", { style: "margin:0" }, "Caches, queues, load balancers and the TixRush flash sale. The AI series builds on it.")),
  h("a.btn.primary", { href: "../index.html" }, "Go to Season 1 →")))), sourcesBlock("a00"));
footer(AI_FOOTER);
