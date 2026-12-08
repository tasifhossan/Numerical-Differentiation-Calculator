import { afterEach, describe, expect, it } from 'vitest';
import { GET, POST, PUT } from '../../app/api/differentiate/route.js';
import { resetRateLimitBuckets } from '../../lib/rateLimit.js';

afterEach(() => {
  resetRateLimitBuckets();
});

/**
 * Helper to construct a Request with JSON body.
 * @param {string} body
 */
function makePostRequest(body) {
  return new Request('http://localhost/api/differentiate', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body,
  });
}

describe('/api/differentiate route handler', () => {
  it('GET returns endpoint description and registered methods', async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.name).toBe('Numerical Differentiation API');
    expect(data.methods.map((m) => m.id)).toEqual([
      'forward',
      'backward',
      'central',
      'div1',
      'div2',
    ]);
  });

  it('POST computes results and optional errorAnalysis for valid input', async () => {
    const res = await POST(
      makePostRequest(
        JSON.stringify({
          fn: 'sin(x)',
          x0: 1,
          h: 0.01,
          methods: ['forward', 'central'],
          includeErrorAnalysis: true,
        })
      )
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.results).toHaveLength(2);
    expect(data.exactDerivative).toBeCloseTo(Math.cos(1), 12);
    expect(data.errorAnalysis).toHaveLength(2);
    expect(data.warnings).toEqual([]);
  });

  it('POST rejects invalid JSON, missing fn, unsafe expression, bad method, and oversized body', async () => {
    const badJson = await POST(makePostRequest('{bad json'));
    expect(badJson.status).toBe(400);

    const missingFn = await POST(
      makePostRequest(JSON.stringify({ x0: 1, h: 0.1 }))
    );
    expect(missingFn.status).toBe(400);

    const unsafeExpr = await POST(
      makePostRequest(JSON.stringify({ fn: 'import(1)', x0: 1, h: 0.1 }))
    );
    expect(unsafeExpr.status).toBe(400);

    const badMethod = await POST(
      makePostRequest(
        JSON.stringify({ fn: 'sin(x)', x0: 1, h: 0.1, methods: ['nope'] })
      )
    );
    expect(badMethod.status).toBe(400);

    const tooBig = await POST(makePostRequest('x'.repeat(20 * 1024)));
    expect(tooBig.status).toBe(400);
  });

  it('returns 405 for unsupported HTTP verbs like PUT', async () => {
    const res = await PUT();
    expect(res.status).toBe(405);
  });

  it('enforces best-effort per-IP rate limit (429 with Retry-After after 60 requests)', async () => {
    const body = JSON.stringify({
      fn: 'x^2',
      x0: 1,
      h: 0.1,
      methods: ['forward'],
    });
    for (let i = 0; i < 60; i += 1) {
      const okRes = await POST(
        new Request('http://localhost/api/differentiate', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-forwarded-for': '203.0.113.42',
          },
          body,
        })
      );
      expect(okRes.status).toBe(200);
    }

    const limitedRes = await POST(
      new Request('http://localhost/api/differentiate', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-forwarded-for': '203.0.113.42',
        },
        body,
      })
    );
    expect(limitedRes.status).toBe(429);
    expect(Number(limitedRes.headers.get('Retry-After'))).toBeGreaterThanOrEqual(1);
  });
});
