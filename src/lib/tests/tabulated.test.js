import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { computeTabulated } from '../numerical/tabulated.js';
import { parseTabulatedCsv } from '../numerical/csvParser.js';
import { datasets } from '../../data/datasets.js';

describe('computeTabulated() — uniform & non-uniform tabulated differentiation', () => {
  it('computes exact derivatives on uniform spacing (DS-01 and DS-04)', () => {
    const ds1 = datasets.uniformQuadratic;
    const idx1 = ds1.points.findIndex((p) => p.x === ds1.recommendedEvaluation);
    const out1 = computeTabulated(ds1.points, idx1, ['forward', 'backward', 'central'], {
      exact: ds1.expectedDerivative,
    });

    expect(out1.valid).toBe(true);
    expect(out1.spacing).toBe('uniform');
    const central1 = out1.results.find((r) => r.method === 'central');
    expect(central1?.error).toBeUndefined();
    expect(central1?.value).toBeCloseTo(0, 12);
    expect(central1?.absError).toBeCloseTo(0, 12);

    const ds4 = datasets.positionTimeUniform;
    const idx4 = ds4.points.findIndex((p) => p.x === ds4.recommendedEvaluation);
    const out4 = computeTabulated(ds4.points, idx4, ['forward', 'backward', 'central'], {
      exact: ds4.expectedDerivative,
    });
    expect(out4.valid).toBe(true);
    expect(out4.results.find((r) => r.method === 'forward')?.value).toBeCloseTo(8, 12);
    expect(out4.results.find((r) => r.method === 'backward')?.value).toBeCloseTo(6, 12);
    expect(out4.results.find((r) => r.method === 'central')?.value).toBeCloseTo(7, 12);
  });

  it('uses the 3-point non-uniform central formula and beats naive 2h averaging', () => {
    // DS-02: y = x^2 at nodes [0, 1, 3], evaluate at x = 1 (h- = 1, h+ = 2)
    const ds2 = datasets.unequalQuadratic;
    const out2 = computeTabulated(ds2.points, 1, ['forward', 'backward', 'central'], {
      exact: ds2.expectedDerivative,
    });

    expect(out2.valid).toBe(true);
    expect(out2.spacing).toBe('unequal');
    const central2 = out2.results.find((r) => r.method === 'central');
    expect(central2?.error).toBeUndefined();
    expect(central2?.value).toBeCloseTo(2, 12);
    expect(central2?.absError).toBeLessThan(1e-12);

    // Naive (y_{i+1} - y_{i-1}) / (x_{i+1} - x_{i-1}) gives (9 - 0) / 3 = 3 (error = 1)
    const naive2 = (9 - 0) / (3 - 0);
    expect(Math.abs((central2?.value ?? NaN) - 2)).toBeLessThan(Math.abs(naive2 - 2));

    // DS-05: s(t) = t^2 + 3t at nodes [0, 1, 3, 4], evaluate at t = 1 (exact = 5)
    const ds5 = datasets.positionTimeUnequal;
    const out5 = computeTabulated(ds5.points, 1, ['central'], {
      exact: ds5.expectedDerivative,
    });
    const central5 = out5.results[0];
    expect(central5.value).toBeCloseTo(5, 12);
    const naive5 = (18 - 0) / (3 - 0); // 6 (error = 1)
    expect(Math.abs(central5.value - 5)).toBeLessThan(Math.abs(naive5 - 5));
  });

  it('returns clear unavailable errors at boundary rows without silent NaN', () => {
    const pts = datasets.uniformQuadratic.points;

    const firstRow = computeTabulated(pts, 0, ['forward', 'backward', 'central']);
    expect(firstRow.valid).toBe(true);
    expect(firstRow.results.find((r) => r.method === 'forward')?.error).toBeUndefined();
    expect(firstRow.results.find((r) => r.method === 'backward')?.error).toMatch(/first row/i);
    expect(firstRow.results.find((r) => r.method === 'central')?.error).toMatch(/boundary/i);

    const lastRow = computeTabulated(pts, pts.length - 1, ['forward', 'backward', 'central']);
    expect(lastRow.valid).toBe(true);
    expect(lastRow.results.find((r) => r.method === 'backward')?.error).toBeUndefined();
    expect(lastRow.results.find((r) => r.method === 'forward')?.error).toMatch(/last row/i);
    expect(lastRow.results.find((r) => r.method === 'central')?.error).toMatch(/boundary/i);
  });

  it('sorts unsorted input points by x before computing', () => {
    const unsorted = [
      { x: 3, y: 9 },
      { x: 0, y: 0 },
      { x: 1, y: 1 },
    ];
    const out = computeTabulated(unsorted, 1, ['central'], { exact: 2 });
    expect(out.valid).toBe(true);
    expect(out.points.map((p) => p.x)).toEqual([0, 1, 3]);
    expect(out.results[0].value).toBeCloseTo(2, 12);
  });

  it('rejects duplicate x values with a clear error', () => {
    const dup = [
      { x: 0, y: 0 },
      { x: 1, y: 1 },
      { x: 1, y: 2 },
      { x: 2, y: 4 },
    ];
    const out = computeTabulated(dup, 1, ['forward', 'backward', 'central']);
    expect(out.valid).toBe(false);
    expect(out.errors.some((e) => /Duplicate x/i.test(e))).toBe(true);
  });

  it('parses and evaluates every shipped dataset without errors', () => {
    for (const ds of Object.values(datasets)) {
      const idx = ds.points.findIndex((p) => p.x === ds.recommendedEvaluation);
      expect(idx).toBeGreaterThanOrEqual(0);
      const out = computeTabulated(ds.points, idx, ['forward', 'backward', 'central']);
      expect(out.valid).toBe(true);
      expect(out.errors).toEqual([]);
      for (const res of out.results) {
        expect(res.error).toBeUndefined();
        expect(Number.isFinite(res.value)).toBe(true);
      }
    }
  });

  it('rejects duplicate_x_invalid.csv via computeTabulated with a clear error', () => {
    const csvPath = path.resolve(
      process.cwd(),
      'public/datasets/duplicate_x_invalid.csv'
    );
    const csvText = fs.readFileSync(csvPath, 'utf8');
    const parsed = parseTabulatedCsv(csvText);
    expect(parsed.valid).toBe(true);

    const out = computeTabulated(parsed.points, 0, ['forward', 'backward', 'central']);
    expect(out.valid).toBe(false);
    expect(out.errors.some((e) => /Duplicate x/i.test(e))).toBe(true);
  });

  it('handles missing_value_invalid.csv cleanly without crashing', () => {
    const csvPath = path.resolve(
      process.cwd(),
      'public/datasets/missing_value_invalid.csv'
    );
    const csvText = fs.readFileSync(csvPath, 'utf8');
    const parsed = parseTabulatedCsv(csvText);
    expect(parsed.valid).toBe(false);
    expect(parsed.errors.some((e) => /Row 3/i.test(e))).toBe(true);

    const out = computeTabulated(parsed.points, 0, ['forward', 'backward', 'central']);
    expect(out.valid).toBe(false);
    expect(out.errors.length).toBeGreaterThan(0);
  });
});
