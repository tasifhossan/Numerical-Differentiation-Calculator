/**
 * @fileoverview Single numerical engine adapter for the UI and visualization layer.
 * Teammates implementing the real numerical core and error analysis only need to
 * replace the imports in this file.
 */

import { compute as numericalCompute, computeExactDerivative } from './numerical/compute.js';
import { errorSeries as numericalErrorSeries } from './numerical/errorSeries.js';
import {
  analyzeError as numericalAnalyzeError,
  recommendH as numericalRecommendH,
} from './numerical/analyzeError.js';
import { computeTabulated as numericalComputeTabulated } from './numerical/tabulated.js';
import {
  benchmarkMethods as numericalBenchmarkMethods,
  summarizeMethodPerformance as numericalSummarizePerformance,
} from './numerical/performance.js';
import { evaluateReal, parseAndValidate } from './numerical/parser.js';
import {
  getMethod as registryGetMethod,
  listMethods as registryListMethods,
  registerMethod as registryRegisterMethod,
  unregisterMethod as registryUnregisterMethod,
} from './numerical/registry.js';

/** @typedef {import('./contracts').MethodId} MethodId */
/** @typedef {import('./contracts').DiffResult} DiffResult */
/** @typedef {import('./contracts').ErrorSeriesPoint} ErrorSeriesPoint */

/**
 * Validate and compile a user function expression using the numerical engine's parser.
 * @param {string} fnString
 * @returns {{ ok: true, node: import('mathjs').MathNode, compiled: import('mathjs').EvalFunction } | { ok: false, error: string }}
 */
export function validateExpression(fnString) {
  return parseAndValidate(fnString);
}

/**
 * Safely evaluate a compiled expression at `xVal`, returning a finite real or error.
 * @param {import('mathjs').EvalFunction} compiled
 * @param {number} xVal
 * @returns {{ ok: true, value: number } | { ok: false, error: string }}
 */
export function evaluateExpression(compiled, xVal) {
  return evaluateReal(compiled, xVal);
}

/**
 * Compute exact symbolic derivative f'(x) when available.
 * @param {import('mathjs').MathNode} node
 * @param {number} x
 * @returns {number | undefined}
 */
export function exactDerivative(node, x) {
  return computeExactDerivative(node, x);
}

/**
 * Compute a numerical derivative approximation for f(x) at x with step size h.
 * @param {string} fnString - Mathematical expression in x.
 * @param {number} x - Evaluation point x0.
 * @param {number} h - Step size h > 0.
 * @param {MethodId} method - Numerical differentiation method.
 * @returns {DiffResult}
 */
export function compute(fnString, x, h, method) {
  return numericalCompute(fnString, x, h, method);
}

/**
 * Generate an error-vs-step-size convergence series from h = 1e-1 down to 1e-14.
 * @param {string} fnString - Mathematical expression in x.
 * @param {number} x - Evaluation point x0.
 * @param {MethodId} method - Numerical differentiation method.
 * @param {number} [count] - Optional sample count.
 * @returns {ErrorSeriesPoint[]}
 */
export function errorSeries(fnString, x, method, count) {
  return numericalErrorSeries(fnString, x, method, count);
}

/**
 * Full error analysis: per-h truncation / round-off / total bound, theoretical
 * and empirical optimal h, observed convergence order, warnings.
 * @param {string} fnString
 * @param {number} x
 * @param {MethodId} method
 */
export function analyzeError(fnString, x, method) {
  return numericalAnalyzeError(fnString, x, method);
}

/**
 * "Recommended h" card: { theoretical, empirical, robustEmpirical, source, observedOrder }.
 * @param {string} fnString
 * @param {number} x
 * @param {MethodId} method
 */
export function recommendH(fnString, x, method) {
  return numericalRecommendH(fnString, x, method);
}

/**
 * Estimate derivatives from tabulated (x, y) data at `targetIndex`.
 * @param {Array<{ x: number, y: number }>} points
 * @param {number} targetIndex
 * @param {Array<'forward' | 'backward' | 'central'>} [methods]
 * @param {{ exact?: number | null }} [options]
 */
export function differentiateTabulated(points, targetIndex, methods, options) {
  return numericalComputeTabulated(points, targetIndex, methods, options);
}

/**
 * Summarize performance statistics per method at (fn, x0, h).
 * @param {string} fn
 * @param {number} x0
 * @param {number} h
 * @param {MethodId[]} methods
 * @param {object} [options]
 */
export function summarizeMethodPerformance(fn, x0, h, methods, options) {
  return numericalSummarizePerformance(fn, x0, h, methods, options);
}

/**
 * Benchmark methods across valid examples from src/data/examples.js.
 * @param {Array<{ id: string, title: string, expression: string, x: number, h: number, expectedStatus: string }>} examples
 * @param {{ referenceH?: number, methods?: MethodId[] }} [options]
 */
export function benchmarkMethods(examples, options) {
  return numericalBenchmarkMethods(examples, options);
}

/**
 * Look up a registered method definition by id.
 * @param {string} id
 */
export function getRegisteredMethod(id) {
  return registryGetMethod(id);
}

/**
 * List all registered numerical differentiation methods.
 */
export function listRegisteredMethods() {
  return registryListMethods();
}

export { registryRegisterMethod as registerMethod, registryUnregisterMethod as unregisterMethod };
