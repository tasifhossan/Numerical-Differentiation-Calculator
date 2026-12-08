'use client';

import { useMemo, useRef, useState, useSyncExternalStore } from 'react';
import PlotlyChart from './PlotlyChart';
import { METHOD_MAP } from '@/lib/contracts';
import { analyzeError } from '@/lib/engine';
import {
  downloadCsv,
  downloadJson,
  downloadPlotlyImage,
} from '@/lib/exportUtils';
import { getMethodColor, getThemeTokens, METHOD_STYLES } from '@/lib/theme';
import { useCalcStore } from '@/store/useCalcStore';

const MIN_PLOT_ERR = 1e-16;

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
 * Format a positive step size or error value in scientific notation.
 * @param {number | null | undefined} val
 * @returns {string}
 */
function fmtSci(val) {
  if (typeof val !== 'number' || !Number.isFinite(val)) return '—';
  return val.toExponential(2);
}

/**
 * Clamp a positive number for log-axis plotting, returning null when missing.
 * @param {number | null | undefined} val
 * @returns {number | null}
 */
function toLogValue(val) {
  if (typeof val !== 'number' || !Number.isFinite(val)) return null;
  return Math.max(MIN_PLOT_ERR, val);
}

/**
 * Log-log error convergence plot powered by `analyzeError(fn, x, method)`.
 * Displays measured error, theoretical error model (truncation + round-off),
 * optional truncation/round-off decomposition, O(h)/O(h^2) reference slopes,
 * theoretical & empirical h* markers, Recommended step size cards, and warnings.
 * @returns {import('react').JSX.Element}
 */
export default function ErrorPlot() {
  const fn = useCalcStore((s) => s.fn);
  const x = useCalcStore((s) => s.x);
  const methods = useCalcStore((s) => s.methods);

  const [showDecomposition, setShowDecomposition] = useState(false);

  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );
  const tokens = getThemeTokens(theme);
  const graphDivRef = useRef(/** @type {HTMLElement | null} */ (null));

  // Call analyzeError once per selected method (memoized on fn, x, methods)
  const analyses = useMemo(() => {
    return methods.map((methodId) => ({
      methodId,
      analysis: analyzeError(fn, x, methodId),
    }));
  }, [fn, x, methods]);

  const { traces, markers, hasData, allWarnings } = useMemo(() => {
    /** @type {Record<string, unknown>[]} */
    const list = [];
    /** @type {Array<{ methodId: import('@/lib/contracts').MethodId, color: string, hTheory: number | null, hEmpirical: number | null }>} */
    const markerList = [];
    /** @type {Array<{ methodId: import('@/lib/contracts').MethodId, message: string }>} */
    const warningList = [];

    let anchorErr = 0;
    let anyPoints = false;

    for (const { methodId, analysis } of analyses) {
      const meta = METHOD_MAP[methodId];
      const style = METHOD_STYLES[methodId];
      const color = getMethodColor(methodId, theme);

      if (Array.isArray(analysis.warnings)) {
        for (const msg of analysis.warnings) {
          warningList.push({ methodId, message: msg });
        }
      }

      const pts = Array.isArray(analysis.points) ? analysis.points : [];
      if (pts.length === 0) continue;
      anyPoints = true;

      const hs = pts.map((p) => p.h);
      const measuredYs = pts.map((p) => toLogValue(p.measured));

      const firstValid = measuredYs.find((v) => v !== null);
      if (firstValid !== undefined && firstValid !== null && firstValid > anchorErr) {
        anchorErr = firstValid;
      }

      // 1. Measured error curve
      list.push({
        type: 'scatter',
        mode: 'lines+markers',
        name: `${meta.shortName} measured`,
        x: hs,
        y: measuredYs,
        connectgaps: false,
        line: {
          color,
          width: 2,
          dash: style.dash,
        },
        marker: {
          color,
          size: 4,
        },
        hovertemplate: `${meta.shortName} measured<br>h = %{x:.3e}<br>|err| = %{y:.3e}<extra></extra>`,
      });

      // 2. Theoretical error model (truncation + round-off) from points.bound
      const boundPairs = pts
        .map((p) => ({ h: p.h, y: toLogValue(p.bound) }))
        .filter((pair) => pair.y !== null);

      if (boundPairs.length >= 2) {
        list.push({
          type: 'scatter',
          mode: 'lines',
          name: `${meta.shortName} model (truncation + round-off)`,
          x: boundPairs.map((p) => p.h),
          y: boundPairs.map((p) => p.y),
          line: {
            color,
            width: 1.75,
            dash: 'dash',
          },
          opacity: 0.75,
          hovertemplate: `${meta.shortName} Theoretical error model<br>h = %{x:.3e}<br>bound = %{y:.3e}<extra></extra>`,
        });
      }

      // 3. Optional decomposition: truncation and round-off thin lines
      if (showDecomposition) {
        const truncPairs = pts
          .map((p) => ({ h: p.h, y: toLogValue(p.truncation) }))
          .filter((pair) => pair.y !== null);

        if (truncPairs.length >= 2) {
          list.push({
            type: 'scatter',
            mode: 'lines',
            name: `${meta.shortName} truncation`,
            x: truncPairs.map((p) => p.h),
            y: truncPairs.map((p) => p.y),
            line: {
              color,
              width: 1.25,
              dash: 'dot',
            },
            opacity: 0.65,
            hovertemplate: `${meta.shortName} truncation<br>h = %{x:.3e}<br>err = %{y:.3e}<extra></extra>`,
          });
        }

        const roundPairs = pts
          .map((p) => ({ h: p.h, y: toLogValue(p.roundoff) }))
          .filter((pair) => pair.y !== null);

        if (roundPairs.length >= 2) {
          list.push({
            type: 'scatter',
            mode: 'lines',
            name: `${meta.shortName} round-off`,
            x: roundPairs.map((p) => p.h),
            y: roundPairs.map((p) => p.y),
            line: {
              color,
              width: 1.25,
              dash: 'dashdot',
            },
            opacity: 0.65,
            hovertemplate: `${meta.shortName} round-off<br>h = %{x:.3e}<br>err = %{y:.3e}<extra></extra>`,
          });
        }
      }

      const hTheory =
        typeof analysis.hOptTheory?.h === 'number' &&
        Number.isFinite(analysis.hOptTheory.h) &&
        analysis.hOptTheory.h > 0
          ? analysis.hOptTheory.h
          : null;

      const hEmpirical =
        typeof analysis.hOptEmpirical?.robustH === 'number' &&
        Number.isFinite(analysis.hOptEmpirical.robustH) &&
        analysis.hOptEmpirical.robustH > 0
          ? analysis.hOptEmpirical.robustH
          : null;

      if (hTheory !== null || hEmpirical !== null) {
        markerList.push({
          methodId,
          color,
          hTheory,
          hEmpirical,
        });
      }
    }

    // 4. Reference slope lines O(h) and O(h^2)
    if (anyPoints) {
      const refH = [1e-6, 1e-1];
      const topAnchor = anchorErr > 0 ? anchorErr : 1e-1;
      const c1 = topAnchor / 1e-1;
      const c2 = (topAnchor * 0.25) / 1e-2;

      list.push({
        type: 'scatter',
        mode: 'lines',
        name: 'O(h) slope 1',
        x: refH,
        y: refH.map((hVal) => Math.max(MIN_PLOT_ERR, c1 * hVal)),
        line: {
          color: tokens.textMuted,
          width: 1.5,
          dash: 'dash',
        },
        hoverinfo: 'name',
      });

      list.push({
        type: 'scatter',
        mode: 'lines',
        name: 'O(h²) slope 2',
        x: refH,
        y: refH.map((hVal) => Math.max(MIN_PLOT_ERR, c2 * hVal * hVal)),
        line: {
          color: tokens.textSecondary,
          width: 1.5,
          dash: 'dot',
        },
        hoverinfo: 'name',
      });
    }

    return {
      traces: list,
      markers: markerList,
      hasData: anyPoints,
      allWarnings: warningList,
    };
  }, [analyses, showDecomposition, theme, tokens]);

  const layout = useMemo(() => {
    /** @type {Record<string, unknown>[]} */
    const shapes = [];
    /** @type {Record<string, unknown>[]} */
    const annotations = [];

    markers.forEach((m, idx) => {
      const meta = METHOD_MAP[m.methodId];
      const yOffset = 1 - idx * 0.09;

      if (m.hTheory !== null) {
        shapes.push({
          type: 'line',
          x0: m.hTheory,
          x1: m.hTheory,
          y0: 0,
          y1: 1,
          xref: 'x',
          yref: 'paper',
          line: {
            color: m.color,
            width: 1.5,
            dash: 'dash',
          },
        });

        annotations.push({
          x: Math.log10(m.hTheory),
          y: yOffset,
          xref: 'x',
          yref: 'paper',
          text: `${meta.shortName} h* theory`,
          showarrow: false,
          yanchor: 'top',
          xanchor: 'left',
          font: { size: 10, color: m.color },
          bgcolor: tokens.plotBg,
        });
      }

      if (m.hEmpirical !== null) {
        shapes.push({
          type: 'line',
          x0: m.hEmpirical,
          x1: m.hEmpirical,
          y0: 0,
          y1: 1,
          xref: 'x',
          yref: 'paper',
          line: {
            color: m.color,
            width: 1.5,
            dash: 'dashdot',
          },
        });

        annotations.push({
          x: Math.log10(m.hEmpirical),
          y: Math.max(0.1, yOffset - 0.05),
          xref: 'x',
          yref: 'paper',
          text: `${meta.shortName} h* emp`,
          showarrow: false,
          yanchor: 'top',
          xanchor: 'right',
          font: { size: 10, color: m.color },
          bgcolor: tokens.plotBg,
        });
      }
    });

    return {
      autosize: true,
      height: 360,
      margin: { l: 64, r: 24, t: 28, b: 56 },
      paper_bgcolor: tokens.plotBg,
      plot_bgcolor: tokens.plotBg,
      font: {
        family: 'IBM Plex Sans, system-ui, sans-serif',
        color: tokens.textSecondary,
        size: 12,
      },
      hoverlabel: {
        bgcolor: tokens.bgSurface,
        bordercolor: tokens.borderStrong,
        font: { color: tokens.textPrimary, size: 12 },
      },
      xaxis: {
        title: { text: 'Step size <i>h</i> (log)' },
        type: 'log',
        gridcolor: tokens.plotGrid,
        linecolor: tokens.plotAxis,
        exponentformat: 'e',
        tickfont: { size: 11 },
        showspikes: true,
        spikethickness: 1,
        spikecolor: tokens.textMuted,
      },
      yaxis: {
        title: { text: 'Absolute error |<i>err</i>| (log)' },
        type: 'log',
        gridcolor: tokens.plotGrid,
        linecolor: tokens.plotAxis,
        exponentformat: 'e',
        tickfont: { size: 11 },
        showspikes: true,
        spikethickness: 1,
        spikecolor: tokens.textMuted,
      },
      legend: {
        orientation: 'h',
        y: -0.25,
        x: 0,
      },
      shapes,
      annotations,
      hovermode: 'closest',
    };
  }, [markers, tokens]);

  const handleExportCsv = () => {
    const headers = [
      'method',
      'h',
      'measured',
      'rawError',
      'truncation',
      'roundoff',
      'bound',
    ];
    /** @type {Array<Array<unknown>>} */
    const rows = [];
    for (const { methodId, analysis } of analyses) {
      for (const pt of analysis.points ?? []) {
        rows.push([
          methodId,
          pt.h,
          pt.measured,
          pt.rawError,
          pt.truncation ?? '',
          pt.roundoff ?? '',
          pt.bound ?? '',
        ]);
      }
    }
    downloadCsv(headers, rows, 'error-analysis-series.csv');
  };

  const handleExportJson = () => {
    downloadJson(
      {
        fn,
        x,
        analyses: analyses.map(({ analysis }) => analysis),
      },
      'error-analysis-series.json'
    );
  };

  return (
    <div className="space-y-4">
      {/* Controls & Export Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted">
          Log-log convergence from <span className="font-mono">h = 1e-1</span>{' '}
          to <span className="font-mono">1e-14</span> with theoretical error
          model (truncation + round-off).
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border-subtle bg-elevated px-2.5 py-1 text-xs font-medium text-primary">
            <input
              type="checkbox"
              checked={showDecomposition}
              onChange={(e) => setShowDecomposition(e.target.checked)}
              className="h-3.5 w-3.5 cursor-pointer accent-[var(--accent-primary)]"
            />
            Show decomposition
          </label>

          <button
            type="button"
            disabled={!hasData}
            onClick={() =>
              downloadPlotlyImage(graphDivRef.current, 'png', 'error-plot')
            }
            aria-label="Export error plot as PNG"
            className="rounded-md border border-border-strong bg-surface px-2 py-1 text-xs font-medium text-primary hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            PNG
          </button>

          <button
            type="button"
            disabled={!hasData}
            onClick={() =>
              downloadPlotlyImage(graphDivRef.current, 'svg', 'error-plot')
            }
            aria-label="Export error plot as SVG"
            className="rounded-md border border-border-strong bg-surface px-2 py-1 text-xs font-medium text-primary hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            SVG
          </button>

          <button
            type="button"
            disabled={!hasData}
            onClick={handleExportCsv}
            aria-label="Export error series as CSV"
            className="rounded-md border border-border-strong bg-surface px-2 py-1 text-xs font-medium text-primary hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            CSV
          </button>

          <button
            type="button"
            disabled={!hasData}
            onClick={handleExportJson}
            aria-label="Export error series as JSON"
            className="rounded-md border border-border-strong bg-surface px-2 py-1 text-xs font-medium text-primary hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            JSON
          </button>
        </div>
      </div>

      {/* Main Plot or Friendly Empty State */}
      {!hasData ? (
        <div className="flex h-[320px] items-center justify-center border border-border-subtle bg-surface p-6 text-center text-sm text-muted">
          {methods.length === 0
            ? 'Select at least one method to view the error convergence plot.'
            : 'No error data: the exact derivative is not available for this function at this point.'}
        </div>
      ) : (
        <div
          role="region"
          aria-label="Log-log error convergence plot"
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
            style={{ width: '100%', height: '360px' }}
            onInitialized={(_, gd) => {
              graphDivRef.current = gd;
            }}
            onUpdate={(_, gd) => {
              graphDivRef.current = gd;
            }}
          />
        </div>
      )}

      {/* Recommended Step Size (ruled table) */}
      {analyses.length > 0 && (
        <div className="border-t border-border-subtle pt-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-serif text-base font-medium text-primary">
              Recommended step size
            </h3>
            <span className="text-xs text-muted">
              Dashed: theoretical h*, dash-dot: empirical h*
            </span>
          </div>

          <div className="overflow-x-auto border-t border-b border-border-strong">
            <table className="w-full border-collapse text-left text-xs tabular-nums">
              <thead>
                <tr className="border-b border-border-strong text-muted">
                  <th className="px-3 py-2 font-medium">Method</th>
                  <th className="px-3 py-2 text-right font-medium">
                    Theoretical h*
                  </th>
                  <th className="px-3 py-2 text-right font-medium">
                    Empirical h*
                  </th>
                  <th className="px-3 py-2 font-medium">Source</th>
                  <th className="px-3 py-2 font-medium">Observed order</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {analyses.map(({ methodId, analysis }) => {
                  const meta = METHOD_MAP[methodId];
                  const color = getMethodColor(methodId, theme);
                  const { order, hOptTheory, hOptEmpirical } = analysis;
                  const hasSlope =
                    order &&
                    typeof order.slope === 'number' &&
                    Number.isFinite(order.slope);

                  return (
                    <tr key={methodId}>
                      <td className="px-3 py-2 font-medium text-primary">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="inline-block h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: color }}
                            aria-hidden="true"
                          />
                          {meta.shortName}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right text-primary">
                        {fmtSci(hOptTheory?.h)}
                      </td>
                      <td className="px-3 py-2 text-right text-primary">
                        {fmtSci(hOptEmpirical?.robustH)}
                      </td>
                      <td className="px-3 py-2 text-secondary">
                        {hOptTheory?.source ?? '—'}
                      </td>
                      <td className="px-3 py-2">
                        {hasSlope ? (
                          <span
                            className={`inline-block rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                              order.ok
                                ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : 'border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            }`}
                          >
                            observed {order.slope.toFixed(2)} vs expected{' '}
                            {order.expected}
                          </span>
                        ) : (
                          <span className="text-amber-700 dark:text-amber-300">
                            {order?.reason || 'Order unavailable'}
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
      )}

      {/* Collapsible Warnings List */}
      {allWarnings.length > 0 && (
        <details className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200">
          <summary className="cursor-pointer font-semibold select-none">
            Analysis warnings ({allWarnings.length})
          </summary>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {allWarnings.map((w, idx) => (
              <li key={`${w.methodId}-${idx}`}>
                <strong className="font-medium">
                  {METHOD_MAP[w.methodId].shortName}:
                </strong>{' '}
                {w.message}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
