export const EPS = 1e-9;

export function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

/** Round half away from zero to dp decimals; kills float noise (e.g. 0.1 + 0.2). */
export function round(n: number, dp = 6): number {
  if (!Number.isFinite(n)) return 0;
  const f = 10 ** dp;
  const res = (Math.sign(n) * Math.round((Math.abs(n) + Number.EPSILON) * f)) / f;
  return Object.is(res, -0) ? 0 : res;
}

/** Ceil for physical purchase quantities; rounds to 6 dp first so 85.0000000001 -> 85 not 86. */
export function ceilSafe(n: number): number {
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.ceil(round(n, 6));
}

/** Division with guard: returns fallback and pushes a warning when divisor is 0/NaN/tiny. */
export function safeDiv(
  a: number,
  b: number,
  warnings: string[],
  context: string,
  fallback = 0,
): number {
  if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(b) < EPS) {
    warnings.push(`Division guard: ${context} (divisor = ${b}). Used ${fallback}.`);
    return fallback;
  }
  return a / b;
}

export function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

export const pct = (p: number): number => p / 100;
