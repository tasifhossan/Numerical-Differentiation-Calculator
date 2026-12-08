'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import katex from 'katex';
import FunctionPlot from './FunctionPlot';
import { HEADING_CLASSES } from '@/lib/typography';

/**
 * @typedef {Object} TutorialStep
 * @property {string} id
 * @property {string} title
 * @property {string} badge
 * @property {string} latex
 * @property {string} errorCaption
 * @property {string} explanation
 * @property {string} takeaway
 * @property {{ fn: string, x: number, h: number, methods: import('@/lib/contracts').MethodId[], height: number }} demoConfig
 */

/** @type {readonly TutorialStep[]} */
const TUTORIAL_STEPS = [
  {
    id: 'forward',
    title: '1. Forward Difference',
    badge: 'O(h)',
    latex: "f'(x_0) \\approx \\frac{f(x_0 + h) - f(x_0)}{h}",
    errorCaption: 'Truncation error: O(h)',
    explanation:
      'Uses the current point x₀ and one step ahead (x₀ + h) to form a secant line. Because it looks only forward, the truncation error shrinks linearly with h.',
    takeaway:
      'Halving h roughly cuts the error in half. Useful at left domain boundaries where x₀ - h is unavailable.',
    demoConfig: {
      fn: 'sin(x)',
      x: 0.8,
      h: 0.6,
      methods: ['forward'],
      height: 300,
    },
  },
  {
    id: 'backward',
    title: '2. Backward Difference',
    badge: 'O(h)',
    latex: "f'(x_0) \\approx \\frac{f(x_0) - f(x_0 - h)}{h}",
    errorCaption: 'Truncation error: O(h)',
    explanation:
      'Uses x₀ and one step behind (x₀ - h). Like the forward difference, it is first-order accurate O(h), but its secant leans to the left of x₀.',
    takeaway:
      'Ideal at right domain boundaries or in causal systems where future samples f(x₀ + h) are not yet known.',
    demoConfig: {
      fn: '0.3 * x^2 + sin(x)',
      x: 1.0,
      h: 0.6,
      methods: ['backward'],
      height: 300,
    },
  },
  {
    id: 'central',
    title: '3. Central Difference',
    badge: 'O(h²)',
    latex: "f'(x_0) \\approx \\frac{f(x_0 + h) - f(x_0 - h)}{2h}",
    errorCaption: 'Truncation error: O(h²)',
    explanation:
      'Samples symmetrically at x₀ - h and x₀ + h. By Taylor series symmetry, the O(h) error terms cancel out completely, leaving second-order O(h²) accuracy.',
    takeaway:
      'Halving h reduces the truncation error by a factor of 4. Usually the best two-point choice for interior points.',
    demoConfig: {
      fn: 'sin(x)',
      x: 1.0,
      h: 0.7,
      methods: ['central', 'forward'],
      height: 300,
    },
  },
  {
    id: 'divided',
    title: '4. Newton Divided Differences',
    badge: '1st & 2nd',
    latex:
      "\\begin{aligned} P_2'(x_0) &= f[x_0, x_1] + f[x_0, x_1, x_2](x_0 - x_1) \\\\ x_k &= x_0 + kh \\end{aligned}",
    errorCaption: 'Order: O(h) for 1st divided difference; O(h²) for 2nd divided difference',
    explanation:
      '1st divided difference (div1) fits a secant line through two nodes, while 2nd divided difference (div2) fits a quadratic parabola P₂(x) through three nodes (x₀, x₀ + h, x₀ + 2h) to capture curvature.',
    takeaway:
      'Because div2 accounts for curvature, it achieves O(h²) accuracy using only forward-side nodes.',
    demoConfig: {
      fn: '0.25 * x^3 - x',
      x: 0.5,
      h: 0.5,
      methods: ['div1', 'div2'],
      height: 300,
    },
  },
];

const PITFALLS = [
  {
    title: 'Step size h too small (Round-off)',
    summary:
      'When h drops below ~1e-6 (for O(h²)) or ~1e-8 (for O(h)), f(x0 + h) and f(x0) become nearly identical in IEEE-754 double precision. Subtracting them cancels significant digits, and dividing by tiny h amplifies machine epsilon (~2.2e-16).',
    exampleLabel: 'Try sin(x) with h = 1e-8',
    href: '/?fn=sin(x)&x=1&h=1e-8&methods=forward,central',
  },
  {
    title: 'Discontinuities & singularities',
    summary:
      'Finite-difference formulas assume f(x) is smooth near x0. At a corner (e.g., abs(x) at x = 0) or a pole (e.g., 1/x at x = 0), forward, backward, and central stencils disagree wildly or fail with division by zero.',
    exampleLabel: 'Try abs(x) at x0 = 0',
    href: '/?fn=abs(x)&x=0&h=0.1&methods=forward,backward,central',
  },
  {
    title: 'Noisy or high-frequency functions',
    summary:
      'Measurement noise or high-frequency oscillations of amplitude ε introduce an error proportional to ε / h. Shrinking h magnifies noise rapidly—requiring larger h or smoothing before differentiating.',
    exampleLabel: 'Try sin(x) + 0.02*sin(80*x)',
    href: '/?fn=sin(x)%20%2B%200.02*sin(80*x)&x=1&h=0.05&methods=forward,central',
  },
];

/**
 * Interactive Tutorial walkthrough with KaTeX formulas, embedded local-state
 * FunctionPlot demos, and a Common Pitfalls reference section.
 * @returns {import('react').JSX.Element}
 */
export default function TutorialWalkthrough() {
  const [stepIndex, setStepIndex] = useState(0);
  const currentStep = TUTORIAL_STEPS[stepIndex];

  const formulaHtml = useMemo(
    () =>
      katex.renderToString(currentStep.latex, {
        throwOnError: false,
        displayMode: true,
      }),
    [currentStep.latex]
  );

  return (
    <div className="space-y-8">
      {/* Intro */}
      <section className="border-b border-border-subtle pb-6">
        <h1 className={HEADING_CLASSES.pageTitle}>
          Numerical Differentiation Tutorial
        </h1>
        <p className="prose-measure mt-2 text-sm text-secondary">
          Explore how finite-difference and Newton divided-difference stencils
          approximate f&prime;(x<sub>0</sub>). Adjust the step size h inside
          each step to see how secant lines and parabolas converge toward the
          true tangent.
        </p>

        {/* Step selector tabs */}
        <div
          role="tablist"
          aria-label="Tutorial steps"
          className="mt-5 flex flex-wrap gap-4 border-t border-border-subtle pt-3"
        >
          {TUTORIAL_STEPS.map((step, idx) => {
            const active = idx === stepIndex;
            return (
              <button
                key={step.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStepIndex(idx)}
                className={`inline-flex items-center gap-2 border-b-2 pb-1 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  active
                    ? 'border-accent text-primary'
                    : 'border-transparent text-secondary hover:text-primary'
                }`}
              >
                <span>{step.title}</span>
                <span className="text-[11px] text-muted">{step.badge}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Step + Embedded Demo */}
      <section className="grid gap-6 lg:grid-cols-[360px_1fr] lg:items-start">
        <div className="space-y-4 lg:border-r lg:border-border-subtle lg:pr-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif text-lg font-medium text-primary">
              {currentStep.title}
            </h2>
            <span className="text-xs text-muted">{currentStep.badge}</span>
          </div>

          <div className="space-y-1.5 border-l-2 border-border-strong bg-elevated/40 px-3 py-2.5 text-primary">
            <div
              className="text-sm leading-relaxed"
              dangerouslySetInnerHTML={{ __html: formulaHtml }}
            />
            <p className="text-xs text-muted">{currentStep.errorCaption}</p>
          </div>

          <p className="prose-measure text-sm text-secondary">
            {currentStep.explanation}
          </p>

          <div className="border-l-2 border-accent bg-elevated/50 px-3 py-2 text-xs text-secondary">
            <strong className="font-semibold text-primary">Key takeaway:</strong>{' '}
            {currentStep.takeaway}
          </div>

          <div className="flex items-center justify-between border-t border-border-subtle pt-3">
            <button
              type="button"
              disabled={stepIndex === 0}
              onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
              className="rounded border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-primary hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              Previous
            </button>

            <span className="text-xs tabular-nums text-muted">
              Step {stepIndex + 1} of {TUTORIAL_STEPS.length}
            </span>

            <button
              type="button"
              disabled={stepIndex === TUTORIAL_STEPS.length - 1}
              onClick={() =>
                setStepIndex((i) => Math.min(TUTORIAL_STEPS.length - 1, i + 1))
              }
              className="rounded bg-accent px-3 py-1.5 text-xs font-medium text-white dark:text-slate-950 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              Next
            </button>
          </div>
        </div>

        <div className="border border-border-strong bg-surface p-4 sm:p-5">
          <FunctionPlot
            key={currentStep.id}
            demoConfig={currentStep.demoConfig}
          />
        </div>
      </section>

      {/* Common Pitfalls */}
      <section className="space-y-4 border-t border-border-subtle pt-6">
        <div>
          <h2 className={HEADING_CLASSES.section}>
            Common Pitfalls
          </h2>
          <p className="prose-measure mt-1 text-sm text-secondary">
            Three failure modes to watch for when choosing h and interpreting
            numerical derivatives.
          </p>
        </div>

        <div className="divide-y divide-border-subtle border-t border-b border-border-strong bg-surface px-5">
          {PITFALLS.map((pitfall) => (
            <article
              key={pitfall.title}
              className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
            >
              <div className="prose-measure">
                <h3 className="text-sm font-semibold text-primary">
                  {pitfall.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-secondary">
                  {pitfall.summary}
                </p>
              </div>

              <Link
                href={pitfall.href}
                className="shrink-0 self-start rounded border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-primary hover:bg-elevated focus:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:self-center"
              >
                {pitfall.exampleLabel}
              </Link>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
