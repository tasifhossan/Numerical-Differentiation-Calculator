'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import PlotlyChart from './PlotlyChart';
import { examples } from '@/data/examples';
import { METHOD_MAP } from '@/lib/contracts';
import {
  benchmarkMethods,
  summarizeMethodPerformance,
} from '@/lib/engine';
import { downloadCsv, downloadJson } from '@/lib/exportUtils';
import { getMethodColor, getThemeTokens } from '@/lib/theme';
import { useCalcStore } from '@/store/useCalcStore';

const MIN_BAR_ERR = 1e-17;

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
 * Format a numeric value in scientific notation or return "n/a".
 * @param {number | null | undefined} val
 * @returns {string}
 */
function fmtSci(val) {
  if (typeof val !== 'number' || !Number.isFinite(val)) return 'n/a';
  if (val === 0) return '0';
  return val.toExponential(2);
}

/**
 * Performance statistics tab panel: per-method order/error summary table,
 * log-scale current-error bar chart, and lazy cross-example benchmark.
 * @returns {import('react').JSX.Element}
 */
export default function PerformancePanel() {
  const fn = useCalcStore((s) => s.fn);
  const x = useCalcStore((s) => s.x);
  const h = useCalcStore((s) => s.h);
  const methods = useCalcStore((s) => s.methods);

  const [benchmarkResult, setBenchmarkResult] = useState(
    /** @type {ReturnType<typeof benchmarkMethods> | null} */ (null)
  );
  const [isBenchmarking, setIsBenchmarking] = useState(false);

  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );
  const tokens = getThemeTokens(theme);

  const summaries = useMemo(
    () => summarizeMethodPerformance(fn, x, h, methods),
    [fn, x, h, methods]
  );

  const barData = useMemo(() => {
    const valid = summaries.filter((s) => s.errorAtCurrentH !== null);
    if (valid.length === 0) return null;

    return {
      traces: [
        {
          type: 'bar',
          x: valid.map((s) => METHOD_MAP[s.method].shortName),
          y: valid.map((s) =>
            Math.max(MIN_BAR_ERR, /** @type {number} */ (s.errorAtCurrentH))
          ),
          marker: {
            color: valid.map((s) => getMethodColor(s.method, theme)),
          },
          hovertemplate: '%{x}<br>|err| = %{y:.3e}<extra></extra>',
        },
      ],
      layout: {
        autosize: true,
        height: 220,
        margin: { l: 58, r: 16, t: 16, b: 36 },
        paper_bgcolor: tokens.plotBg,
        plot_bgcolor: tokens.plotBg,
        font: { color: tokens.textSecondary, size: 11 },
        xaxis: {
          gridcolor: tokens.plotGrid,
          linecolor: tokens.plotAxis,
        },
        yaxis: {
          title: { text: '|err| at current h (log)' },
          type: 'log',
          gridcolor: tokens.plotGrid,
          linecolor: tokens.plotAxis,
          exponentformat: 'e',
        },
        showlegend: false,
      },
    };
  }, [summaries, theme, tokens]);

  const handleRunBenchmark = () => {
    setIsBenchmarking(true);
    // Defer to next macrotask so the loading state paints before running
    setTimeout(() => {
      const res = benchmarkMethods(examples, { referenceH: 0.01 });
      setBenchmarkResult(res);
      setIsBenchmarking(false);
    }, 16);
  };

  const handleExportCsv = () => {
    const headers = [
      'method',
      'expectedOrder',
      'observedOrder',
      'orderOk',
      'minError',
      'hAtMinError',
      'errorAtCurrentH',
      'rank',
      'status',
      'reason',
    ];
    const rows = summaries.map((s) => [
      s.method,
      s.expectedOrder,
      s.observedOrder ?? '',
      s.orderOk,
      s.minError ?? '',
      s.hAtMinError ?? '',
      s.errorAtCurrentH ?? '',
      s.rank ?? '',
      s.status,
      s.reason ?? '',
    ]);
    downloadCsv(headers, rows, 'performance-summary.csv');
  };

  const handleExportJson = () => {
    downloadJson({ fn, x, h, summaries, benchmarkResult }, 'performance-summary.json');
  };

  return (
    <div className="space-y-5">
      {/* Header & Export Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted">
          Method convergence order, best achievable error, and ranking at{' '}
          <span className="font-mono text-primary">x0 = {x}</span>,{' '}
          <span className="font-mono text-primary">h = {h}</span>.
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={summaries.length === 0}
            onClick={handleExportCsv}
            aria-label="Export performance summary as CSV"
            className="rounded-md border border-border-strong bg-surface px-2 py-1 text-xs font-medium text-primary hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            CSV
          </button>
          <button
            type="button"
            disabled={summaries.length === 0}
            onClick={handleExportJson}
            aria-label="Export performance summary as JSON"
            className="rounded-md border border-border-strong bg-surface px-2 py-1 text-xs font-medium text-primary hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            JSON
          </button>
        </div>
      </div>

      {/* Per-Method Summary Table */}
      {summaries.length === 0 ? (
        <div className="rounded-lg border border-border-subtle bg-elevated/50 p-6 text-center text-sm text-muted">
          Select at least one method in the left panel to view performance
          statistics.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border-subtle">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border-subtle bg-elevated/80 uppercase tracking-wider text-muted">
                <th className="px-3 py-2">Method</th>
                <th className="px-3 py-2">Order (Obs / Exp)</th>
                <th className="px-3 py-2 text-right">Min Error</th>
                <th className="px-3 py-2 text-right">h at Min</th>
                <th className="px-3 py-2 text-right">Err at h</th>
                <th className="px-3 py-2 text-center">Rank</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {summaries.map((s) => {
                const meta = METHOD_MAP[s.method];
                const color = getMethodColor(s.method, theme);
                const naTooltip = s.reason || s.orderReason || 'Unavailable';

                return (
                  <tr key={s.method} className="bg-surface hover:bg-elevated/40">
                    <td className="px-3 py-2">
                      <span className="inline-flex items-center gap-2 font-medium text-primary">
                        <span
                          className="inline-block h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: color }}
                          aria-hidden="true"
                        />
                        {meta.shortName}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      {s.observedOrder !== null ? (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                            s.orderOk
                              ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {s.observedOrder.toFixed(2)} / {s.expectedOrder}
                        </span>
                      ) : (
                        <span title={naTooltip} className="text-muted">
                          n/a (exp {s.expectedOrder})
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-primary">
                      {s.minError !== null ? (
                        fmtSci(s.minError)
                      ) : (
                        <span title={naTooltip} className="text-muted">
                          n/a
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-secondary">
                      {s.hAtMinError !== null ? (
                        fmtSci(s.hAtMinError)
                      ) : (
                        <span title={naTooltip} className="text-muted">
                          n/a
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-primary">
                      {s.errorAtCurrentH !== null ? (
                        fmtSci(s.errorAtCurrentH)
                      ) : (
                        <span title={naTooltip} className="text-muted">
                          n/a
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-center font-mono">
                      {s.rank !== null ? (
                        <span className="rounded bg-elevated px-1.5 py-0.5 font-semibold text-primary">
                          #{s.rank}
                        </span>
                      ) : (
                        <span title={naTooltip} className="text-muted">
                          n/a
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Log-Scale Bar Chart of Error at Current h */}
      {barData && (
        <div className="overflow-hidden rounded-lg border border-border-subtle">
          <PlotlyChart
            data={barData.traces}
            layout={barData.layout}
            config={{
              responsive: true,
              displaylogo: false,
              modeBarButtonsToRemove: ['lasso2d', 'select2d'],
            }}
            useResizeHandler
            style={{ width: '100%', height: '220px' }}
          />
        </div>
      )}

      {/* Lazy Benchmark Across Examples */}
      <div className="rounded-lg border border-border-subtle bg-elevated/50 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-primary">
              Cross-Example Benchmark
            </h3>
            <p className="text-xs text-muted">
              Note: benchmark results depend on the curated example set in{' '}
              <span className="font-mono">src/data/examples.js</span> (at h =
              0.01).
            </p>
          </div>

          <button
            type="button"
            onClick={handleRunBenchmark}
            disabled={isBenchmarking}
            className="rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white dark:text-slate-950 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {isBenchmarking ? 'Running benchmark...' : 'Benchmark across examples'}
          </button>
        </div>

        {benchmarkResult && (
          <div className="space-y-3">
            <p className="text-xs text-secondary">
              Evaluated {benchmarkResult.evaluatedCount} valid examples (skipped{' '}
              {benchmarkResult.skipped.length} non-differentiable / invalid-domain
              cases).
            </p>

            <div className="overflow-x-auto rounded-lg border border-border-subtle bg-surface">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-border-subtle bg-elevated/80 uppercase tracking-wider text-muted">
                    <th className="px-3 py-2">Method</th>
                    <th className="px-3 py-2 text-right">Wins</th>
                    <th className="px-3 py-2 text-right">Median Error</th>
                    <th className="px-3 py-2 text-right">Mean Order Dev.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {benchmarkResult.methods.map((row) => (
                    <tr key={row.method}>
                      <td className="px-3 py-2 font-medium text-primary">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="inline-block h-2.5 w-2.5 rounded-full"
                            style={{
                              backgroundColor: getMethodColor(row.method, theme),
                            }}
                            aria-hidden="true"
                          />
                          {METHOD_MAP[row.method].shortName}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right font-mono font-semibold text-primary">
                        {row.winCount}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-secondary">
                        {fmtSci(row.medianError)}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-secondary">
                        {row.meanOrderDeviation !== null
                          ? row.meanOrderDeviation.toFixed(3)
                          : 'n/a'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
