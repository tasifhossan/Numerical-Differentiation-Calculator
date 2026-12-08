/**
 * @fileoverview Pure numerical differentiation for tabulated (x, y) datasets.
 * Handles both uniform and non-uniform spacing using exact neighbor distances
 * (h-, h+) and the general 3-point non-uniform central difference formula.
 */

/** @typedef {import('@/lib/contracts').MethodId} MethodId */
/** @typedef {import('@/lib/contracts').SamplePoint} SamplePoint */
/** @typedef {import('@/lib/contracts').DiffResult} DiffResult */

/**
 * @typedef {DiffResult & { spacingLabel?: string }} TabulatedDiffResult
 */

/**
 * @typedef {Object} TabulatedOutput
 * @property {boolean} valid
 * @property {Array<{ x: number, y: number }>} points
 * @property {'uniform' | 'unequal' | 'insufficient-points'} spacing
 * @property {TabulatedDiffResult[]} results
 * @property {string[]} errors
 */

/**
 * Validate, sort by x, and reject duplicate x values.
 * @param {Array<{ x: number, y: number }>} input
 * @returns {{ valid: boolean, points: Array<{ x: number, y: number }>, errors: string[] }}
 */
function validateAndSortPoints(input) {
  if (!Array.isArray(input) || input.length < 2) {
    return {
      valid: false,
      points: [],
      errors: ['Dataset must contain at least two points.'],
    };
  }

  /** @type {string[]} */
  const errors = [];
  /** @type {Array<{ x: number, y: number }>} */
  const points = [];

  input.forEach((p, i) => {
    const xValid = Boolean(p) && typeof p.x === 'number' && Number.isFinite(p.x);
    const yValid = Boolean(p) && typeof p.y === 'number' && Number.isFinite(p.y);
    if (!xValid) errors.push(`Row ${i + 1}: x must be a finite number.`);
    if (!yValid) errors.push(`Row ${i + 1}: y must be a finite number.`);
    if (xValid && yValid) {
      points.push({ x: p.x, y: p.y });
    }
  });

  if (errors.length > 0) {
    return { valid: false, points: [], errors };
  }

  points.sort((a, b) => a.x - b.x);

  for (let i = 1; i < points.length; i += 1) {
    if (points[i].x === points[i - 1].x) {
      errors.push(`Duplicate x value: ${points[i].x}.`);
    }
  }

  if (errors.length > 0) {
    return { valid: false, points: [], errors };
  }

  return { valid: true, points, errors: [] };
}

/**
 * Classify spacing of sorted points as uniform or unequal.
 * @param {Array<{ x: number, y: number }>} points
 * @returns {'uniform' | 'unequal' | 'insufficient-points'}
 */
function detectSpacing(points) {
  if (points.length < 3) return 'insufficient-points';
  const steps = points.slice(1).map((p, i) => p.x - points[i].x);
  const scale = Math.max(1, ...steps.map(Math.abs));
  const tol = 1e-10 * scale;
  return steps.every((d) => Math.abs(d - steps[0]) <= tol)
    ? 'uniform'
    : 'unequal';
}

/**
 * Compute error metrics when a finite reference derivative is provided.
 * @param {number} value
 * @param {number | undefined} exact
 * @returns {{ exact?: number, absError?: number, relError?: number }}
 */
function computeReferenceErrors(value, exact) {
  if (typeof exact !== 'number' || !Number.isFinite(exact)) {
    return {};
  }
  const absError = Math.abs(value - exact);
  const relError =
    exact !== 0 && Number.isFinite(absError / Math.abs(exact))
      ? absError / Math.abs(exact)
      : undefined;
  return { exact, absError, relError };
}

/**
 * Estimate the first derivative from tabulated (x, y) data at `targetIndex`
 * (in the x-sorted points array) for the requested methods.
 *
 * @param {Array<{ x: number, y: number }>} pointsInput
 * @param {number} targetIndex
 * @param {Array<'forward' | 'backward' | 'central'>} [methods]
 * @param {{ exact?: number | null }} [options]
 * @returns {TabulatedOutput}
 */
export function computeTabulated(
  pointsInput,
  targetIndex,
  methods = ['forward', 'backward', 'central'],
  options = {}
) {
  const validated = validateAndSortPoints(pointsInput);
  if (!validated.valid) {
    return {
      valid: false,
      points: [],
      spacing: 'insufficient-points',
      results: [],
      errors: validated.errors,
    };
  }

  const points = validated.points;
  const spacing = detectSpacing(points);

  if (
    !Number.isInteger(targetIndex) ||
    targetIndex < 0 ||
    targetIndex >= points.length
  ) {
    return {
      valid: false,
      points,
      spacing,
      results: [],
      errors: [
        `Target index ${targetIndex} is out of bounds (0..${points.length - 1}).`,
      ],
    };
  }

  const exact =
    typeof options.exact === 'number' && Number.isFinite(options.exact)
      ? options.exact
      : undefined;

  const p0 = points[targetIndex];
  /** @type {TabulatedDiffResult[]} */
  const results = [];

  for (const method of methods) {
    if (method === 'forward') {
      if (targetIndex >= points.length - 1) {
        results.push({
          method: 'forward',
          x: p0.x,
          h: NaN,
          value: NaN,
          samplePoints: [{ x: p0.x, y: p0.y, label: 'x_i' }],
          exact,
          error: 'Unavailable at the last row (no forward neighbor x_{i+1}).',
        });
        continue;
      }

      const pNext = points[targetIndex + 1];
      const hPlus = pNext.x - p0.x;
      const value = (pNext.y - p0.y) / hPlus;
      results.push({
        method: 'forward',
        x: p0.x,
        h: hPlus,
        spacingLabel: `h+ = ${Number(hPlus.toPrecision(4))}`,
        value,
        samplePoints: [
          { x: p0.x, y: p0.y, label: 'x_i' },
          { x: pNext.x, y: pNext.y, label: 'x_{i+1}' },
        ],
        ...computeReferenceErrors(value, exact),
      });
    } else if (method === 'backward') {
      if (targetIndex <= 0) {
        results.push({
          method: 'backward',
          x: p0.x,
          h: NaN,
          value: NaN,
          samplePoints: [{ x: p0.x, y: p0.y, label: 'x_i' }],
          exact,
          error: 'Unavailable at the first row (no backward neighbor x_{i-1}).',
        });
        continue;
      }

      const pPrev = points[targetIndex - 1];
      const hMinus = p0.x - pPrev.x;
      const value = (p0.y - pPrev.y) / hMinus;
      results.push({
        method: 'backward',
        x: p0.x,
        h: hMinus,
        spacingLabel: `h- = ${Number(hMinus.toPrecision(4))}`,
        value,
        samplePoints: [
          { x: pPrev.x, y: pPrev.y, label: 'x_{i-1}' },
          { x: p0.x, y: p0.y, label: 'x_i' },
        ],
        ...computeReferenceErrors(value, exact),
      });
    } else if (method === 'central') {
      if (targetIndex <= 0 || targetIndex >= points.length - 1) {
        results.push({
          method: 'central',
          x: p0.x,
          h: NaN,
          value: NaN,
          samplePoints: [{ x: p0.x, y: p0.y, label: 'x_i' }],
          exact,
          error:
            'Unavailable at boundary rows (requires both x_{i-1} and x_{i+1}).',
        });
        continue;
      }

      const pPrev = points[targetIndex - 1];
      const pNext = points[targetIndex + 1];
      const hMinus = p0.x - pPrev.x;
      const hPlus = pNext.x - p0.x;

      // General 3-point Lagrange / Newton divided-difference derivative at x_i:
      // f'(x_i) ≈ [h_-/(h_+(h_-+h_+))] y_{i+1} + [(h_+-h_-)/(h_- h_+)] y_i - [h_+/(h_-(h_-+h_+))] y_{i-1}
      const denom = hMinus + hPlus;
      const value =
        (hMinus / (hPlus * denom)) * pNext.y +
        ((hPlus - hMinus) / (hMinus * hPlus)) * p0.y -
        (hPlus / (hMinus * denom)) * pPrev.y;

      results.push({
        method: 'central',
        x: p0.x,
        h: (hMinus + hPlus) / 2,
        spacingLabel: `h- = ${Number(hMinus.toPrecision(4))}, h+ = ${Number(hPlus.toPrecision(4))}`,
        value,
        samplePoints: [
          { x: pPrev.x, y: pPrev.y, label: 'x_{i-1}' },
          { x: p0.x, y: p0.y, label: 'x_i' },
          { x: pNext.x, y: pNext.y, label: 'x_{i+1}' },
        ],
        ...computeReferenceErrors(value, exact),
      });
    }
  }

  return {
    valid: true,
    points,
    spacing,
    results,
    errors: [],
  };
}
