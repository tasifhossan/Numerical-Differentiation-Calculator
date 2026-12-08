/**
 * @fileoverview Method performance statistics across step sizes and across
 * curated example benchmarks. Reuses `compute` and `analyzeError`.
 */

import { compute } from './compute.js';
import { analyzeError } from './analyzeError.js';
import { listMethods } from './registry.js';

/** @typedef {import('@/lib/contracts').MethodId} MethodId */

/**
 * @typedef {Object} MethodPerformanceSummary
 * @property {MethodId} method
 * @property {number} expectedOrder
 * @property {number | null} observedOrder
 * @property {boolean} orderOk
 * @property {string | null} orderReason
 * @property {number | null} minError
 * @property {number | null} hAtMinError
 * @property {number | null} errorAtCurrentH
 * @property {number | null} rank
 * @property {'ok' | 'unreliable'} status
 * @property {string | null} reason
 */

/**
 * Summarize performance for each selected method on `(fn, x0, h)`.
 * Never returns NaN silently; unavailable metrics are `null` with a `reason`.
 *
 * @param {string} fn
 * @param {number} x0
 * @param {number} h
 * @param {MethodId[]} methods
 * @param {object} [options]
 * @returns {MethodPerformanceSummary[]}
 */
export function summarizeMethodPerformance(fn, x0, h, methods, options = {}) {
  if (!Array.isArray(methods) || methods.length === 0) {
    return [];
  }

  /** @type {MethodPerformanceSummary[]} */
  const summaries = methods.map((method) => {
    const analysis = analyzeError(fn, x0, method, options);
    const current = compute(fn, x0, h, method);

    const observedOrder =
      analysis.order &&
      typeof analysis.order.slope === 'number' &&
      Number.isFinite(analysis.order.slope)
        ? analysis.order.slope
        : null;

    const minError =
      analysis.hOptEmpirical &&
      typeof analysis.hOptEmpirical.absError === 'number' &&
      Number.isFinite(analysis.hOptEmpirical.absError)
        ? analysis.hOptEmpirical.absError
        : null;

    const hAtMinError =
      analysis.hOptEmpirical &&
      typeof analysis.hOptEmpirical.h === 'number' &&
      Number.isFinite(analysis.hOptEmpirical.h)
        ? analysis.hOptEmpirical.h
        : null;

    const errorAtCurrentH =
      !current.error &&
      typeof current.absError === 'number' &&
      Number.isFinite(current.absError)
        ? current.absError
        : null;

    const orderOk = Boolean(analysis.order?.ok);
    const orderReason = analysis.order?.reason ?? null;

    let status = /** @type {'ok' | 'unreliable'} */ ('ok');
    let reason = /** @type {string | null} */ (null);

    if (current.error) {
      status = 'unreliable';
      reason = current.error;
    } else if (!Array.isArray(analysis.points) || analysis.points.length === 0) {
      status = 'unreliable';
      reason =
        analysis.order?.reason ||
        'Exact derivative or valid error series is unavailable at x0.';
    } else if (errorAtCurrentH === null) {
      status = 'unreliable';
      reason = 'Exact derivative is unavailable at x0.';
    } else if (observedOrder === null && !analysis.hOptEmpirical?.exact) {
      status = 'unreliable';
      reason = orderReason || 'Too few truncation-dominated points for order fit.';
    }

    return {
      method,
      expectedOrder: analysis.expectedOrder,
      observedOrder,
      orderOk,
      orderReason,
      minError,
      hAtMinError,
      errorAtCurrentH,
      rank: null,
      status,
      reason,
    };
  });

  // Stable ranking by errorAtCurrentH ascending (ties share the same rank)
  const ranked = summaries
    .map((item, idx) => ({ item, idx }))
    .filter((entry) => entry.item.errorAtCurrentH !== null)
    .sort((a, b) => {
      const diff =
        /** @type {number} */ (a.item.errorAtCurrentH) -
        /** @type {number} */ (b.item.errorAtCurrentH);
      return diff !== 0 ? diff : a.idx - b.idx;
    });

  let currentRank = 1;
  for (let i = 0; i < ranked.length; i += 1) {
    if (
      i > 0 &&
      ranked[i].item.errorAtCurrentH !== ranked[i - 1].item.errorAtCurrentH
    ) {
      currentRank = i + 1;
    }
    ranked[i].item.rank = currentRank;
  }

  return summaries;
}

/**
 * Compute median of a non-empty numeric array, or null if empty.
 * @param {number[]} values
 * @returns {number | null}
 */
function median(values) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Benchmark methods across valid examples from src/data/examples.js,
 * skipping invalid-domain and not-differentiable examples with recorded reasons.
 *
 * @param {Array<{
 *   id: string,
 *   title: string,
 *   expression: string,
 *   x: number,
 *   h: number,
 *   expectedStatus: string,
 * }>} examples
 * @param {{ referenceH?: number, methods?: MethodId[] }} [options]
 * @returns {{
 *   referenceH: number,
 *   evaluatedCount: number,
 *   skipped: Array<{ id: string, title: string, reason: string }>,
 *   methods: Array<{
 *     method: MethodId,
 *     medianError: number | null,
 *     winCount: number,
 *     meanOrderDeviation: number | null,
 *     evaluatedCount: number,
 *   }>,
 * }}
 */
export function benchmarkMethods(examples, options = {}) {
  const referenceH =
    typeof options.referenceH === 'number' &&
    Number.isFinite(options.referenceH) &&
    options.referenceH > 0
      ? options.referenceH
      : 0.01;

  const methods = /** @type {MethodId[]} */ (
    options.methods ?? listMethods().map((m) => m.id)
  );

  /** @type {Array<{ id: string, title: string, reason: string }>} */
  const skipped = [];
  /** @type {Record<string, { errors: number[], wins: number, deviations: number[] }>} */
  const stats = Object.fromEntries(
    methods.map((m) => [m, { errors: [], wins: 0, deviations: [] }])
  );

  let evaluatedCount = 0;

  for (const ex of examples) {
    if (ex.expectedStatus !== 'valid') {
      skipped.push({
        id: ex.id,
        title: ex.title,
        reason: `Skipped (${ex.expectedStatus})`,
      });
      continue;
    }

    const summary = summarizeMethodPerformance(
      ex.expression,
      ex.x,
      referenceH,
      methods
    );
    const hasAnyValid = summary.some((s) => s.errorAtCurrentH !== null);
    if (!hasAnyValid) {
      skipped.push({
        id: ex.id,
        title: ex.title,
        reason: 'No valid error metrics at reference h.',
      });
      continue;
    }

    evaluatedCount += 1;
    for (const s of summary) {
      const bucket = stats[s.method];
      if (s.errorAtCurrentH !== null) {
        bucket.errors.push(s.errorAtCurrentH);
      }
      if (s.rank === 1) {
        bucket.wins += 1;
      }
      if (s.observedOrder !== null) {
        bucket.deviations.push(Math.abs(s.observedOrder - s.expectedOrder));
      }
    }
  }

  const methodAggregates = methods.map((method) => {
    const bucket = stats[method];
    const meanOrderDeviation =
      bucket.deviations.length > 0
        ? bucket.deviations.reduce((a, b) => a + b, 0) /
          bucket.deviations.length
        : null;

    return {
      method,
      medianError: median(bucket.errors),
      winCount: bucket.wins,
      meanOrderDeviation,
      evaluatedCount: bucket.errors.length,
    };
  });

  return {
    referenceH,
    evaluatedCount,
    skipped,
    methods: methodAggregates,
  };
}
