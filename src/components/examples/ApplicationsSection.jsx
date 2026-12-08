'use client';

import Link from 'next/link';
import { applications } from '@/data/applications';
import { buildPermalink } from '@/lib/permalink';
import { HEADING_CLASSES } from '@/lib/typography';

/**
 * Calculator-compatible expressions (in x) corresponding to each application ID.
 * @type {Record<string, string>}
 */
const APP_CALCULATOR_EXPRESSIONS = {
  'APP-01': 'x^2 + 3*x',
  'APP-02': '20 + 5*x - 0.2*x^2',
  'APP-03': 'sin(x)',
};

/**
 * Practical Applications section displaying worked engineering/physics examples
 * from src/data/applications.js in a ruled list (text left, values right on lg+).
 * @returns {import('react').JSX.Element}
 */
export default function ApplicationsSection() {
  return (
    <section
      aria-labelledby="practical-applications-heading"
      className="space-y-5 border-t border-border-subtle pt-8"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            id="practical-applications-heading"
            className={HEADING_CLASSES.section}
          >
            Practical Applications
          </h2>
          <p className="prose-measure mt-1 text-sm text-secondary">
            Real-world problem contexts with stored analytical and
            finite-difference reference values.
          </p>
        </div>

        <p
          role="note"
          className="border-l-2 border-amber-600 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-800 dark:text-amber-200"
        >
          These are synthetic worked examples, not measured experimental data.
        </p>
      </div>

      <div className="divide-y divide-border-subtle border-t border-b border-border-strong bg-surface">
        {applications.map((app) => {
          const calcExpr = APP_CALCULATOR_EXPRESSIONS[app.id] ?? 'sin(x)';
          const href = buildPermalink({
            fn: calcExpr,
            x: app.evaluationPoint,
            h: app.workedValues.h,
            methods: ['forward', 'backward', 'central'],
          });

          return (
            <article
              key={app.id}
              className="grid grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:items-start"
            >
              {/* Left Column: Context, Variables, Formulas, Interpretation & Limitation */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="font-mono text-xs font-medium text-accent">
                    {app.id}
                  </span>
                  <h3 className="font-serif text-lg font-medium text-primary">
                    {app.title}
                  </h3>
                  <span className="text-xs text-muted">{app.field}</span>
                </div>

                <dl className="flex flex-wrap gap-x-6 gap-y-1 text-xs">
                  <div>
                    <dt className="inline text-muted">Input: </dt>
                    <dd className="inline font-medium text-primary">
                      {app.independentVariable}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline text-muted">Output: </dt>
                    <dd className="inline font-medium text-primary">
                      {app.dependentVariable}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline text-muted">Derivative: </dt>
                    <dd className="inline font-medium text-primary">
                      {app.derivativeMeaning}
                    </dd>
                  </div>
                </dl>

                {/* Plain monospace formulas without nested box */}
                <div className="space-y-0.5 font-mono text-xs text-primary">
                  <div>{app.function}</div>
                  <div className="text-secondary">{app.derivative}</div>
                  <div className="text-muted">
                    Evaluate at {app.evaluationPoint} with h ={' '}
                    {app.workedValues.h}
                  </div>
                </div>

                <p className="prose-measure text-xs text-secondary">
                  <strong className="font-semibold text-primary">
                    Interpretation:
                  </strong>{' '}
                  {app.interpretation}
                </p>

                <p className="prose-measure text-xs text-muted">
                  <strong className="font-semibold text-secondary">
                    Limitation:
                  </strong>{' '}
                  {app.limitation}
                </p>
              </div>

              {/* Right Column: Worked Values Ruled Table + Action */}
              <div className="space-y-3">
                <div className="overflow-x-auto border-t border-b border-border-strong">
                  <table className="w-full border-collapse text-left text-xs tabular-nums">
                    <thead>
                      <tr className="border-b border-border-strong font-medium text-muted">
                        <th className="px-2.5 py-2">Forward</th>
                        <th className="px-2.5 py-2">Backward</th>
                        <th className="px-2.5 py-2">Central</th>
                        <th className="px-2.5 py-2">Exact</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="text-primary">
                        <td className="px-2.5 py-2">{app.workedValues.forward}</td>
                        <td className="px-2.5 py-2">{app.workedValues.backward}</td>
                        <td className="px-2.5 py-2">{app.workedValues.central}</td>
                        <td className="px-2.5 py-2 font-semibold text-accent">
                          {app.exactDerivative}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div>
                  <Link
                    href={href}
                    className="inline-flex items-center rounded border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-primary hover:bg-elevated focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    Open in Calculator
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
