import { describe, expect, it } from 'vitest';
import {
  buildStencilFrames,
  DEFAULT_STENCIL_H_SEQUENCE,
} from '../stencilFrames.js';

describe('stencilFrames.js — buildStencilFrames()', () => {
  it('decreases h monotonically and decreases error for forward and central on sin(x)', () => {
    for (const method of /** @type {const} */ (['forward', 'central'])) {
      const frames = buildStencilFrames({
        fn: 'sin(x)',
        x0: 1,
        method,
        hValues: DEFAULT_STENCIL_H_SEQUENCE,
      });

      expect(frames).toHaveLength(DEFAULT_STENCIL_H_SEQUENCE.length);

      for (let i = 1; i < frames.length; i += 1) {
        expect(frames[i].h).toBeLessThan(frames[i - 1].h);
        expect(frames[i].absError).not.toBeNull();
        expect(frames[i - 1].absError).not.toBeNull();
        expect(/** @type {number} */ (frames[i].absError)).toBeLessThan(
          /** @type {number} */ (frames[i - 1].absError)
        );
      }
    }
  });

  it('generates 3-point parabola points for div2', () => {
    const frames = buildStencilFrames({
      fn: 'sin(x)',
      x0: 1,
      method: 'div2',
      hValues: [0.5, 0.1],
    });
    expect(frames[0].samplePoints).toHaveLength(3);
    expect(frames[0].parabolaPoints?.length).toBeGreaterThan(10);
  });
});
