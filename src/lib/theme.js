/**
 * @fileoverview Design tokens and colorblind-safe method styling for light and dark themes.
 * Palette: Graph Paper & Ink (archival paper + carbon ink in light mode; slateboard + chalk in dark mode).
 * Method colors: Okabe-Ito colorblind-safe palette paired with distinct line dash patterns.
 */

/** @typedef {import('./contracts').MethodId} MethodId */

/**
 * Visual style configuration for a numerical differentiation method.
 * @typedef {Object} MethodVisualStyle
 * @property {string} color - Colorblind-safe hex color for light mode.
 * @property {string} darkColor - High-contrast hex color for dark mode.
 * @property {'solid' | 'dash' | 'dot' | 'dashdot' | 'longdash'} dash - Plotly line dash style.
 * @property {string} markerSymbol - Plotly marker symbol for sample points.
 */

/**
 * Colorblind-safe (Okabe-Ito) color + line-dash map per method.
 * @type {Record<MethodId, MethodVisualStyle>}
 */
export const METHOD_STYLES = Object.freeze({
  forward: {
    color: '#0072B2',
    darkColor: '#56B4E9',
    dash: 'solid',
    markerSymbol: 'circle',
  },
  backward: {
    color: '#D55E00',
    darkColor: '#F07C24',
    dash: 'dash',
    markerSymbol: 'square',
  },
  central: {
    color: '#009E73',
    darkColor: '#2ED3A6',
    dash: 'dot',
    markerSymbol: 'diamond',
  },
  div1: {
    color: '#CC79A7',
    darkColor: '#E397C3',
    dash: 'dashdot',
    markerSymbol: 'triangle-up',
  },
  div2: {
    color: '#B87A00',
    darkColor: '#E69F00',
    dash: 'longdash',
    markerSymbol: 'star',
  },
});

/**
 * Theme design tokens for JS consumers (e.g., Plotly layouts).
 * Values mirror CSS custom properties in src/app/globals.css.
 * @typedef {Object} ThemeTokens
 * @property {string} bgCanvas
 * @property {string} bgSurface
 * @property {string} bgElevated
 * @property {string} bgMuted
 * @property {string} textPrimary
 * @property {string} textSecondary
 * @property {string} textMuted
 * @property {string} borderSubtle
 * @property {string} borderStrong
 * @property {string} accentPrimary
 * @property {string} accentHover
 * @property {string} plotBg
 * @property {string} plotGrid
 * @property {string} plotAxis
 * @property {string} plotZero
 */

/** @type {ThemeTokens} */
export const LIGHT_TOKENS = Object.freeze({
  bgCanvas: '#F7F6F2',
  bgSurface: '#FDFCF9',
  bgElevated: '#EFECE4',
  bgMuted: '#E3DFD3',
  textPrimary: '#14191F',
  textSecondary: '#464E59',
  textMuted: '#626B78',
  borderSubtle: '#DFDBD0',
  borderStrong: '#C5BFB0',
  accentPrimary: '#005A8D',
  accentHover: '#00446B',
  plotBg: '#FDFCF9',
  plotGrid: '#EAE6DC',
  plotAxis: '#464E59',
  plotZero: '#B5AEA0',
});

/** @type {ThemeTokens} */
export const DARK_TOKENS = Object.freeze({
  bgCanvas: '#11151C',
  bgSurface: '#171C26',
  bgElevated: '#202736',
  bgMuted: '#2B3447',
  textPrimary: '#EDF0F5',
  textSecondary: '#B8C1CE',
  textMuted: '#8B95A5',
  borderSubtle: '#262E3D',
  borderStrong: '#384459',
  accentPrimary: '#56B4E9',
  accentHover: '#7CC6EF',
  plotBg: '#171C26',
  plotGrid: '#232B3A',
  plotAxis: '#B8C1CE',
  plotZero: '#4B566B',
});

/**
 * Returns the design tokens for the given theme mode.
 * @param {'light' | 'dark'} theme
 * @returns {ThemeTokens}
 */
export function getThemeTokens(theme) {
  return theme === 'dark' ? DARK_TOKENS : LIGHT_TOKENS;
}

/**
 * Returns the method color appropriate for the given theme mode.
 * @param {MethodId} method
 * @param {'light' | 'dark'} theme
 * @returns {string}
 */
export function getMethodColor(method, theme) {
  const style = METHOD_STYLES[method];
  return theme === 'dark' ? style.darkColor : style.color;
}
