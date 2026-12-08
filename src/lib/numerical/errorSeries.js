/**
 * Error vs Step Size Analysis
 * Generates real numerical error data for all methods.
 *
 * Each point is { h, absError, rawError }:
 *   absError - clamped to PLOT_FLOOR (1e-17) so it is safe on a log axis
 *   rawError - the true |D - f'| exactly as measured (may be 0)
 * The UI keeps using { h, absError }; the analysis uses rawError.
 */

import { computeExactDerivative } from "./compute.js";
import { runMethod } from "./methods.js";
import { evaluateReal, parseAndValidate } from "./parser.js";
import { getMethod } from "./registry.js";
import { clampForLog } from "./errorAnalysis.js";

const DEFAULT_COUNT = 53; // 53 points -> h = 10^(-k/4), k = 4..56

/**
 * Check whether the required stencil points for a registered method
 * are distinguishable in floating-point arithmetic.
 */
function hasValidStencil(x, h, method) {
  const def = getMethod(method);
  if (!def) return false;
  const coords = def.stencil.map((offset) => x + offset * h);
  if (!coords.every(Number.isFinite)) return false;
  return new Set(coords).size === coords.length;
}

/**
 * Generate error data from h = 1e-1 to h = 1e-14 (largest h first).
 *
 * @param {string} fnString
 * @param {number} x
 * @param {string} method
 * @param {number} count
 * @returns {{h: number, absError: number, rawError: number}[]}
 */
export function errorSeries(fnString, x, method, count = DEFAULT_COUNT) {
  if (
    typeof fnString !== "string" ||
    !fnString.trim() ||
    typeof x !== "number" ||
    !Number.isFinite(x) ||
    !getMethod(method)
  ) {
    return [];
  }

  const parsed = parseAndValidate(fnString);
  if (!parsed.ok) {
    return [];
  }

  const centerEval = evaluateReal(parsed.compiled, x);
  if (!centerEval.ok) {
    return [];
  }

  // Compute exact derivative once per series call instead of per h
  const exact = computeExactDerivative(parsed.node, x);
  if (exact === undefined) {
    return [];
  }

  if (!Number.isInteger(count) || count < 2) {
    count = DEFAULT_COUNT;
  }

  const series = [];

  for (let i = 0; i < count; i++) {
    // Geometrically spaced: exponent -1 ... -14 in equal steps.
    const exponent = -1 - (13 * i) / (count - 1);

    const h = Math.pow(10, exponent);

    // Skip unusable floating-point stencil points.
    if (!hasValidStencil(x, h, method)) {
      continue;
    }

    const methodResult = runMethod(parsed.compiled, x, h, /** @type {import('@/lib/contracts').MethodId} */ (method));

    if (methodResult.ok) {
      const rawError = Math.abs(methodResult.value - exact);
      if (Number.isFinite(rawError) && rawError >= 0) {
        series.push({
          h,
          // Exact zeros would vanish on a log axis -> clamp (display only).
          absError: clampForLog(rawError),
          rawError,
        });
      }
    }
  }

  return series;
}
