/**
 * @fileoverview Configuration file export/import helpers (schemaVersion: 1).
 * Validates expressions via `validateExpression` and methods via `getRegisteredMethod`.
 */

import { getRegisteredMethod, validateExpression } from './engine';

export const CONFIG_SCHEMA_VERSION = 1;
export const MAX_CONFIG_BYTES = 32 * 1024; // 32 KB
export const MIN_CONFIG_H = 1e-8;
export const MAX_CONFIG_H = 1;

const KNOWN_KEYS = new Set([
  'schemaVersion',
  'fn',
  'x0',
  'h',
  'methods',
  'showComparisonOverlay',
  'showSampleMarkers',
  'showGrid',
  'lineWidth',
]);

/**
 * @typedef {Object} CalculatorConfig
 * @property {number} schemaVersion
 * @property {string} fn
 * @property {number} x0
 * @property {number} h
 * @property {import('./contracts').MethodId[]} methods
 * @property {boolean} [showComparisonOverlay]
 * @property {boolean} [showSampleMarkers]
 * @property {boolean} [showGrid]
 * @property {number} [lineWidth]
 */

/**
 * Serialize store state into a versioned CalculatorConfig object.
 *
 * @param {{
 *   fn: string,
 *   x: number,
 *   h: number,
 *   methods: import('./contracts').MethodId[],
 *   showComparisonOverlay?: boolean,
 *   showSampleMarkers?: boolean,
 *   showGrid?: boolean,
 *   lineWidth?: number,
 * }} state
 * @returns {CalculatorConfig}
 */
export function exportConfig(state) {
  return {
    schemaVersion: CONFIG_SCHEMA_VERSION,
    fn: state.fn,
    x0: state.x,
    h: state.h,
    methods: [...state.methods],
    showComparisonOverlay: state.showComparisonOverlay ?? true,
    showSampleMarkers: state.showSampleMarkers ?? true,
    showGrid: state.showGrid ?? true,
    lineWidth: state.lineWidth ?? 2,
  };
}

/**
 * Parse and validate a configuration JSON string or object.
 *
 * @param {string | Record<string, unknown>} input
 * @returns {{ ok: true, config: CalculatorConfig, warnings: string[] } | { ok: false, errors: string[], warnings: string[] }}
 */
export function parseConfig(input) {
  /** @type {string[]} */
  const errors = [];
  /** @type {string[]} */
  const warnings = [];

  /** @type {Record<string, unknown>} */
  let rawObj;

  if (typeof input === 'string') {
    if (input.length > MAX_CONFIG_BYTES) {
      return {
        ok: false,
        errors: [
          `Config exceeds maximum size of ${MAX_CONFIG_BYTES} bytes.`,
        ],
        warnings,
      };
    }
    try {
      const parsed = JSON.parse(input);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return {
          ok: false,
          errors: ['Config JSON must be a plain object.'],
          warnings,
        };
      }
      rawObj = /** @type {Record<string, unknown>} */ (parsed);
    } catch (err) {
      return {
        ok: false,
        errors: [
          `Invalid JSON: ${err instanceof Error ? err.message : 'parse error'}`,
        ],
        warnings,
      };
    }
  } else if (input && typeof input === 'object' && !Array.isArray(input)) {
    rawObj = input;
  } else {
    return {
      ok: false,
      errors: ['Config input must be a JSON string or plain object.'],
      warnings,
    };
  }

  for (const key of Object.keys(rawObj)) {
    if (!KNOWN_KEYS.has(key)) {
      warnings.push(`Unknown config key "${key}" was ignored.`);
    }
  }

  if (rawObj.schemaVersion !== CONFIG_SCHEMA_VERSION) {
    errors.push(
      `Unsupported schemaVersion "${String(rawObj.schemaVersion)}"; expected ${CONFIG_SCHEMA_VERSION}.`
    );
  }

  if (typeof rawObj.fn !== 'string' || !rawObj.fn.trim()) {
    errors.push('Field "fn" must be a non-empty expression string.');
  } else {
    const exprCheck = validateExpression(rawObj.fn);
    if (!exprCheck.ok) {
      errors.push(`Invalid "fn": ${exprCheck.error}`);
    }
  }

  if (typeof rawObj.x0 !== 'number' || !Number.isFinite(rawObj.x0)) {
    errors.push('Field "x0" must be a finite number.');
  }

  if (
    typeof rawObj.h !== 'number' ||
    !Number.isFinite(rawObj.h) ||
    rawObj.h < MIN_CONFIG_H ||
    rawObj.h > MAX_CONFIG_H
  ) {
    errors.push(
      `Field "h" must be a finite number between ${MIN_CONFIG_H} and ${MAX_CONFIG_H}.`
    );
  }

  /** @type {import('./contracts').MethodId[]} */
  const validMethods = [];
  if (!Array.isArray(rawObj.methods) || rawObj.methods.length === 0) {
    errors.push('Field "methods" must be a non-empty array of method IDs.');
  } else {
    for (const id of rawObj.methods) {
      if (typeof id !== 'string' || !getRegisteredMethod(id)) {
        errors.push(`Unknown method ID "${String(id)}".`);
      } else if (!validMethods.includes(/** @type {import('./contracts').MethodId} */ (id))) {
        validMethods.push(/** @type {import('./contracts').MethodId} */ (id));
      }
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors, warnings };
  }

  const config = {
    schemaVersion: CONFIG_SCHEMA_VERSION,
    fn: /** @type {string} */ (rawObj.fn),
    x0: /** @type {number} */ (rawObj.x0),
    h: /** @type {number} */ (rawObj.h),
    methods: validMethods,
    showComparisonOverlay:
      typeof rawObj.showComparisonOverlay === 'boolean'
        ? rawObj.showComparisonOverlay
        : true,
    showSampleMarkers:
      typeof rawObj.showSampleMarkers === 'boolean'
        ? rawObj.showSampleMarkers
        : true,
    showGrid: typeof rawObj.showGrid === 'boolean' ? rawObj.showGrid : true,
    lineWidth:
      typeof rawObj.lineWidth === 'number' &&
      Number.isFinite(rawObj.lineWidth) &&
      rawObj.lineWidth > 0
        ? rawObj.lineWidth
        : 2,
  };

  return { ok: true, config, warnings };
}
