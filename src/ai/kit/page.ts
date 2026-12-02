import "../../kit/theme.css";
import "../../kit/labs.css";
import "../../kit/extra.css";
import "./ai.css";
import { pad } from "../../kit/season";
import { footer, h, lab, quiz, takeaway, topbar, whenNear } from "../../kit/ui";
import { ACTS, SERIES, aiById, mmss, type AiEpisode } from "./series";
import { SOURCES } from "../sources";

export type AiLab = { id: string; title: string; lede: string; scene: string; colour: string; mount: (b: HTMLElement) => void | Promise<void> };
type Q = Parameters<typeof quiz>[0];

const actName = (n: number) => (n === 0 ? "Intro" : `Act ${n} · ${ACTS[n - 1].name}`);

/** Top bar for AI pages: AI home, previous / next episode, Season 1. `up` is the path to the ai/ folder. */
export function aiTopbar(ep: AiEpisode | undefined, up: string) {
  const prev = ep ? SERIES.find((e) => e.n === ep.n - 1 && e.n > 0) : undefined;
  const next = ep ? SERIES.find((e) => e.n === ep.n + 1) : undefined;
  const links: [string, string][] = [[ep ? "All episodes" : "Episodes", `${up}index.html#acts`]];
  if (prev) links.push([`← A${pad(prev.n)}`, `${up}${prev.id}/index.html`]);
  if (next) links.push([`A${pad(next.n)} →`, `${up}${next.id}/index.html`]);
  links.push(["Season 1", `${up}../index.html`]);
  topbar(ep, { home: `${up}index.html`, label: "Scale From Zero AI, series home", links });
}

/** The sources list printed at the bottom of every AI page. */
export function sourcesBlock(id: string) {
  const rows = SOURCES[id] ?? [];
  return h("section.lab#sources", {},
    h("div.wrap", {},
      h("div.lab-head", {}, h("div.intro", {}, h("span.eyebrow", {}, "Sources"), h("h2", {}, "Where the numbers come from"),
        h("p.dim", {}, "Every figure on this page is from the episode's script. Anything labeled example is made up to show the idea, not a measurement."))),
      h("div.bench", {},
        h("ul.ai-sources", {}, ...rows.map((r) => h("li", {}, h("span", {}, r.claim), h("small", {}, r.url ? h("a", { href: r.url, target: "_blank", rel: "noopener" }, r.src) : r.src)))),
      ),
    ),
  );
}

export const AI_FOOTER = "Scale From Zero AI is a teaching series. Prices, limits and numbers are rounded or labeled as examples; check the provider's own pages before you build. No sign-up, no tracking: only your sound setting is saved, in your own browser.";

/** Builds an AI episode page: hero, three labs (each mounted when near), interview quiz, sources and the next-episode link. */
export function aiPage(o: {
  id: string; title: (string | Node)[]; lede: string;
  hero: HTMLElement; onHero?: () => void | Promise<void>;
  labs: AiLab[];
  quiz: { lede: string; items: Q };
  closing: string;
}) {
  const ep = aiById(o.id), next = SERIES.find((e) => e.n === ep.n + 1);
  aiTopbar(ep, "../");
  const app = document.getElementById("app")!;
  const accent = ep.act ? `--${ACTS[ep.act - 1].colour}` : "--net";
  const watch = ep.youtube ? h("a.btn", { href: ep.youtube, target: "_blank", rel: "noopener" }, `▶ Watch Episode A${pad(ep.n)}`) : h("a.btn", { href: `#${o.labs[0].id}` }, "Start the labs ↓");
  app.append(
    h("section.ep-hero#top", {},
      h("div.wrap", {},
        h("div.copy", {},
          h("span.eyebrow", { style: `color:var(${accent})` }, `Episode A${pad(ep.n)} · ${actName(ep.act)}`),
          h("h1", {}, ...o.title),
          h("p.lede", {}, o.lede),
          h("div.row", {}, watch, h("a.btn", { href: "#quiz" }, "Test yourself")),
          h("nav.toc", { "aria-label": "Labs" }, ...o.labs.map((l, i) => h("a", { href: `#${l.id}` }, `${pad(i + 1)} ${l.title.split(/[,?.:]/)[0]}`)), h("a", { href: "#sources" }, "Sources")),
          ep.youtube ? null : h("p.faint", { style: "font-size:var(--step--1); margin:0" }, `Video out ${ep.release}. Chapter times below are estimates until then.`),
        ),
        o.hero,
      ),
    ),
  );
  if (o.onHero) whenNear(o.hero, () => o.onHero!());
  const sec = (sid: string) => ep.ch[sid] ?? 0;
  o.labs.forEach((L, i) => {
    const s = sec(L.scene);
    const { sec: el, bench } = lab({ id: L.id, ep, num: i + 1, title: L.title, lede: L.lede, chapter: mmss(s), seconds: s, colour: L.colour });
    app.append(el);
    whenNear(el, () => L.mount(bench));
  });
  const qs = sec("s17");
  const { sec: qel, bench } = lab({ id: "quiz", ep, num: o.labs.length + 1, title: "The interview answer", lede: o.quiz.lede, chapter: mmss(qs), seconds: qs, colour: "good" });
  bench.append(quiz(o.quiz.items),
    takeaway(o.closing),
    h("div.row", { style: "margin-top:16px" },
      next ? h("a.btn.primary", { href: `../${next.id}/index.html` }, `Episode A${pad(next.n)}: ${next.title} →`) : h("a.btn.primary", { href: "../index.html#acts" }, "Back to the start of the series ↺"),
      h("a.btn", { href: "../index.html#acts" }, "All episodes")));
  app.append(qel, sourcesBlock(o.id));
  footer(AI_FOOTER);
}
