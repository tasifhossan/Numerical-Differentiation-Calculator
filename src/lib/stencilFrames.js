/**
 * @fileoverview Pure frame generator for conceptual stencil animations.
 * Built on the method registry and engine `compute()` without duplicating formulas.
 */

import { compute, getRegisteredMethod } from './engine';

/** @typedef {import('./contracts').MethodId} MethodId */
/** @typedef {import('./contracts').SamplePoint} SamplePoint */

export const DEFAULT_STENCIL_H_SEQUENCE = Object.freeze([
  1.0, 0.7, 0.45, 0.28, 0.16, 0.08, 0.04, 0.02,
]);

/**
 * @typedef {Object} StencilFrame
 * @property {number} index
 * @property {number} h
 * @property {number | null} value
 * @property {number | null} exact
 * @property {number | null} absError
 * @property {SamplePoint[]} samplePoints
 * @property {string} formulaLatex
 * @property {string} methodLabel
 * @property {Array<{ x: number, y: number }>} [parabolaPoints]
 */

/**
 * Sample Newton's 2nd-order interpolating parabola P2(t) through 3 points.
 * @param {SamplePoint[]} pts
 * @param {number} h
 * @returns {Array<{ x: number, y: number }>}
 */
function buildDiv2Parabola(pts, h) {
  if (pts.length !== 3) return [];
  const [p0, p1, p2] = pts;
  const d01 = (p1.y - p0.y) / (p1.x - p0.x);
  const d12 = (p2.y - p1.y) / (p2.x - p1.x);
  const d012 = (d12 - d01) / (p2.x - p0.x);

  const tMin = p0.x - 0.25 * h;
  const tMax = p2.x + 0.25 * h;
  const count = 35;
  const step = (tMax - tMin) / (count - 1);
  const out = [];
  for (let i = 0; i < count; i += 1) {
    const t = tMin + i * step;
    out.push({
      x: t,
      y: p0.y + d01 * (t - p0.x) + d012 * (t - p0.x) * (t - p1.x),
    });
  }
  return out;
}

/**
 * Generate sequential animation frames for a given method and step-size sequence.
 *
 * @param {{
 *   fn?: string,
 *   x0?: number,
 *   method?: MethodId,
 *   hValues?: readonly number[],
 * }} [options]
 * @returns {StencilFrame[]}
 */
export function buildStencilFrames({
  fn = 'sin(x)',
  x0 = 1,
  method = 'forward',
  hValues = DEFAULT_STENCIL_H_SEQUENCE,
} = {}) {
  const def = getRegisteredMethod(method);
  const formulaLatex = def?.formulaLatex ?? '';
  const methodLabel = def?.label ?? method;

  return hValues.map((h, index) => {
    const res = compute(fn, x0, h, method);
    const validValue =
      !res.error && Number.isFinite(res.value) ? res.value : null;
    const validExact =
      typeof res.exact === 'number' && Number.isFinite(res.exact)
        ? res.exact
        : null;
    const validErr =
      typeof res.absError === 'number' && Number.isFinite(res.absError)
        ? res.absError
        : null;

    const parabolaPoints =
      method === 'div2' && !res.error
        ? buildDiv2Parabola(res.samplePoints, h)
        : undefined;

    return {
      index,
      h,
      value: validValue,
      exact: validExact,
      absError: validErr,
      samplePoints: res.samplePoints,
      formulaLatex,
      methodLabel,
      parabolaPoints,
    };
  });
}
