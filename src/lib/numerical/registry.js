/**
 * @fileoverview Method registry (plugin architecture) for numerical differentiation.
 * Built-in methods (forward, backward, central, div1, div2) are registered at module load.
 * Custom methods can be registered via `registerMethod(def)` with strict validation.
 */

const ID_PATTERN = /^[a-z][a-z0-9_-]{0,31}$/;

/**
 * @typedef {Object} MethodDefinition
 * @property {string} id - Unique identifier matching /^[a-z][a-z0-9_-]{0,31}$/.
 * @property {string} label - Human-readable method name.
 * @property {number} order - Positive integer accuracy order (e.g. 1, 2, 4).
 * @property {number[]} stencil - Sample point offsets in units of h (e.g. [-1, 1]).
 * @property {(fnEval: (xVal: number) => number, x: number, h: number) => number} evaluate - Computes derivative estimate.
 * @property {string} formulaLatex - KaTeX/LaTeX representation of the formula.
 * @property {string[]} [stencilLabels] - Optional display labels matching stencil offsets.
 */

/** @type {Map<string, MethodDefinition>} */
const registry = new Map();

/**
 * Validate and register a numerical differentiation method definition.
 *
 * @param {MethodDefinition} def
 * @returns {MethodDefinition}
 */
export function registerMethod(def) {
  if (!def || typeof def !== 'object') {
    throw new TypeError('Method definition must be a non-null object.');
  }
  if (typeof def.id !== 'string' || !ID_PATTERN.test(def.id)) {
    throw new Error(
      `Invalid method id "${String(def.id)}": must match ${ID_PATTERN.toString()}.`
    );
  }
  if (registry.has(def.id)) {
    throw new Error(`Method "${def.id}" is already registered.`);
  }
  if (typeof def.label !== 'string' || !def.label.trim()) {
    throw new Error('Method label must be a non-empty string.');
  }
  if (!Number.isInteger(def.order) || def.order < 1) {
    throw new Error('Method order must be a positive integer.');
  }
  if (
    !Array.isArray(def.stencil) ||
    def.stencil.length === 0 ||
    !def.stencil.every((offset) => typeof offset === 'number' && Number.isFinite(offset))
  ) {
    throw new Error('Method stencil must be a non-empty array of finite numbers.');
  }
  if (typeof def.evaluate !== 'function') {
    throw new Error('Method evaluate must be a function.');
  }
  if (typeof def.formulaLatex !== 'string' || !def.formulaLatex.trim()) {
    throw new Error('Method formulaLatex must be a non-empty string.');
  }

  const normalized = Object.freeze({
    id: def.id,
    label: def.label.trim(),
    order: def.order,
    stencil: Object.freeze([...def.stencil]),
    evaluate: def.evaluate,
    formulaLatex: def.formulaLatex,
    stencilLabels: Array.isArray(def.stencilLabels)
      ? Object.freeze([...def.stencilLabels])
      : undefined,
  });

  registry.set(normalized.id, normalized);
  return normalized;
}

/**
 * Look up a registered method definition by id.
 * @param {string} id
 * @returns {MethodDefinition | undefined}
 */
export function getMethod(id) {
  return registry.get(id);
}

/**
 * List all currently registered method definitions in registration order.
 * @returns {MethodDefinition[]}
 */
export function listMethods() {
  return Array.from(registry.values());
}

/**
 * Unregister a method by id (primarily for unit tests).
 * @param {string} id
 * @returns {boolean}
 */
export function unregisterMethod(id) {
  return registry.delete(id);
}

// Register the five built-in methods at module load.
registerMethod({
  id: 'forward',
  label: 'Forward Difference',
  order: 1,
  stencil: [0, 1],
  stencilLabels: ['x0', 'x0 + h'],
  formulaLatex: '\\frac{f(x_0 + h) - f(x_0)}{h}',
  evaluate: (fnEval, x, h) => (fnEval(x + h) - fnEval(x)) / h,
});

registerMethod({
  id: 'backward',
  label: 'Backward Difference',
  order: 1,
  stencil: [-1, 0],
  stencilLabels: ['x0 - h', 'x0'],
  formulaLatex: '\\frac{f(x_0) - f(x_0 - h)}{h}',
  evaluate: (fnEval, x, h) => (fnEval(x) - fnEval(x - h)) / h,
});

registerMethod({
  id: 'central',
  label: 'Central Difference',
  order: 2,
  stencil: [-1, 1],
  stencilLabels: ['x0 - h', 'x0 + h'],
  formulaLatex: '\\frac{f(x_0 + h) - f(x_0 - h)}{2h}',
  evaluate: (fnEval, x, h) => (fnEval(x + h) - fnEval(x - h)) / (2 * h),
});

registerMethod({
  id: 'div1',
  label: '1st Divided Difference',
  order: 1,
  stencil: [0, 1],
  stencilLabels: ['x0', 'x1 = x0 + h'],
  formulaLatex: 'f[x_0, x_1] = \\frac{f(x_1) - f(x_0)}{x_1 - x_0}',
  evaluate: (fnEval, x, h) => (fnEval(x + h) - fnEval(x)) / h,
});

registerMethod({
  id: 'div2',
  label: '2nd Divided Difference',
  order: 2,
  stencil: [0, 1, 2],
  stencilLabels: ['x0', 'x1 = x0 + h', 'x2 = x0 + 2h'],
  formulaLatex: 'f[x_0, x_1] + f[x_0, x_1, x_2](x - x_1)',
  evaluate: (fnEval, x, h) => {
    const y0 = fnEval(x);
    const y1 = fnEval(x + h);
    const y2 = fnEval(x + 2 * h);
    const f01 = (y1 - y0) / h;
    const f12 = (y2 - y1) / h;
    const f012 = (f12 - f01) / (2 * h);
    return f01 - h * f012;
  },
});
