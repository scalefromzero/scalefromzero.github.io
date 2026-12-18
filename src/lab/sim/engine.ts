/**
 * Simplified teaching model of a web system (blueprint section 6.3).
 * Pure and deterministic: one call = one simulated second.
 * This is NOT a performance predictor. Every figure is a teaching assumption.
 */

export const SPEC = {
  cdn: { capacity: 100000, baseMs: 20, hitRatio: 0.95 },
  load_balancer: { capacity: 50000, baseMs: 1 },
  app_server: { capacity: 500, baseMs: 10 },
  cache: { capacity: 20000, baseMs: 1 },
  database: { capacity: 300, baseMs: 20 },
  queue: { maxDepth: 10000, baseMs: 2 },
  worker: { drainPerSec: 100 },
} as const;

const MAX_MULT = 20;

export type KillId =
  | 'cdn'
  | 'load_balancer'
  | 'cache'
  | 'database'
  | 'queue'
  | `app_server_${number}`
  | `db_replica_${number}`;

export interface Design {
  cdn: boolean;
  loadBalancer: boolean;
  /** 1 to 4 */
  appServers: number;
  cache: boolean;
  /** 0 to 3 */
  dbReplicas: number;
  queue: boolean;
  /** 0 to 3, only meaningful when queue is true */
  workers: number;
  killed: string[];
}

export type DesignShape = Omit<Design, 'killed'>;

export interface Load {
  rps: number;
  /** share of requests for static files, 0..1 */
  staticRatio: number;
  /** share of origin requests that are reads, 0..1 */
  readRatio: number;
  /** share of reads the cache can answer, 0..1 */
  cacheHitRatio: number;
  /** share of writes that may go through the queue, 0..1 */
  asyncWriteRatio: number;
}

export interface SimState {
  backlog: number;
}

export interface Metrics {
  throughput: number;
  errorRate: number;
  avgLatencyMs: number;
  cacheHitRate: number;
  queueDepth: number;
  util: { app: number; dbPrimary: number; dbReplicas: number };
}

/** Requests per second on each link this tick. Used to draw request dots; not part of the test vectors. */
export interface Flows {
  arrivals: number;
  cdnServed: number;
  toOrigin: number;
  appServed: number;
  appDropped: number;
  cacheReads: number;
  cacheHits: number;
  toPrimary: number;
  primaryDropped: number;
  toReplicas: number;
  replicaDropped: number;
  enqueued: number;
  drained: number;
}

export interface TickResult {
  metrics: Metrics;
  state: SimState;
  flows: Flows;
}

/** Latency multiplier shaped like an M/M/1 queue: 1 / (1 - utilisation), capped at 20. */
export function mult(rho: number): number {
  return rho >= 0.95 ? MAX_MULT : 1 / (1 - rho);
}

interface Served {
  served: number;
  dropped: number;
  rho: number;
  ms: number;
}

/** One node, or a pool of n identical nodes, under a load in requests per second. */
function serve(load: number, capacityEach: number, n: number, baseMs: number): Served {
  if (n <= 0 || load <= 0) {
    return { served: 0, dropped: Math.max(load, 0), rho: n <= 0 && load > 0 ? 1 : 0, ms: baseMs };
  }
  const cap = capacityEach * n;
  const rho = load / cap;
  const served = Math.min(load, cap);
  return { served, dropped: load - served, rho: Math.min(rho, 1), ms: baseMs * mult(rho) };
}

const r1 = (x: number) => Math.round(x * 10) / 10;

export function tick(design: Design, load: Load, state: SimState = { backlog: 0 }): TickResult {
  const dead = (k: string) => design.killed.includes(k);
  const R = load.rps;
  const paths: { count: number; ms: number }[] = [];
  let dropped = 0;

  // 1. CDN serves most static requests and never reaches the origin.
  const cdnOn = design.cdn && !dead('cdn');
  const cdnServed = cdnOn ? R * load.staticRatio * SPEC.cdn.hitRatio : 0;
  if (cdnServed > 0) paths.push({ count: cdnServed, ms: SPEC.cdn.baseMs });
  const toOrigin = R - cdnServed;

  // 2. Load balancer and app tier. Without a load balancer only server 0 gets traffic.
  const lbOn = design.loadBalancer && !dead('load_balancer');
  const lbMs = lbOn ? SPEC.load_balancer.baseMs : 0;
  let healthy = 0;
  for (let i = 0; i < design.appServers; i++) if (!dead('app_server_' + i)) healthy++;
  const receiving = lbOn ? healthy : design.appServers > 0 && !dead('app_server_0') ? 1 : 0;
  const app = serve(toOrigin, SPEC.app_server.capacity, receiving, SPEC.app_server.baseMs);
  dropped += app.dropped;
  const reads = app.served * load.readRatio;
  const writes = app.served - reads;

  // 3. Cache answers a share of reads.
  const cacheOn = design.cache && !dead('cache');
  const hits = cacheOn ? reads * load.cacheHitRatio : 0;
  const misses = reads - hits;
  const cacheMs = cacheOn ? SPEC.cache.baseMs : 0;

  // 4. Queue. Async writes are acknowledged at once and drained by workers later.
  const queueOn = design.queue && !dead('queue');
  const asyncWrites = queueOn ? writes * load.asyncWriteRatio : 0;
  const syncWrites = writes - asyncWrites;
  const space = SPEC.queue.maxDepth - state.backlog;
  const enqueued = Math.min(asyncWrites, Math.max(space, 0));
  dropped += asyncWrites - enqueued;
  const drainCap = queueOn ? design.workers * SPEC.worker.drainPerSec : 0;
  const drained = Math.min(state.backlog + enqueued, drainCap);
  const backlog = state.backlog + enqueued - drained;

  // 5. Database. Replicas take all reads when at least one replica is healthy.
  const primaryUp = !dead('database');
  let replicas = 0;
  for (let i = 0; i < design.dbReplicas; i++) if (!dead('db_replica_' + i)) replicas++;
  const readsOnPrimary = replicas === 0 ? misses : 0;
  const primaryLoad = readsOnPrimary + syncWrites + drained;
  const primary = serve(primaryLoad, SPEC.database.capacity, primaryUp ? 1 : 0, SPEC.database.baseMs);
  const pOk = primaryLoad > 0 ? primary.served / primaryLoad : 1;
  const replica = serve(replicas > 0 ? misses : 0, SPEC.database.capacity, replicas, SPEC.database.baseMs);
  const rOk = replicas > 0 && misses > 0 ? replica.served / misses : 1;

  // 6. Collect the successful paths and their latencies.
  const base = lbMs + app.ms;
  if (hits > 0) paths.push({ count: hits, ms: base + cacheMs });
  const missOk = replicas > 0 ? misses * rOk : misses * pOk;
  const missMs = replicas > 0 ? replica.ms : primary.ms;
  if (missOk > 0) paths.push({ count: missOk, ms: base + cacheMs + missMs });
  dropped += misses - missOk;
  const syncOk = syncWrites * pOk;
  if (syncOk > 0) paths.push({ count: syncOk, ms: base + primary.ms });
  dropped += syncWrites - syncOk;
  if (enqueued > 0) paths.push({ count: enqueued, ms: base + SPEC.queue.baseMs });

  const ok = paths.reduce((a, p) => a + p.count, 0);
  const avgMs = ok > 0 ? paths.reduce((a, p) => a + p.count * p.ms, 0) / ok : 0;
  return {
    metrics: {
      throughput: r1(ok),
      errorRate: R > 0 ? r1((dropped / R) * 100) : 0,
      avgLatencyMs: r1(avgMs),
      cacheHitRate: reads > 0 ? r1((hits / reads) * 100) : 0,
      queueDepth: Math.round(backlog),
      util: { app: r1(app.rho * 100), dbPrimary: r1(primary.rho * 100), dbReplicas: r1(replica.rho * 100) },
    },
    state: { backlog },
    flows: {
      arrivals: R,
      cdnServed,
      toOrigin,
      appServed: app.served,
      appDropped: app.dropped,
      cacheReads: cacheOn ? reads : 0,
      cacheHits: hits,
      toPrimary: primaryLoad,
      primaryDropped: primary.dropped,
      toReplicas: replicas > 0 ? misses : 0,
      replicaDropped: replica.dropped,
      enqueued,
      drained,
    },
  };
}

/** Traffic script entry: from this second onward, send this many requests per second. */
export interface ScriptStep {
  fromSecond: number;
  rps: number;
}
export interface Failure {
  atSecond: number;
  id: string;
}

export function rpsAt(script: ScriptStep[], t: number): number {
  let rps = 0;
  for (const s of script) if (t >= s.fromSecond) rps = s.rps;
  return rps;
}

export function killedAt(failures: Failure[], t: number): string[] {
  return failures.filter((f) => t >= f.atSecond).map((f) => f.id);
}

/** Runs a whole scripted scenario and returns metrics per second. */
export function runScenario(
  design: DesignShape,
  load: Omit<Load, 'rps'>,
  script: ScriptStep[],
  durationSeconds: number,
  failures: Failure[] = [],
): Metrics[] {
  let state: SimState = { backlog: 0 };
  const out: Metrics[] = [];
  for (let t = 0; t < durationSeconds; t++) {
    const r = tick({ ...design, killed: killedAt(failures, t) }, { ...load, rps: rpsAt(script, t) }, state);
    state = r.state;
    out.push(r.metrics);
  }
  return out;
}
