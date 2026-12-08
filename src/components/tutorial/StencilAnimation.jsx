'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import katex from 'katex';
import PlotlyChart from '@/components/PlotlyChart';
import { METHOD_MAP } from '@/lib/contracts';
import {
  evaluateExpression,
  exactDerivative,
  validateExpression,
} from '@/lib/engine';
import {
  buildStencilFrames,
  DEFAULT_STENCIL_H_SEQUENCE,
} from '@/lib/stencilFrames';
import { getMethodColor, getThemeTokens, METHOD_STYLES } from '@/lib/theme';
import { placeDirectLineLabels } from '@/lib/plotLabels';
import { HEADING_CLASSES } from '@/lib/typography';

const DEMO_FN = 'sin(x)';
const DEMO_X0 = 1;
const FRAME_INTERVAL_MS = 750;

/** @type {readonly { id: import('@/lib/contracts').MethodId, label: string }[]} */
const METHOD_TABS = [
  { id: 'forward', label: 'Forward' },
  { id: 'backward', label: 'Backward' },
  { id: 'central', label: 'Central' },
  { id: 'div1', label: 'Divided 1st' },
  { id: 'div2', label: 'Divided 2nd' },
];

/**
 * Subscribe to OS `prefers-reduced-motion: reduce`.
 * @param {() => void} callback
 * @returns {() => void}
 */
function subscribeReducedMotion(callback) {
  const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
  mql.addEventListener('change', callback);
  return () => mql.removeEventListener('change', callback);
}

/** @returns {boolean} */
function getReducedMotionSnapshot() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** @returns {boolean} */
function getServerReducedMotionSnapshot() {
  return false;
}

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
 * Precompute the static sin(x) curve and exact tangent at DEMO_X0 once.
 */
function buildBaseCurve() {
  const parsed = validateExpression(DEMO_FN);
  if (!parsed.ok) return { xs: [], ys: [], y0: 0, exact: 0 };
  const y0Res = evaluateExpression(parsed.compiled, DEMO_X0);
  const y0 = y0Res.ok ? y0Res.value : 0;
  const exact = exactDerivative(parsed.node, DEMO_X0) ?? 0;

  const xs = [];
  const ys = [];
  const xMin = -0.5;
  const xMax = 2.5;
  const count = 160;
  for (let i = 0; i < count; i += 1) {
    const xi = xMin + ((xMax - xMin) * i) / (count - 1);
    xs.push(xi);
    const ev = evaluateExpression(parsed.compiled, xi);
    ys.push(ev.ok ? ev.value : null);
  }
  return { xs, ys, y0, exact };
}

const BASE_CURVE = buildBaseCurve();

/**
 * Self-contained conceptual stencil animation widget for /tutorial.
 * Shows stencil sample points, secant line (or div2 parabola), and convergence
 * toward the exact tangent as h shrinks over time.
 * @returns {import('react').JSX.Element}
 */
export default function StencilAnimation() {
  const [method, setMethod] = useState(
    /** @type {import('@/lib/contracts').MethodId} */ ('forward')
  );
  const [frameIndex, setFrameIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getServerReducedMotionSnapshot
  );

  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );
  const tokens = getThemeTokens(theme);

  const rafRef = useRef(/** @type {number | null} */ (null));
  const lastStepTimeRef = useRef(0);

  const frames = useMemo(
    () =>
      buildStencilFrames({
        fn: DEMO_FN,
        x0: DEMO_X0,
        method,
        hValues: DEFAULT_STENCIL_H_SEQUENCE,
      }),
    [method]
  );

  const activeFrame = frames[Math.min(frameIndex, frames.length - 1)];

  const baseCurve = BASE_CURVE;

  const formulaHtml = useMemo(
    () =>
      katex.renderToString(activeFrame.formulaLatex, {
        throwOnError: false,
        displayMode: false,
      }),
    [activeFrame.formulaLatex]
  );

  // rAF loop when playing (never auto-plays; disabled under reducedMotion)
  useEffect(() => {
    if (!isPlaying || reducedMotion) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }

    lastStepTimeRef.current = performance.now();

    const tick = (now) => {
      const interval = FRAME_INTERVAL_MS / speed;
      if (now - lastStepTimeRef.current >= interval) {
        lastStepTimeRef.current = now;
        setFrameIndex((prev) => {
          if (prev >= frames.length - 1) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isPlaying, speed, reducedMotion, frames.length]);

  const handleSelectMethod = (nextMethod) => {
    setIsPlaying(false);
    setFrameIndex(0);
    setMethod(nextMethod);
  };

  const handlePlay = () => {
    if (reducedMotion) return;
    if (frameIndex >= frames.length - 1) {
      setFrameIndex(0);
    }
    setIsPlaying(true);
  };

  const handlePause = () => {
    setIsPlaying(false);
  };

  const handleStep = () => {
    setIsPlaying(false);
    setFrameIndex((prev) => (prev >= frames.length - 1 ? 0 : prev + 1));
  };

  const handleReset = () => {
    setIsPlaying(false);
    setFrameIndex(0);
  };

  const { traces, layout } = useMemo(() => {
    const color = getMethodColor(method, theme);
    const style = METHOD_STYLES[method];

    /** @type {Record<string, unknown>[]} */
    const list = [
      {
        type: 'scatter',
        mode: 'lines',
        name: 'f(x) = sin(x)',
        x: baseCurve.xs,
        y: baseCurve.ys,
        line: { color: tokens.textPrimary, width: 2 },
      },
      {
        type: 'scatter',
        mode: 'lines',
        name: 'Exact tangent',
        x: [0.1, 1.9],
        y: [
          baseCurve.y0 + baseCurve.exact * (0.1 - DEMO_X0),
          baseCurve.y0 + baseCurve.exact * (1.9 - DEMO_X0),
        ],
        line: { color: tokens.textSecondary, width: 2.5, dash: 'solid' },
      },
    ];

    if (activeFrame.parabolaPoints && activeFrame.parabolaPoints.length > 0) {
      list.push({
        type: 'scatter',
        mode: 'lines',
        name: `${METHOD_MAP[method].shortName} P2(x)`,
        x: activeFrame.parabolaPoints.map((p) => p.x),
        y: activeFrame.parabolaPoints.map((p) => p.y),
        line: { color, width: 2.25, dash: style.dash },
      });
    } else if (activeFrame.value !== null) {
      list.push({
        type: 'scatter',
        mode: 'lines',
        name: `${METHOD_MAP[method].shortName} secant`,
        x: [0.1, 1.9],
        y: [
          baseCurve.y0 + activeFrame.value * (0.1 - DEMO_X0),
          baseCurve.y0 + activeFrame.value * (1.9 - DEMO_X0),
        ],
        line: { color, width: 2.25, dash: style.dash },
      });
    }

    if (activeFrame.samplePoints.length > 0) {
      list.push({
        type: 'scatter',
        mode: 'markers',
        name: 'Stencil points',
        x: activeFrame.samplePoints.map((p) => p.x),
        y: activeFrame.samplePoints.map((p) => p.y),
        marker: {
          color,
          size: 10,
          symbol: style.markerSymbol,
          line: { width: 1.5, color: tokens.bgSurface },
        },
      });
    }

    /** @type {import('@/lib/plotLabels').LineLabelCandidate[]} */
    const labelCandidates = [
      {
        x0: DEMO_X0,
        y0: baseCurve.y0,
        slope: baseCurve.exact,
        text: 'exact tangent',
        color: tokens.textSecondary,
        halfSpan: 0.9,
        index: 0,
      },
    ];
    if (activeFrame.value !== null) {
      labelCandidates.push({
        x0: DEMO_X0,
        y0: baseCurve.y0,
        slope: activeFrame.value,
        text: METHOD_MAP[method].shortName.toLowerCase(),
        color,
        halfSpan: 0.9,
        index: 1,
      });
    }
    const annotations = placeDirectLineLabels(labelCandidates, {
      xMin: -0.2,
      xMax: 2.5,
      yMin: -0.2,
      yMax: 1.25,
    });

    return {
      traces: list,
      layout: {
        autosize: true,
        height: 290,
        margin: { l: 52, r: 20, t: 20, b: 44 },
        paper_bgcolor: tokens.plotBg,
        plot_bgcolor: tokens.plotBg,
        font: {
          family: 'IBM Plex Sans, system-ui, sans-serif',
          color: tokens.textSecondary,
          size: 11,
        },
        xaxis: {
          title: { text: '<i>x</i>' },
          range: [-0.2, 2.5],
          gridcolor: tokens.plotGrid,
          linecolor: tokens.plotAxis,
        },
        yaxis: {
          title: { text: '<i>f</i>(<i>x</i>)' },
          range: [-0.2, 1.25],
          gridcolor: tokens.plotGrid,
          linecolor: tokens.plotAxis,
        },
        annotations,
        legend: { orientation: 'h', y: -0.25, x: 0 },
      },
    };
  }, [activeFrame, baseCurve, method, theme, tokens]);

  return (
    <section
      aria-labelledby="conceptual-animations-heading"
      className="space-y-4 border-t border-border-subtle pt-6"
    >
      <div>
        <h2
          id="conceptual-animations-heading"
          className={HEADING_CLASSES.section}
        >
          Conceptual Animations
        </h2>
        <p className="prose-measure mt-1 text-sm text-secondary">
          Watch how each stencil&apos;s sample points and secant (or quadratic
          parabola for <span className="font-mono">div2</span>) converge toward
          the exact tangent of <span className="font-mono">sin(x)</span> at x
          <sub>0</sub> = 1 as h shrinks.
        </p>
      </div>

      {/* Method Family Tabs */}
      <div
        role="tablist"
        aria-label="Conceptual animation method selector"
        className="flex flex-wrap gap-4 border-b border-border-subtle"
      >
        {METHOD_TABS.map((tab) => {
          const active = tab.id === method;
          const color = getMethodColor(tab.id, theme);
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleSelectMethod(tab.id)}
              className={`inline-flex items-center gap-2 border-b-2 pb-2 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                active
                  ? 'border-accent text-primary'
                  : 'border-transparent text-secondary hover:text-primary'
              }`}
            >
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: color }}
                aria-hidden="true"
              />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Plot */}
      <div
        role="region"
        aria-label={`Conceptual stencil animation plot for ${activeFrame.methodLabel}`}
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
          style={{ width: '100%', height: '290px' }}
        />
      </div>

      {/* Controls: Play / Pause / Step / Reset + Speed (inline row, no nested box) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-3">
        <div className="flex flex-wrap items-center gap-2">
          {isPlaying ? (
            <button
              type="button"
              onClick={handlePause}
              aria-label="Pause stencil animation"
              className="rounded-md bg-accent px-3 py-1 text-xs font-medium text-white dark:text-slate-950 hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              Pause
            </button>
          ) : (
            <button
              type="button"
              onClick={handlePlay}
              disabled={reducedMotion}
              aria-label="Play stencil animation"
              className="rounded-md bg-accent px-3 py-1 text-xs font-medium text-white dark:text-slate-950 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              Play
            </button>
          )}

          <button
            type="button"
            onClick={handleStep}
            aria-label="Step to next animation frame"
            className="rounded-md border border-border-strong bg-surface px-3 py-1 text-xs font-medium text-primary hover:bg-muted-bg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Step
          </button>

          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset stencil animation"
            className="rounded-md border border-border-strong bg-surface px-3 py-1 text-xs font-medium text-primary hover:bg-muted-bg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Reset
          </button>

          {reducedMotion && (
            <span className="text-[11px] text-muted">
              Reduced motion active — use Step to advance frames.
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="stencil-anim-speed"
            className="text-xs font-medium text-muted"
          >
            Speed
          </label>
          <input
            id="stencil-anim-speed"
            type="range"
            min={0.5}
            max={2}
            step={0.5}
            value={speed}
            aria-label="Animation playback speed"
            aria-valuetext={`${speed}x`}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="w-24 cursor-pointer accent-[var(--accent-primary)]"
          />
          <span className="w-9 text-right font-mono text-xs text-primary">
            {speed}x
          </span>
        </div>
      </div>

      {/* Live KaTeX Caption (full width) + Readout row below */}
      <div className="space-y-2 border-l-2 border-border-strong bg-elevated/40 px-3.5 py-2.5">
        <div
          className="text-sm text-primary"
          dangerouslySetInnerHTML={{ __html: formulaHtml }}
        />

        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs tabular-nums text-secondary">
          <span>
            Frame {activeFrame.index + 1}/{frames.length}
          </span>
          <span>h = {activeFrame.h}</span>
          <span>
            est ={' '}
            {activeFrame.value !== null ? activeFrame.value.toFixed(6) : 'n/a'}
          </span>
          <span>
            |err| ={' '}
            {activeFrame.absError !== null
              ? activeFrame.absError.toExponential(2)
              : 'n/a'}
          </span>
        </div>
      </div>

      <p className="text-xs text-muted">
        Text description: At frame {activeFrame.index + 1} of {frames.length},{' '}
        {activeFrame.methodLabel} evaluates {activeFrame.samplePoints.length}{' '}
        stencil points around x<sub>0</sub> = {DEMO_X0} with step size h ={' '}
        {activeFrame.h}.
      </p>
    </section>
  );
}
