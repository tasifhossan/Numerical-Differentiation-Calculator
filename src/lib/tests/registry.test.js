import { afterEach, describe, expect, it } from 'vitest';
import {
  getMethod,
  listMethods,
  registerMethod,
  unregisterMethod,
} from '../numerical/registry.js';
import { compute } from '../numerical/compute.js';
import { errorSeries } from '../numerical/errorSeries.js';
import { analyzeError } from '../numerical/analyzeError.js';

const CUSTOM_ID = 'central5';

afterEach(() => {
  unregisterMethod(CUSTOM_ID);
});

describe('Method registry (plugin architecture)', () => {
  it('registers all five built-in methods and matches exact reference values', () => {
    const ids = listMethods().map((m) => m.id);
    expect(ids).toEqual(['forward', 'backward', 'central', 'div1', 'div2']);

    expect(compute('x^2', 2, 0.1, 'forward').value).toBeCloseTo(4.1, 12);
    expect(compute('x^2', 2, 0.1, 'backward').value).toBeCloseTo(3.9, 12);
    expect(compute('x^2', 2, 0.1, 'central').value).toBeCloseTo(4.0, 12);
    expect(compute('x^2', 2, 0.1, 'div1').value).toBeCloseTo(4.1, 12);
    expect(compute('3*x^2 - 5*x + 7', 2, 0.25, 'div2').value).toBeCloseTo(7, 12);
  });

  it('supports registering a five-point O(h^4) central difference through compute and errorSeries', () => {
    registerMethod({
      id: CUSTOM_ID,
      label: '5-Point Central Difference',
      order: 4,
      stencil: [-2, -1, 1, 2],
      formulaLatex:
        '\\frac{-f(x_0+2h) + 8f(x_0+h) - 8f(x_0-h) + f(x_0-2h)}{12h}',
      evaluate: (fnEval, x, h) =>
        (-fnEval(x + 2 * h) +
          8 * fnEval(x + h) -
          8 * fnEval(x - h) +
          fnEval(x - 2 * h)) /
        (12 * h),
    });

    expect(getMethod(CUSTOM_ID)?.order).toBe(4);

    const res = compute('sin(x)', 1, 0.1, /** @type {any} */ (CUSTOM_ID));
    expect(res.error).toBeUndefined();
    expect(res.samplePoints).toHaveLength(4);
    expect(res.value).toBeCloseTo(Math.cos(1), 5);

    const series = errorSeries('sin(x)', 1, CUSTOM_ID);
    expect(series.length).toBeGreaterThan(10);

    // Check observed order in the truncation-dominated region (h >= 0.01)
    const analysis = analyzeError('sin(x)', 1, CUSTOM_ID, {
      hRef: 1e-3,
      factor: 10,
    });
    expect(analysis.expectedOrder).toBe(4);
    expect(analysis.order.slope).not.toBeNull();
    expect(analysis.order.slope).toBeCloseTo(4, 0);
  });

  it('rejects duplicate ids and invalid definitions, and unregister cleans up', () => {
    expect(() =>
      registerMethod({
        id: 'forward',
        label: 'Duplicate',
        order: 1,
        stencil: [0, 1],
        formulaLatex: 'x',
        evaluate: () => 0,
      })
    ).toThrow(/already registered/i);

    expect(() =>
      registerMethod({
        id: 'Bad ID!',
        label: 'Invalid ID',
        order: 1,
        stencil: [0, 1],
        formulaLatex: 'x',
        evaluate: () => 0,
      })
    ).toThrow(/Invalid method id/i);

    expect(() =>
      registerMethod({
        id: CUSTOM_ID,
        label: 'Bad Order',
        order: 0,
        stencil: [0, 1],
        formulaLatex: 'x',
        evaluate: () => 0,
      })
    ).toThrow(/positive integer/i);

    expect(() =>
      registerMethod({
        id: CUSTOM_ID,
        label: 'Bad Stencil',
        order: 2,
        stencil: [NaN],
        formulaLatex: 'x',
        evaluate: () => 0,
      })
    ).toThrow(/finite numbers/i);

    registerMethod({
      id: CUSTOM_ID,
      label: 'Temp',
      order: 2,
      stencil: [-1, 1],
      formulaLatex: 'x',
      evaluate: (f, x, h) => (f(x + h) - f(x - h)) / (2 * h),
    });
    expect(getMethod(CUSTOM_ID)).toBeDefined();
    expect(unregisterMethod(CUSTOM_ID)).toBe(true);
    expect(getMethod(CUSTOM_ID)).toBeUndefined();
  });
});
