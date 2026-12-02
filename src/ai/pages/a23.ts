import { aiPage } from "../kit/page";
import { h, heroCard, sliders, fmt, money } from "../kit/widgets";

/** A23 · Serving models at scale: memory, batching, KV cache, quantization, own vs rent. */
export default function () {
  const hero = heroCard("≈ 350 GB", "just to hold GPT-3's 175 billion parameters at 2 bytes each, before a single question. That's why models live on many GPUs at once.",
    h("div.stats", {}, h("div.stat", {}, h("span.v", { style: "color:var(--good)" }, "2–4×"), h("span.k", {}, "throughput from vLLM's paged KV cache (2023)")), h("div.stat", {}, h("span.v", { style: "color:var(--cache)" }, "≈ 10,000×"), h("span.k", {}, "fewer trainable parameters with LoRA"))));

  aiPage({
    id: "a23",
    title: ["Why AI needs ", h("em", {}, "warehouses full of GPUs")],
    lede: "TixRush wonders: should we run a model ourselves? Size the memory, fill the bus with a batch, and compare owning GPUs with renting a model at spiky, sale-day traffic.",
    hero,
    labs: [
      { id: "memory", title: "Will it fit?", scene: "s09", colour: "cpu", lede: "Parameters × bytes each = memory for the weights. Quantize from 16 bits to 4 and it takes a quarter of the space.", mount: memLab },
      { id: "batch", title: "Fill the bus", scene: "s07", colour: "ram", lede: "A GPU reading the model once for many conversations is what makes serving affordable. Bigger batches trade waiting for throughput.", mount: batchLab },
      { id: "own", title: "Own the buses, or rent seats?", scene: "s11", colour: "storage", lede: "GPUs cost money every hour, busy or not. An API costs money per question. Where's the line for spiky traffic?", mount: ownLab },
    ],
    quiz: {
      lede: "Asked about serving a model yourself? Five questions on the strong answer.",
      items: [
        { q: "Why is inference usually memory-bound?", options: ["GPUs are slow at math", "The weights have to be read from GPU memory for every token", "The internet is slow", "Prompts are long"], answer: 1, why: "Weights must fit in GPU memory, sharded across GPUs if needed." },
        { q: "What does continuous batching do?", options: ["Runs one request at a time", "Serves many conversations per pass over the weights, adding new ones as others finish", "Caches answers", "Compresses the model"], answer: 1, why: "Filling the bus is what raises throughput." },
        { q: "What's the KV cache?", options: ["A cache of answers", "Per-conversation notes about tokens already read, so they aren't recomputed", "The model's weights", "A database"], answer: 1, why: "It grows with every conversation; paging it (vLLM) wastes far less memory." },
        { q: "What's the cost of bigger batches?", options: ["None", "Higher throughput, but each user can wait longer: watch time to first token", "Lower throughput", "More parameters"], answer: 1, why: "Watch time to first token and tokens per second together." },
        { q: "How do you decide own vs rent?", options: ["Always own", "Compare total cost of ownership with an API at your real traffic, and keep an API fallback for spikes", "Always rent", "Pick the cheapest GPU"], answer: 1, why: "Idle GPUs still cost money. Spiky traffic favors renting the peaks." },
      ],
    },
    closing: "Serving a model is filling expensive buses efficiently, and only owning the buses you'll keep full.",
  });
}

function memLab(bench: HTMLElement) {
  sliders(bench, {
    inputs: [
      { id: "m-p", label: "Parameters (billions)", min: 1, max: 400, step: 1, value: 175, fmt: (v) => `${fmt(v)} B` },
      { id: "m-b", label: "Bits per parameter", min: 4, max: 16, step: 4, value: 16, fmt: (v) => `${v}-bit` },
      { id: "m-g", label: "Memory per GPU", min: 24, max: 192, step: 8, value: 80, fmt: (v) => `${v} GB` },
    ],
    stats: [["weights alone", "--cpu"], ["GPUs just to hold them", "--storage"]],
    bars: [{ label: "weights", colour: "--cpu" }, { label: "+ room for KV cache (≈ 30%, example)", colour: "--ram" }],
    compute: (v) => {
      const gb = (v["m-p"] * 1e9 * (v["m-b"] / 8)) / 1e9, withKv = gb * 1.3;
      return { stats: [`${fmt(gb)} GB`, String(Math.ceil(withKv / v["m-g"]))], bars: [gb, withKv - gb], barLabels: [`${fmt(gb)} GB`, `${fmt(withKv - gb)} GB`], max: withKv,
        say: v["m-b"] < 16 ? `${16 / v["m-b"]}× smaller than 16-bit. Quality can drop; measure it with your evals.` : "16-bit: precise, and big." };
    },
    note: "175 B × 2 bytes ≈ 350 GB is from the video. KV-cache headroom and GPU sizes are examples; real needs depend on traffic and context length.",
    take: "Parameters × bytes decides how many GPUs you need before anyone asks anything.",
  });
}

function batchLab(bench: HTMLElement) {
  sliders(bench, {
    inputs: [{ id: "b-n", label: "Conversations per batch", min: 1, max: 128, step: 1, value: 16, fmt: (v) => fmt(v) }],
    stats: [["tokens per second, whole GPU", "--good"], ["each user's speed", "--net"], ["time to first token", "--bad"]],
    bars: [{ label: "throughput", colour: "--good" }, { label: "per-user speed", colour: "--net" }],
    compute: (v) => {
      const n = v["b-n"];
      const step = 0.025 * (1 + n / 24); // seconds per decode step grows slowly with batch (illustrative)
      const per = 1 / step, total = per * n, ttft = 0.15 + n * 0.012;
      return { stats: [fmt(total), `${fmt(per)} tok/s`, `${ttft.toFixed(2)} s`], bars: [total, per * 40], barLabels: [fmt(total), `${fmt(per)}`], max: 1 / (0.025 * (1 + 128 / 24)) * 128,
        say: n === 1 ? "One passenger per bus: the weights are read for a single conversation." : `${n} conversations share each pass over the weights. The GPU does ${fmt(total / (1 / (0.025 * (1 + 1 / 24))))}× more work; each user gets a little slower.` };
    },
    note: "Illustrative model of a GPU: each step reads the weights once, and gets slightly slower as the batch grows. Real numbers depend on the model, GPU and context lengths.",
    take: "Bigger batches, more throughput, slower for each person. Tune for your time-to-first-token target.",
  });
}

function ownLab(bench: HTMLElement) {
  sliders(bench, {
    inputs: [
      { id: "o-avg", label: "Average questions per second", min: 1, max: 200, step: 1, value: 15, fmt: (v) => fmt(v) },
      { id: "o-peak", label: "Sale-day peak (questions per second)", min: 50, max: 1000, step: 50, value: 700, fmt: (v) => fmt(v) },
      { id: "o-gpu", label: "GPU cost per hour (example)", min: 1, max: 10, step: 0.5, value: 3, fmt: (v) => `$${v}` },
    ],
    stats: [["own enough GPUs for the peak", "--bad"], ["rent: pay per question", "--good"], ["own for the average + rent the peaks", "--net"]],
    compute: (v) => {
      const perGpu = 20; // questions per second one GPU handles (example)
      const hours = 730, perQ = 0.003; // $ per question via API (example)
      const own = Math.ceil(v["o-peak"] / perGpu) * v["o-gpu"] * hours;
      const rent = v["o-avg"] * 3600 * hours * perQ;
      const hybrid = Math.ceil(v["o-avg"] / perGpu) * v["o-gpu"] * hours + rent * 0.08; // ~8% of questions land in peaks (example)
      const best = Math.min(own, rent, hybrid);
      return { stats: [money(own), money(rent), money(hybrid)], say: best === own ? "At this steady load, owning the peak capacity pays." : best === rent ? "Mostly idle GPUs lose to paying per question." : "Own the steady base, rent the spikes. That's what TixRush chose: one small model of its own, the big one rented." };
    },
    note: "Monthly, example numbers throughout: one GPU handles 20 questions a second, an API question costs 0.3¢, about 8% of questions arrive in peaks. Total cost of ownership also includes people, power and failures.",
    take: "Only own the buses you'll keep full. Rent the rush hour.",
  });
}
