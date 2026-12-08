/**
 * @fileoverview Five numerical differentiation methods and reusable stencil evaluator.
 *
 * Team-documented convention for Second Divided Difference (`div2`):
 * Raw f[x0, x1, x2] approximates f''(x0) / 2 rather than f'(x0). Because this
 * calculator compares O(h) and O(h^2) first-derivative approximations (and
 * plots the 3-point Newton quadratic P2(x)), `div2` returns P2'(x0):
 *
 *   P2'(x0) = f[x0, x1] - h * f[x0, x1, x2]
 *
 * where x1 = x0 + h and x2 = x0 + 2h. This is O(h^2)-accurate for f'(x0) and
 * matches the tangent slope of the Newton quadratic parabola drawn in the UI.
 */

import { evaluateReal } from './parser.js';
import { getMethod } from './registry.js';

/** @typedef {import('@/lib/contracts').MethodId} MethodId */
/** @typedef {import('@/lib/contracts').SamplePoint} SamplePoint */

/**
 * Evaluate all stencil points for a method and collect finite sample points.
 * If any stencil point is undefined, complex, or non-finite, evaluation fails
 * cleanly with the corresponding error message.
 *
 * @param {import('mathjs').EvalFunction} compiled
 * @param {Array<{ x: number, label: string }>} stencil
 * @returns {{ ok: true, samplePoints: SamplePoint[], ys: number[] } | { ok: false, samplePoints: SamplePoint[], error: string }}
 */
function evaluateStencil(compiled, stencil) {
  /** @type {SamplePoint[]} */
  const samplePoints = [];
  /** @type {number[]} */
  const ys = [];
  /** @type {string | null} */
  let firstError = null;

  for (const point of stencil) {
    if (!Number.isFinite(point.x)) {
      if (!firstError) {
        firstError = 'Stencil coordinate overflowed to a non-finite number.';
      }
      continue;
    }

    const evaluated = evaluateReal(compiled, point.x);
    if (evaluated.ok) {
      samplePoints.push({ x: point.x, y: evaluated.value, label: point.label });
      ys.push(evaluated.value);
    } else if (!firstError) {
      firstError = evaluated.error;
    }
  }

  if (firstError) {
    return { ok: false, samplePoints, error: firstError };
  }

  return { ok: true, samplePoints, ys };
}

/**
 * Evaluate a single differentiation method on a compiled expression using the registry.
 *
 * @param {import('mathjs').EvalFunction} compiled
 * @param {number} x
 * @param {number} h
 * @param {MethodId | string} method
 * @returns {{ ok: true, value: number, samplePoints: SamplePoint[] } | { ok: false, samplePoints: SamplePoint[], error: string }}
 */
export function runMethod(compiled, x, h, method) {
  const def = getMethod(method);
  if (!def) {
    return {
      ok: false,
      samplePoints: [],
      error: `Unsupported method: ${String(method)}`,
    };
  }

  const stencil = def.stencil.map((offset, idx) => ({
    x: x + offset * h,
    label:
      def.stencilLabels?.[idx] ??
      (offset === 0 ? 'x0' : `x0 ${offset > 0 ? '+' : '-'} ${Math.abs(offset)}h`),
  }));

  const stencilResult = evaluateStencil(compiled, stencil);
  if (!stencilResult.ok) {
    return {
      ok: false,
      samplePoints: stencilResult.samplePoints,
      error: stencilResult.error,
    };
  }

  // Provide exact pre-evaluated ys by coordinate lookup so def.evaluate
  // runs without re-evaluating math.js for already-checked stencil points.
  const yByOffset = new Map(def.stencil.map((off, i) => [x + off * h, stencilResult.ys[i]]));
  const fnEval = (xVal) => {
    const cached = yByOffset.get(xVal);
    if (cached !== undefined) return cached;
    const res = evaluateReal(compiled, xVal);
    if (!res.ok) throw new Error(res.error);
    return res.value;
  };

  let value;
  try {
    value = def.evaluate(fnEval, x, h);
  } catch (err) {
    return {
      ok: false,
      samplePoints: stencilResult.samplePoints,
      error: err instanceof Error ? err.message : 'Method evaluation failed.',
    };
  }

  if (!Number.isFinite(value)) {
    return {
      ok: false,
      samplePoints: stencilResult.samplePoints,
      error: 'Computed derivative overflowed or resulted in NaN.',
    };
  }

  return {
    ok: true,
    value,
    samplePoints: stencilResult.samplePoints,
  };
}
