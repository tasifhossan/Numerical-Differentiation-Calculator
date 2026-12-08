/**
 * @fileoverview URL query string permalink helpers for sharing and restoring
 * calculator state (fn, x, h, methods).
 */

import { METHOD_MAP } from './contracts';

/** @typedef {import('./contracts').MethodId} MethodId */

/**
 * Build a relative permalink URL (e.g. `/?fn=sin(x)&x=1&h=0.1&methods=forward,central`)
 * from calculator parameters.
 *
 * @param {{ fn: string, x: number, h: number, methods: MethodId[] }} state
 * @returns {string}
 */
export function buildPermalink({ fn, x, h, methods }) {
  const params = new URLSearchParams();
  params.set('fn', fn);
  params.set('x', String(x));
  params.set('h', String(h));
  params.set('methods', methods.join(','));
  return `/?${params.toString()}`;
}

/**
 * Parse and validate calculator state parameters from a URLSearchParams instance
 * or query string. Invalid or out-of-range fields are omitted.
 *
 * @param {URLSearchParams | string} searchParams
 * @returns {Partial<{ fn: string, x: number, h: number, methods: MethodId[] }>}
 */
export function parsePermalink(searchParams) {
  const params =
    typeof searchParams === 'string'
      ? new URLSearchParams(searchParams)
      : searchParams;

  /** @type {Partial<{ fn: string, x: number, h: number, methods: MethodId[] }>} */
  const patch = {};

  const urlFn = params.get('fn');
  if (urlFn !== null && urlFn.trim().length > 0) {
    patch.fn = urlFn;
  }

  const urlX = params.get('x');
  if (urlX !== null && urlX.trim() !== '') {
    const parsedX = Number(urlX);
    if (Number.isFinite(parsedX)) {
      patch.x = parsedX;
    }
  }

  const urlH = params.get('h');
  if (urlH !== null && urlH.trim() !== '') {
    const parsedH = Number(urlH);
    if (Number.isFinite(parsedH) && parsedH > 0) {
      patch.h = Math.min(1, Math.max(1e-8, parsedH));
    }
  }

  const urlMethods = params.get('methods');
  if (urlMethods !== null) {
    const valid = /** @type {MethodId[]} */ (
      urlMethods
        .split(',')
        .map((m) => m.trim())
        .filter((m) => Object.prototype.hasOwnProperty.call(METHOD_MAP, m))
    );
    if (valid.length > 0) {
      patch.methods = Array.from(new Set(valid));
    }
  }

  return patch;
}
