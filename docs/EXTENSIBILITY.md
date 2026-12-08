# Extensibility Guide — Registry, Config Files, and API

This document describes the three extensibility pillars implemented for Proposal Section 3.10:

1. **Method Registry** (`src/lib/numerical/registry.js`)
2. **Configuration Files** (`src/lib/config.js`)
3. **Programmatic REST API** (`src/app/api/differentiate/route.js`)

---

## 1. Method Registry (Plugin Architecture)

Built-in methods (`forward`, `backward`, `central`, `div1`, `div2`) are registered at module load in `src/lib/numerical/registry.js`. New methods can be registered programmatically without editing `compute.js` or `errorSeries.js`:

```js
import { registerMethod } from '@/lib/engine';

registerMethod({
  id: 'central5',
  label: '5-Point Central Difference',
  order: 4,
  stencil: [-2, -1, 1, 2],
  formulaLatex: '\\frac{-f(x_0+2h) + 8f(x_0+h) - 8f(x_0-h) + f(x_0-2h)}{12h}',
  evaluate: (fnEval, x, h) =>
    (-fnEval(x + 2 * h) + 8 * fnEval(x + h) - 8 * fnEval(x - h) + fnEval(x - 2 * h)) /
    (12 * h),
});
```

### Validation Rules
- `id`: unique, matches `/^[a-z][a-z0-9_-]{0,31}$/`.
- `order`: positive integer (`1`, `2`, `4`, ...).
- `stencil`: non-empty array of finite numeric offsets in units of `h`.
- `evaluate(fnEval, x, h)`: pure function returning a finite number.

---

## 2. Configuration File Schema (`calculator-config.json`)

Use **Export config** / **Import config** in the Calculator top bar, or `exportConfig` / `parseConfig` from `src/lib/config.js`:

```json
{
  "schemaVersion": 1,
  "fn": "sin(x)",
  "x0": 1,
  "h": 0.01,
  "methods": ["forward", "central"],
  "showComparisonOverlay": true,
  "showSampleMarkers": true,
  "showGrid": true,
  "lineWidth": 2
}
```

- `schemaVersion` must be `1`.
- `fn` is validated with the engine whitelist parser (`validateExpression`).
- `h` must be within `[1e-8, 1]`.
- `methods` must contain registered method IDs.
- Maximum file size: `32 KB`. Unknown keys are ignored with a warning.

---

## 3. Programmatic API (`/api/differentiate`)

### `GET /api/differentiate`
Returns endpoint metadata, limits, and all registered methods:

```bash
curl http://localhost:3000/api/differentiate
```

### `POST /api/differentiate`
Computes numerical derivatives (and optionally full error analysis) for `{ fn, x0, h, methods?, includeErrorAnalysis? }`:

```bash
curl -X POST http://localhost:3000/api/differentiate \
  -H "Content-Type: application/json" \
  -d '{"fn":"sin(x)","x0":1,"h":0.01,"methods":["forward","central"],"includeErrorAnalysis":false}'
```

**Limits & Validation:**
- Maximum request body: `16 KB`; maximum expression length: `500` chars.
- `h` bounds: `[1e-15, 100]`; `x0` must be finite.
- Expressions pass through the `math.js` whitelist parser; invalid inputs return `400` `{ error, details }`.
- Unsupported HTTP verbs return `405`.

**Known Limitation:** A best-effort in-memory per-IP rate limiter (`60` requests/minute, returning `429` with `Retry-After`) is active via `src/lib/rateLimit.js`. Because it is per-instance in memory, it is not a substitute for distributed rate limiting on multi-instance serverless deployments. No authentication is enforced (intended for local/lab use).

---

## 4. Future Work

- **Sandboxed Runtime Plugin Loading:** Executing user-submitted method definitions inside an isolated Web Worker / SES realm rather than direct JS module imports.
- **User-Contributed Method Repository:** Community sharing, versioning, and moderation of custom finite-difference stencils.
- **API Authentication & Rate Limiting:** Token/API-key auth and per-IP request throttling for public deployments.
