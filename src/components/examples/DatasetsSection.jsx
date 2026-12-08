'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import PlotlyChart from '@/components/PlotlyChart';
import { datasets } from '@/data/datasets';
import { METHOD_MAP } from '@/lib/contracts';
import { differentiateTabulated } from '@/lib/engine';
import { estimateYBounds, placeDirectLineLabels } from '@/lib/plotLabels';
import { getMethodColor, getThemeTokens, METHOD_STYLES } from '@/lib/theme';
import { HEADING_CLASSES } from '@/lib/typography';

/**
 * Map each dataset key in src/data/datasets.js to its public/datasets/ CSV path.
 * @type {Array<{ key: keyof typeof datasets, csvPath: string }>}
 */
const DATASET_ITEMS = [
  { key: 'uniformQuadratic', csvPath: '/datasets/uniform_quadratic.csv' },
  { key: 'unequalQuadratic', csvPath: '/datasets/unequal_quadratic.csv' },
  { key: 'noisySine', csvPath: '/datasets/noisy_sine_seed42.csv' },
  { key: 'positionTimeUniform', csvPath: '/datasets/position_time_uniform.csv' },
  { key: 'positionTimeUnequal', csvPath: '/datasets/position_time_unequal.csv' },
];

/** @type {readonly ('forward' | 'backward' | 'central')[]} */
const TABULATED_METHODS = ['forward', 'backward', 'central'];

/**
 * Subscribe to `.dark` class mutations on `document.documentElement`.
 * @param {() => void} callback
 * @returns {() => void}
 */
function subscribeTheme(callback) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class'],
  });
  return () => observer.disconnect();
}

/** @returns {'light' | 'dark'} */
function getThemeSnapshot() {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

/** @returns {'light' | 'dark'} */
function getServerThemeSnapshot() {
  return 'light';
}

/**
 * Resolve the known reference derivative for a dataset at a given x value, if any.
 * @param {Record<string, any>} ds
 * @param {number} xVal
 * @returns {{ exact: number | null, isCleanSignalRef: boolean }}
 */
function getReferenceAtPoint(ds, xVal) {
  if (
    ds.exactDerivativeAt &&
    typeof ds.exactDerivativeAt[String(xVal)] === 'number'
  ) {
    return {
      exact: ds.exactDerivativeAt[String(xVal)],
      isCleanSignalRef: false,
    };
  }
  if (
    typeof ds.expectedDerivative === 'number' &&
    ds.recommendedEvaluation === xVal
  ) {
    return { exact: ds.expectedDerivative, isCleanSignalRef: false };
  }
  if (
    typeof ds.underlyingCleanSignalDerivative === 'number' &&
    ds.recommendedEvaluation === xVal
  ) {
    return {
      exact: ds.underlyingCleanSignalDerivative,
      isCleanSignalRef: true,
    };
  }
  return { exact: null, isCleanSignalRef: false };
}

/**
 * Format a numeric value cleanly for display.
 * @param {number | undefined} val
 * @returns {string}
 */
function fmtVal(val) {
  if (typeof val !== 'number' || !Number.isFinite(val)) return '—';
  if (val === 0) return '0';
  const abs = Math.abs(val);
  if (abs < 1e-4 || abs >= 1e6) return val.toExponential(3);
  return String(Number(val.toPrecision(6)));
}

/**
 * Interactive Datasets & Tabulated Differentiation section for /examples.
 * @returns {import('react').JSX.Element}
 */
export default function DatasetsSection() {
  const [selectedKey, setSelectedKey] = useState(
    /** @type {keyof typeof datasets} */ ('uniformQuadratic')
  );
  const [targetIndex, setTargetIndex] = useState(2);

  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );
  const tokens = getThemeTokens(theme);

  const activeEntry =
    DATASET_ITEMS.find((item) => item.key === selectedKey) ?? DATASET_ITEMS[0];
  const ds = /** @type {Record<string, any>} */ (datasets[activeEntry.key]);

  const handleSelectDataset = (nextKey) => {
    setSelectedKey(nextKey);
    const nextDs = /** @type {Record<string, any>} */ (datasets[nextKey]);
    const recIdx = nextDs.points.findIndex(
      (p) => p.x === nextDs.recommendedEvaluation
    );
    setTargetIndex(recIdx >= 0 ? recIdx : 0);
  };

  const safeIndex = Math.min(Math.max(0, targetIndex), ds.points.length - 1);
  const selectedPoint = ds.points[safeIndex];
  const refInfo = getReferenceAtPoint(ds, selectedPoint.x);

  const tabulated = useMemo(
    () =>
      differentiateTabulated(ds.points, safeIndex, [...TABULATED_METHODS], {
        exact: refInfo.isCleanSignalRef ? null : refInfo.exact,
      }),
    [ds.points, safeIndex, refInfo.exact, refInfo.isCleanSignalRef]
  );

  const { traces, layout } = useMemo(() => {
    const pts = tabulated.points;
    /** @type {Record<string, unknown>[]} */
    const list = [
      {
        type: 'scatter',
        mode: 'lines+markers',
        name: ds.title,
        x: pts.map((p) => p.x),
        y: pts.map((p) => p.y),
        line: { color: tokens.textMuted, width: 1.5, dash: 'dot' },
        marker: { color: tokens.textSecondary, size: 7 },
        hovertemplate: 'x = %{x}<br>y = %{y}<extra></extra>',
      },
      {
        type: 'scatter',
        mode: 'markers',
        name: 'Selected point',
        x: [selectedPoint.x],
        y: [selectedPoint.y],
        marker: {
          color: tokens.accentPrimary,
          size: 11,
          line: { width: 2, color: tokens.bgSurface },
        },
        hovertemplate: 'Selected: x = %{x}, y = %{y}<extra></extra>',
      },
    ];

    const xMin = pts[0]?.x ?? 0;
    const xMax = pts[pts.length - 1]?.x ?? 1;
    const span = Math.max(0.5, (xMax - xMin) * 0.3);

    /** @type {import('@/lib/plotLabels').LineLabelCandidate[]} */
    const labelCandidates = [];

    tabulated.results.forEach((res, idx) => {
      if (res.error || !Number.isFinite(res.value)) return;
      const meta = METHOD_MAP[res.method];
      const style = METHOD_STYLES[res.method];
      const color = getMethodColor(res.method, theme);

      const xLeft =
        res.method === 'forward'
          ? selectedPoint.x
          : Math.max(xMin - 0.1 * span, selectedPoint.x - span);
      const xRight =
        res.method === 'backward'
          ? selectedPoint.x
          : Math.min(xMax + 0.1 * span, selectedPoint.x + span);

      list.push({
        type: 'scatter',
        mode: 'lines',
        name: `${meta.shortName} (${fmtVal(res.value)})`,
        x: [xLeft, xRight],
        y: [
          selectedPoint.y + res.value * (xLeft - selectedPoint.x),
          selectedPoint.y + res.value * (xRight - selectedPoint.x),
        ],
        line: {
          color,
          width: 2.25,
          dash: style.dash,
        },
        hovertemplate: `${meta.shortName} slope = ${fmtVal(res.value)}<extra></extra>`,
      });

      labelCandidates.push({
        x0: selectedPoint.x,
        y0: selectedPoint.y,
        slope: res.value,
        text: meta.shortName.toLowerCase(),
        color,
        halfSpan: span,
        index: idx,
      });
    });

    const [yMin, yMax] = estimateYBounds(pts.map((p) => p.y));
    const annotations = placeDirectLineLabels(labelCandidates, {
      xMin: xMin - 0.15 * span,
      xMax: xMax + 0.15 * span,
      yMin,
      yMax,
    });

    const xTitle = ds.units?.x ? `<i>x</i> (${ds.units.x})` : '<i>x</i>';
    const yTitle = ds.units?.y ? `<i>y</i> (${ds.units.y})` : '<i>y</i>';

    return {
      traces: list,
      layout: {
        autosize: true,
        height: 300,
        margin: { l: 56, r: 20, t: 20, b: 48 },
        paper_bgcolor: tokens.plotBg,
        plot_bgcolor: tokens.plotBg,
        font: {
          family: 'IBM Plex Sans, system-ui, sans-serif',
          color: tokens.textSecondary,
          size: 12,
        },
        xaxis: {
          title: { text: xTitle },
          gridcolor: tokens.plotGrid,
          zerolinecolor: tokens.plotZero,
          linecolor: tokens.plotAxis,
          tickfont: { size: 11 },
        },
        yaxis: {
          title: { text: yTitle },
          gridcolor: tokens.plotGrid,
          zerolinecolor: tokens.plotZero,
          linecolor: tokens.plotAxis,
          tickfont: { size: 11 },
        },
        annotations,
        legend: { orientation: 'h', y: -0.26, x: 0 },
        hovermode: 'closest',
      },
    };
  }, [tabulated, ds.title, ds.units, selectedPoint, theme, tokens]);

  const derivUnit = ds.units?.derivative ? ` ${ds.units.derivative}` : '';

  return (
    <section
      aria-labelledby="datasets-section-heading"
      className="space-y-6 border-t border-border-subtle pt-8"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="datasets-section-heading" className={HEADING_CLASSES.section}>
            Datasets &amp; Tabulated Differentiation
          </h2>
          <p className="prose-measure mt-1 text-sm text-secondary">
            Select a dataset and click any row to estimate derivatives directly
            from tabulated (x, y) points, including non-uniform spacing.
          </p>
        </div>

        <p
          role="note"
          className="border-l-2 border-amber-600 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-800 dark:text-amber-200"
        >
          These datasets are synthetic fixtures, not measured experimental data.
        </p>
      </div>

      {/* Ruled Dataset Selector List */}
      <div
        role="group"
        aria-label="Select a dataset"
        className="divide-y divide-border-subtle border-t border-b border-border-strong bg-surface"
      >
        {DATASET_ITEMS.map(({ key, csvPath }) => {
          const item = /** @type {Record<string, any>} */ (datasets[key]);
          const active = key === activeEntry.key;
          return (
            <div
              key={key}
              className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors ${
                active
                  ? 'border-l-4 border-l-accent bg-accent/6'
                  : 'hover:bg-elevated/40'
              }`}
            >
              <button
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectDataset(key)}
                className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3 gap-y-1 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
              >
                <span className="font-mono text-xs font-medium text-accent">
                  {item.id}
                </span>
                <span className="font-serif text-base font-medium text-primary">
                  {item.title}
                </span>
                <span className="text-xs text-muted">{item.spacing}</span>
                <span className="text-xs tabular-nums text-muted">
                  {item.points.length} pts
                </span>
                <span className="w-full text-xs text-secondary sm:w-auto">
                  {item.notes}
                </span>
              </button>

              <a
                href={csvPath}
                download
                className="shrink-0 rounded border border-border-strong bg-surface px-2.5 py-1 text-xs font-medium text-primary hover:bg-elevated focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                Download CSV
              </a>
            </div>
          );
        })}
      </div>

      {/* Responsive Workspace: 1 col mobile, side-by-side on lg+ */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_1fr] lg:items-start">
        {/* Left: Clickable Data Table */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className={HEADING_CLASSES.subsection}>
              Tabulated points ({ds.id})
            </h3>
            {ds.units && (
              <span className="text-xs text-muted">
                {ds.units.x}, {ds.units.y}
              </span>
            )}
          </div>

          <div className="overflow-x-auto border-t border-b border-border-strong bg-surface">
            <table className="w-full border-collapse text-left text-xs tabular-nums">
              <thead>
                <tr className="border-b border-border-strong font-medium text-muted">
                  <th className="px-2.5 py-2">Row</th>
                  <th className="px-2.5 py-2">
                    x{ds.units?.x ? ` (${ds.units.x})` : ''}
                  </th>
                  <th className="px-2.5 py-2">
                    y{ds.units?.y ? ` (${ds.units.y})` : ''}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {tabulated.points.map((pt, idx) => {
                  const isSelected = idx === safeIndex;
                  return (
                    <tr
                      key={`${pt.x}-${idx}`}
                      className={
                        isSelected
                          ? 'bg-accent/10 font-medium'
                          : 'hover:bg-elevated/40'
                      }
                    >
                      <td className="px-2.5 py-1.5">
                        <button
                          type="button"
                          onClick={() => setTargetIndex(idx)}
                          aria-pressed={isSelected}
                          className="w-full text-left text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
                        >
                          #{idx}
                        </button>
                      </td>
                      <td className="px-2.5 py-1.5 text-primary">
                        <button
                          type="button"
                          onClick={() => setTargetIndex(idx)}
                          tabIndex={-1}
                          className="w-full text-left"
                        >
                          {pt.x}
                        </button>
                      </td>
                      <td className="px-2.5 py-1.5 text-secondary">
                        <button
                          type="button"
                          onClick={() => setTargetIndex(idx)}
                          tabIndex={-1}
                          className="w-full text-left"
                        >
                          {fmtVal(pt.y)}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {refInfo.exact !== null && (
            <p className="border-l-2 border-border-strong bg-elevated/40 px-3 py-2 text-xs text-secondary tabular-nums">
              {refInfo.isCleanSignalRef ? (
                <>
                  <strong className="text-primary">Clean-signal reference:</strong>{' '}
                  {refInfo.exact} (derivative of underlying clean sin(x), not an
                  exact derivative of the noisy table).
                </>
              ) : (
                <>
                  <strong className="text-primary">Reference derivative:</strong>{' '}
                  {refInfo.exact}
                  {derivUnit}
                </>
              )}
            </p>
          )}
        </div>

        {/* Right: Plot + Tabulated Results Table */}
        <div className="space-y-5">
          <div
            role="region"
            aria-label={`Dataset plot for ${ds.title}`}
            className="overflow-hidden border border-border-strong bg-surface"
          >
            <PlotlyChart
              data={traces}
              layout={layout}
              config={{
                responsive: true,
                displaylogo: false,
                modeBarButtonsToRemove: ['lasso2d', 'select2d'],
              }}
              useResizeHandler
              style={{ width: '100%', height: '300px' }}
            />
          </div>

          <div className="space-y-2.5">
            <h3 className={HEADING_CLASSES.subsection}>
              Derivative estimates at row #{safeIndex} (x = {selectedPoint.x})
            </h3>

            <div className="overflow-x-auto border-t border-b border-border-strong bg-surface">
              <table className="w-full border-collapse text-left text-xs tabular-nums">
                <thead>
                  <tr className="border-b border-border-strong font-medium text-muted">
                    <th className="px-3 py-2">Method</th>
                    <th className="px-3 py-2">Spacing used</th>
                    <th className="px-3 py-2 text-right">Estimate</th>
                    <th className="px-3 py-2 text-right">Abs. error</th>
                    <th className="px-3 py-2 text-right">Rel. error</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {tabulated.results.map((res) => {
                    const meta = METHOD_MAP[res.method];
                    const color = getMethodColor(res.method, theme);
                    const style = METHOD_STYLES[res.method];
                    const hasRel =
                      !res.error &&
                      typeof res.relError === 'number' &&
                      Number.isFinite(res.relError);

                    return (
                      <tr key={res.method} className="hover:bg-elevated/40">
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-2">
                            <span
                              className="inline-block h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: color }}
                              aria-hidden="true"
                            />
                            <div>
                              <div className="font-medium text-primary">
                                {meta.shortName}
                              </div>
                              <div className="text-[11px] text-muted">
                                {style.dash}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2 text-secondary">
                          {res.error ? '—' : res.spacingLabel}
                        </td>
                        <td className="px-3 py-2 text-right text-primary">
                          {res.error ? (
                            <span className="text-amber-700 dark:text-amber-300">
                              {res.error}
                            </span>
                          ) : (
                            `${fmtVal(res.value)}${derivUnit}`
                          )}
                        </td>
                        <td className="px-3 py-2 text-right text-secondary">
                          {res.error ? '—' : fmtVal(res.absError)}
                        </td>
                        <td className="px-3 py-2 text-right text-secondary">
                          {hasRel ? (
                            `${fmtVal(/** @type {number} */ (res.relError) * 100)}%`
                          ) : (
                            <span title="Not defined when the reference derivative is 0.">
                              —
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
