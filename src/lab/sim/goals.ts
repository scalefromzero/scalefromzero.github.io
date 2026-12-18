import type { Metrics } from './engine';

export type MetricName = 'errorRate' | 'avgLatencyMs' | 'throughput' | 'cacheHitRate' | 'queueDepth';
export type Op = 'eq' | 'lt' | 'lte' | 'gt' | 'gte';

export interface Condition {
  metric: MetricName;
  op: Op;
  value: number;
  /** Only check from this second (inclusive). Default 0. */
  fromSecond?: number;
  /** Only check at exactly this second (e.g. queue empty at the end). */
  atSecond?: number;
}

export interface Goal {
  all: Condition[];
}

function cmp(a: number, op: Op, b: number): boolean {
  switch (op) {
    case 'eq':
      return a === b;
    case 'lt':
      return a < b;
    case 'lte':
      return a <= b;
    case 'gt':
      return a > b;
    case 'gte':
      return a >= b;
  }
}

export interface GoalResult {
  passed: boolean;
  /** First second and condition that failed, if any. */
  failedAt?: { second: number; condition: Condition; actual: number };
}

/** A goal passes only when every condition holds on every second it covers. */
export function evaluateGoal(goal: Goal, perSecond: Metrics[]): GoalResult {
  for (const c of goal.all) {
    const seconds =
      c.atSecond !== undefined
        ? [Math.min(c.atSecond, perSecond.length - 1)]
        : perSecond.map((_, i) => i).filter((i) => i >= (c.fromSecond ?? 0));
    for (const s of seconds) {
      const actual = perSecond[s][c.metric];
      if (!cmp(actual, c.op, c.value)) return { passed: false, failedAt: { second: s, condition: c, actual } };
    }
  }
  return { passed: true };
}

const LABEL: Record<MetricName, string> = {
  errorRate: 'error rate',
  avgLatencyMs: 'average latency',
  throughput: 'throughput',
  cacheHitRate: 'cache hit rate',
  queueDepth: 'queue depth',
};
const UNIT: Record<MetricName, string> = {
  errorRate: '%',
  avgLatencyMs: ' ms',
  throughput: ' req/s',
  cacheHitRate: '%',
  queueDepth: '',
};
const OPWORD: Record<Op, string> = { eq: 'equal', lt: 'stay under', lte: 'stay at or under', gt: 'stay above', gte: 'stay at or above' };

export function describeCondition(c: Condition): string {
  return `${LABEL[c.metric]} must ${OPWORD[c.op]} ${c.value}${UNIT[c.metric]}`;
}

export function describeFailure(r: GoalResult): string {
  if (r.passed || !r.failedAt) return 'Goal met.';
  const { second, condition, actual } = r.failedAt;
  return `At second ${second}, ${LABEL[condition.metric]} was ${actual}${UNIT[condition.metric]}; it must ${OPWORD[condition.op]} ${condition.value}${UNIT[condition.metric]}.`;
}
