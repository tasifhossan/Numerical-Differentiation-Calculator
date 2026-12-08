import { describe, expect, it } from 'vitest';
import {
  CONFIG_SCHEMA_VERSION,
  exportConfig,
  MAX_CONFIG_BYTES,
  parseConfig,
} from '../config.js';

describe('config.js — exportConfig and parseConfig', () => {
  it('round-trips a valid configuration cleanly', () => {
    const exported = exportConfig({
      fn: 'sin(x) + 0.5*x^2',
      x: 1.5,
      h: 0.01,
      methods: ['forward', 'central'],
      showComparisonOverlay: true,
      showSampleMarkers: false,
      showGrid: true,
      lineWidth: 3,
    });

    expect(exported.schemaVersion).toBe(CONFIG_SCHEMA_VERSION);
    const json = JSON.stringify(exported, null, 2);
    const parsed = parseConfig(json);

    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.warnings).toEqual([]);
      expect(parsed.config).toEqual(exported);
    }
  });

  it('rejects bad schemaVersion, bad expression, out-of-range h, and unknown method id', () => {
    const badSchema = parseConfig({
      schemaVersion: 99,
      fn: 'sin(x)',
      x0: 1,
      h: 0.1,
      methods: ['forward'],
    });
    expect(badSchema.ok).toBe(false);

    const badExpr = parseConfig({
      schemaVersion: 1,
      fn: 'import(1)',
      x0: 1,
      h: 0.1,
      methods: ['forward'],
    });
    expect(badExpr.ok).toBe(false);

    const badH = parseConfig({
      schemaVersion: 1,
      fn: 'sin(x)',
      x0: 1,
      h: 1e-12,
      methods: ['forward'],
    });
    expect(badH.ok).toBe(false);

    const badMethod = parseConfig({
      schemaVersion: 1,
      fn: 'sin(x)',
      x0: 1,
      h: 0.1,
      methods: ['nonexistent'],
    });
    expect(badMethod.ok).toBe(false);
  });

  it('rejects oversized input and warns on unknown keys', () => {
    const oversized = ' '.repeat(MAX_CONFIG_BYTES + 10);
    const resBig = parseConfig(oversized);
    expect(resBig.ok).toBe(false);

    const withExtra = parseConfig({
      schemaVersion: 1,
      fn: 'cos(x)',
      x0: 0,
      h: 0.1,
      methods: ['central'],
      extraField: 123,
    });
    expect(withExtra.ok).toBe(true);
    expect(withExtra.warnings.some((w) => /extraField/.test(w))).toBe(true);
  });
});
