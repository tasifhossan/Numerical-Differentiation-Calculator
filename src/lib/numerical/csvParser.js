/**
 * @fileoverview Minimal CSV parser for tabulated (x, y) datasets.
 * Reports blank or non-numeric cells with 1-based row numbers instead of
 * silently dropping invalid rows.
 */

/**
 * Parse a 2-column CSV string (header + numeric x, y rows).
 * @param {string} csvText
 * @returns {{ valid: boolean, points: Array<{ x: number, y: number }>, errors: string[] }}
 */
export function parseTabulatedCsv(csvText) {
  if (typeof csvText !== 'string' || !csvText.trim()) {
    return { valid: false, points: [], errors: ['CSV input is empty.'] };
  }

  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length < 3) {
    return {
      valid: false,
      points: [],
      errors: ['CSV must include a header row and at least two data rows.'],
    };
  }

  /** @type {string[]} */
  const errors = [];
  /** @type {Array<{ x: number, y: number }>} */
  const points = [];

  for (let i = 1; i < lines.length; i += 1) {
    const rowNumber = i + 1; // 1-based row including header
    const parts = lines[i].split(',').map((cell) => cell.trim());
    if (parts.length < 2) {
      errors.push(`Row ${rowNumber}: expected 2 columns (x, y).`);
      continue;
    }

    const xRaw = parts[0];
    const yRaw = parts[1];
    const xVal = xRaw === '' ? NaN : Number(xRaw);
    const yVal = yRaw === '' ? NaN : Number(yRaw);

    if (!Number.isFinite(xVal)) {
      errors.push(`Row ${rowNumber}: x value is missing or non-numeric.`);
    }
    if (!Number.isFinite(yVal)) {
      errors.push(`Row ${rowNumber}: y value is missing or non-numeric.`);
    }
    if (Number.isFinite(xVal) && Number.isFinite(yVal)) {
      points.push({ x: xVal, y: yVal });
    }
  }

  if (errors.length > 0) {
    return { valid: false, points: [], errors };
  }

  return { valid: true, points, errors: [] };
}
