/**
 * @fileoverview Collision-aware direct line label placement for Plotly figures.
 * Staggers candidate positions along each secant/tangent line, offsets perpendicular
 * to the line in normalized plot coordinates, and skips labels that would overlap
 * or leave the visible plot bounds.
 */

/**
 * @typedef {Object} LineLabelCandidate
 * @property {number} x0 - Anchor x-coordinate on the curve.
 * @property {number} y0 - Anchor y-coordinate on the curve.
 * @property {number} slope - Line slope dy/dx.
 * @property {string} text - Label text.
 * @property {string} color - Label text color.
 * @property {number} [halfSpan] - Horizontal half-span of the line segment.
 * @property {number} [index] - Stagger index for choosing candidate positions.
 */

/**
 * @typedef {Object} PlotBounds
 * @property {number} xMin
 * @property {number} xMax
 * @property {number} yMin
 * @property {number} yMax
 */

const BASE_T_OFFSETS = [0.65, -0.58, 0.36, -0.82, 0.85, -0.32];
const MIN_NORM_DX = 0.17;
const MIN_NORM_DY = 0.095;

/**
 * Compute non-overlapping Plotly annotations for a set of line label candidates.
 *
 * @param {LineLabelCandidate[]} candidates
 * @param {PlotBounds} bounds
 * @returns {Record<string, unknown>[]}
 */
export function placeDirectLineLabels(candidates, bounds) {
  const xSpan = bounds.xMax - bounds.xMin;
  const ySpan = bounds.yMax - bounds.yMin;
  if (!(xSpan > 0) || !(ySpan > 0)) return [];

  /** @type {Array<{ nx: number, ny: number }>} */
  const placed = [];
  /** @type {Record<string, unknown>[]} */
  const annotations = [];

  candidates.forEach((cand, idx) => {
    if (!Number.isFinite(cand.slope) || !Number.isFinite(cand.y0)) return;
    const span = cand.halfSpan ?? xSpan * 0.22;
    const stagger = cand.index ?? idx;

    // Rotate the candidate t-positions by stagger index so adjacent lines
    // naturally pick distinct positions along their length.
    const rotatedTs = BASE_T_OFFSETS.map(
      (_, k) => BASE_T_OFFSETS[(k + stagger) % BASE_T_OFFSETS.length]
    );

    // Normalized slope dy_norm / dx_norm
    const normSlope = cand.slope * (xSpan / ySpan);
    const normLen = Math.hypot(1, normSlope) || 1;
    const perpX = -normSlope / normLen;
    const perpY = 1 / normLen;

    let chosen = null;

    for (const t of rotatedTs) {
      const px = cand.x0 + t * span;
      const py = cand.y0 + cand.slope * (px - cand.x0);
      const baseNx = (px - bounds.xMin) / xSpan;
      const baseNy = (py - bounds.yMin) / ySpan;

      for (const side of [1, -1]) {
        const offsetDist = 0.055;
        const nx = baseNx + side * offsetDist * perpX;
        const ny = baseNy + side * offsetDist * perpY;

        if (nx < 0.07 || nx > 0.87 || ny < 0.09 || ny > 0.91) {
          continue;
        }

        const collides = placed.some(
          (p) =>
            Math.abs(nx - p.nx) < MIN_NORM_DX &&
            Math.abs(ny - p.ny) < MIN_NORM_DY
        );

        if (!collides) {
          chosen = {
            nx,
            ny,
            x: bounds.xMin + nx * xSpan,
            y: bounds.yMin + ny * ySpan,
          };
          break;
        }
      }
      if (chosen) break;
    }

    if (!chosen) return;

    placed.push({ nx: chosen.nx, ny: chosen.ny });
    annotations.push({
      x: chosen.x,
      y: chosen.y,
      text: cand.text,
      showarrow: false,
      xanchor: 'center',
      yanchor: 'middle',
      font: { size: 11, color: cand.color },
    });
  });

  return annotations;
}

/**
 * Estimate [yMin, yMax] bounds from sampled y values with 12% vertical padding.
 * @param {Array<number | null | undefined>} ys
 * @returns {[number, number]}
 */
export function estimateYBounds(ys) {
  let min = Infinity;
  let max = -Infinity;
  for (const v of ys) {
    if (typeof v === 'number' && Number.isFinite(v)) {
      if (v < min) min = v;
      if (v > max) max = v;
    }
  }
  if (!Number.isFinite(min) || !Number.isFinite(max)) {
    return [-1.5, 1.5];
  }
  const span = Math.max(0.5, max - min);
  return [min - span * 0.12, max + span * 0.12];
}
