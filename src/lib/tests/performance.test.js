import { describe, expect, it } from 'vitest';
import {
  benchmarkMethods,
  summarizeMethodPerformance,
} from '../numerical/performance.js';
import { examples } from '../../data/examples.js';

describe('summarizeMethodPerformance() and benchmarkMethods()', () => {
  it('estimates observed order ~1 for O(h) methods and ~2 for O(h^2) methods on sin(x) at x0 = 1', () => {
    const res = summarizeMethodPerformance('sin(x)', 1, 0.01, [
      'forward',
      'backward',
      'central',
      'div1',
      'div2',
    ]);

    const byMethod = Object.fromEntries(res.map((r) => [r.method, r]));
    expect(byMethod.forward.observedOrder).toBeCloseTo(1, 1);
    expect(byMethod.backward.observedOrder).toBeCloseTo(1, 1);
    expect(byMethod.div1.observedOrder).toBeCloseTo(1, 1);
    expect(byMethod.central.observedOrder).toBeCloseTo(2, 1);
    expect(byMethod.div2.observedOrder).toBeCloseTo(2, 1);

    for (const item of res) {
      expect(item.orderOk).toBe(true);
      expect(item.status).toBe('ok');
      expect(item.minError).not.toBeNull();
      expect(item.hAtMinError).not.toBeNull();
      expect(item.errorAtCurrentH).not.toBeNull();
    }
  });

  it('does not let the round-off-dominated region corrupt the order fit', () => {
    const res = summarizeMethodPerformance('exp(x)', 0, 1e-12, ['central']);
    const central = res[0];
    // Even though current h = 1e-12 is deep in round-off, observedOrder is fitted
    // over the truncation-dominated region only and remains ~2.
    expect(central.observedOrder).not.toBeNull();
    expect(central.observedOrder).toBeCloseTo(2, 1);
    expect(central.orderOk).toBe(true);
  });

  it('returns null with a reason (never NaN) at an undefined point', () => {
    const res = summarizeMethodPerformance('1/x', 0, 0.01, [
      'forward',
      'central',
    ]);
    for (const item of res) {
      expect(item.status).toBe('unreliable');
      expect(item.reason).toBeTruthy();
      expect(item.observedOrder).toBeNull();
      expect(item.minError).toBeNull();
      expect(item.hAtMinError).toBeNull();
      expect(item.errorAtCurrentH).toBeNull();
      expect(item.rank).toBeNull();
    }
  });

  it('benchmarkMethods skips invalid/non-differentiable examples and aggregates valid ones', () => {
    const bench = benchmarkMethods(examples, { referenceH: 0.01 });
    expect(bench.evaluatedCount).toBe(8);
    expect(bench.skipped.map((s) => s.id)).toEqual(['EX-07', 'EX-10', 'EX-11']);

    const byMethod = Object.fromEntries(bench.methods.map((m) => [m.method, m]));
    expect(byMethod.central.winCount).toBeGreaterThan(0);
    expect(byMethod.central.medianError).not.toBeNull();
    expect(byMethod.forward.meanOrderDeviation).not.toBeNull();
  });

  it('keeps ranking stable on ties (forward and div1 have identical error)', () => {
    const res = summarizeMethodPerformance('sin(x)', 1, 0.01, [
      'forward',
      'div1',
      'central',
    ]);
    // central has smallest error -> rank 1; forward & div1 tie -> rank 2
    expect(res[2].rank).toBe(1);
    expect(res[0].rank).toBe(2);
    expect(res[1].rank).toBe(2);
  });
});
