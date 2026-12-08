'use client';

import Link from 'next/link';
import { applications } from '@/data/applications';
import { buildPermalink } from '@/lib/permalink';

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
 * from src/data/applications.js without computing derivatives in the UI.
 * @returns {import('react').JSX.Element}
 */
export default function ApplicationsSection() {
  return (
    <section aria-labelledby="practical-applications-heading" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            id="practical-applications-heading"
            className="text-xl font-bold tracking-tight text-primary"
          >
            Practical Applications
          </h2>
          <p className="mt-1 text-sm text-secondary">
            Real-world problem contexts with stored analytical and finite-difference
            reference values.
          </p>
        </div>

        <p
          role="note"
          className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-800 dark:text-amber-200"
        >
          These are synthetic worked examples, not measured experimental data.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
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
              className="flex flex-col justify-between rounded-xl border border-border-subtle bg-surface p-5 shadow-sm"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-semibold text-accent">
                      {app.id}
                    </span>
                    <h3 className="mt-0.5 text-base font-semibold text-primary">
                      {app.title}
                    </h3>
                  </div>
                  <span className="rounded-full border border-border-strong bg-elevated px-2.5 py-0.5 text-[11px] font-medium text-secondary">
                    {app.field}
                  </span>
                </div>

                {/* Variable meanings with units */}
                <dl className="grid grid-cols-1 gap-1.5 rounded-lg border border-border-subtle bg-elevated/50 p-3 text-xs sm:grid-cols-3">
                  <div>
                    <dt className="text-muted">Input</dt>
                    <dd className="font-medium text-primary">
                      {app.independentVariable}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted">Output</dt>
                    <dd className="font-medium text-primary">
                      {app.dependentVariable}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted">Derivative</dt>
                    <dd className="font-medium text-primary">
                      {app.derivativeMeaning}
                    </dd>
                  </div>
                </dl>

                {/* Function, Derivative, Evaluation Point & h */}
                <div className="space-y-1 rounded-lg border border-border-subtle bg-canvas px-3 py-2 font-mono text-xs text-primary">
                  <div>{app.function}</div>
                  <div className="text-secondary">{app.derivative}</div>
                  <div className="text-muted">
                    Evaluate at {app.evaluationPoint} with h = {app.workedValues.h}
                  </div>
                </div>

                {/* Worked Values Table */}
                <div className="overflow-x-auto rounded-lg border border-border-subtle">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-border-subtle bg-elevated/80 text-muted">
                        <th className="px-2.5 py-1.5 font-semibold">Forward</th>
                        <th className="px-2.5 py-1.5 font-semibold">Backward</th>
                        <th className="px-2.5 py-1.5 font-semibold">Central</th>
                        <th className="px-2.5 py-1.5 font-semibold">Exact</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="font-mono text-primary">
                        <td className="px-2.5 py-1.5">{app.workedValues.forward}</td>
                        <td className="px-2.5 py-1.5">{app.workedValues.backward}</td>
                        <td className="px-2.5 py-1.5">{app.workedValues.central}</td>
                        <td className="px-2.5 py-1.5 font-semibold text-accent">
                          {app.exactDerivative}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <p className="text-xs leading-relaxed text-secondary">
                  <strong className="font-semibold text-primary">
                    Interpretation:
                  </strong>{' '}
                  {app.interpretation}
                </p>

                <p className="text-xs leading-relaxed text-muted">
                  <strong className="font-semibold text-secondary">
                    Limitation:
                  </strong>{' '}
                  {app.limitation}
                </p>
              </div>

              <div className="mt-4 border-t border-border-subtle pt-3">
                <Link
                  href={href}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white dark:text-slate-950 transition-colors hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  Open in Calculator
                  <span aria-hidden="true">&rarr;</span>
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
