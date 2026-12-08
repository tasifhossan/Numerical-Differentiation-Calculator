/**
 * @fileoverview Programmatic REST API for numerical differentiation.
 * Known limitation: No authentication or rate limiting is enforced (intended for
 * local/lab usage).
 */

import { NextResponse } from 'next/server';
import {
  analyzeError,
  compute,
  getRegisteredMethod,
  listRegisteredMethods,
  validateExpression,
} from '../../../lib/engine';
import { checkRateLimit } from '../../../lib/rateLimit';

const MAX_BODY_BYTES = 16 * 1024; // 16 KB
const MAX_EXPR_LENGTH = 500;
const MIN_API_H = 1e-15;
const MAX_API_H = 100;

/**
 * Return a standardized 400 Bad Request JSON payload without stack traces.
 * @param {string} error
 * @param {string[]} [details]
 */
function badRequest(error, details = []) {
  return NextResponse.json({ error, details }, { status: 400 });
}

/**
 * GET /api/differentiate
 * Describe the endpoint and list currently registered methods.
 */
export async function GET() {
  const methods = listRegisteredMethods().map((m) => ({
    id: m.id,
    label: m.label,
    order: m.order,
    stencil: m.stencil,
    formulaLatex: m.formulaLatex,
  }));

  return NextResponse.json({
    name: 'Numerical Differentiation API',
    version: 1,
    limits: {
      maxBodyBytes: MAX_BODY_BYTES,
      maxExpressionLength: MAX_EXPR_LENGTH,
      hRange: [MIN_API_H, MAX_API_H],
    },
    knownLimitations: [
      'No authentication or rate limiting is enforced.',
    ],
    usage: {
      method: 'POST',
      body: {
        fn: 'string (e.g. "sin(x)")',
        x0: 'number (finite)',
        h: `number (${MIN_API_H} to ${MAX_API_H})`,
        methods: 'string[] (optional, defaults to all registered methods)',
        includeErrorAnalysis: 'boolean (optional)',
      },
    },
    methods,
  });
}

/**
 * POST /api/differentiate
 * Compute numerical derivatives (and optional error analysis) for { fn, x0, h }.
 * @param {Request} request
 */
export async function POST(request) {
  const rate = checkRateLimit(request);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again later.' },
      {
        status: 429,
        headers: { 'Retry-After': String(rate.retryAfterSec ?? 60) },
      }
    );
  }

  let rawText;
  try {
    rawText = await request.text();
  } catch {
    return badRequest('Unable to read request body.');
  }

  if (rawText.length > MAX_BODY_BYTES) {
    return badRequest('Request body exceeds maximum size.', [
      `Maximum body size is ${MAX_BODY_BYTES} bytes.`,
    ]);
  }

  let body;
  try {
    body = JSON.parse(rawText);
  } catch {
    return badRequest('Invalid JSON body.');
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return badRequest('Request body must be a JSON object.');
  }

  /** @type {string[]} */
  const details = [];

  if (typeof body.fn !== 'string' || !body.fn.trim()) {
    details.push('Field "fn" must be a non-empty expression string.');
  } else if (body.fn.length > MAX_EXPR_LENGTH) {
    details.push(
      `Field "fn" exceeds maximum length of ${MAX_EXPR_LENGTH} characters.`
    );
  } else {
    const parsed = validateExpression(body.fn);
    if (!parsed.ok) {
      details.push(`Invalid "fn": ${parsed.error}`);
    }
  }

  if (typeof body.x0 !== 'number' || !Number.isFinite(body.x0)) {
    details.push('Field "x0" must be a finite number.');
  }

  if (
    typeof body.h !== 'number' ||
    !Number.isFinite(body.h) ||
    body.h < MIN_API_H ||
    body.h > MAX_API_H
  ) {
    details.push(
      `Field "h" must be a finite number between ${MIN_API_H} and ${MAX_API_H}.`
    );
  }

  /** @type {import('@/lib/contracts').MethodId[]} */
  let targetMethods;
  if (body.methods === undefined) {
    targetMethods = /** @type {import('@/lib/contracts').MethodId[]} */ (
      listRegisteredMethods().map((m) => m.id)
    );
  } else if (!Array.isArray(body.methods) || body.methods.length === 0) {
    details.push('Field "methods" must be a non-empty array when provided.');
    targetMethods = [];
  } else {
    targetMethods = [];
    for (const id of body.methods) {
      if (typeof id !== 'string' || !getRegisteredMethod(id)) {
        details.push(`Unknown method id "${String(id)}".`);
      } else if (
        !targetMethods.includes(
          /** @type {import('@/lib/contracts').MethodId} */ (id)
        )
      ) {
        targetMethods.push(
          /** @type {import('@/lib/contracts').MethodId} */ (id)
        );
      }
    }
  }

  if (details.length > 0) {
    return badRequest('Validation failed.', details);
  }

  const results = targetMethods.map((method) =>
    compute(body.fn, body.x0, body.h, method)
  );
  const exactDerivative =
    results.find((r) => typeof r.exact === 'number')?.exact ?? null;

  /** @type {string[]} */
  const warnings = [];
  for (const r of results) {
    if (r.error) {
      warnings.push(`${r.method}: ${r.error}`);
    }
  }

  /** @type {Record<string, unknown>} */
  const payload = {
    results,
    exactDerivative,
    warnings,
  };

  if (body.includeErrorAnalysis === true) {
    payload.errorAnalysis = targetMethods.map((method) =>
      analyzeError(body.fn, body.x0, method)
    );
  }

  return NextResponse.json(payload);
}

function methodNotAllowed() {
  return NextResponse.json(
    { error: 'Method not allowed. Use GET or POST.' },
    { status: 405 }
  );
}

export const PUT = methodNotAllowed;
export const DELETE = methodNotAllowed;
export const PATCH = methodNotAllowed;
