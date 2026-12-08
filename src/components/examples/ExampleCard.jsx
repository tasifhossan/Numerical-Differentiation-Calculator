'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import katex from 'katex';
import { METHOD_MAP } from '@/lib/contracts';
import { validateExpression } from '@/lib/engine';
import { buildPermalink } from '@/lib/permalink';
import { getMethodColor } from '@/lib/theme';

/**
 * Return status badge styling and label for an example's expectedStatus.
 * @param {'valid' | 'not-differentiable' | 'invalid-domain'} status
 * @returns {{ label: string, className: string }}
 */
function getStatusBadge(status) {
  if (status === 'not-differentiable') {
    return {
      label: 'not-differentiable',
      className:
        'border-amber-500/30 bg-amber-500/15 text-amber-800 dark:text-amber-300',
    };
  }
  if (status === 'invalid-domain') {
    return {
      label: 'invalid-domain',
      className:
        'border-red-500/30 bg-red-500/15 text-red-700 dark:text-red-300',
    };
  }
  return {
    label: 'valid',
    className: 'border-border-strong bg-elevated text-secondary',
  };
}

/**
 * Card displaying one verified mathematical example from src/data/examples.js
 * with KaTeX expression preview, reference derivative, method chips, and a
 * direct "Open in Calculator" permalink.
 *
 * @param {{
 *   example: {
 *     id: string,
 *     title: string,
 *     category: string,
 *     expression: string,
 *     x: number,
 *     h: number,
 *     exactDerivative: number | null,
 *     derivativeFormula: string,
 *     expectedStatus: 'valid' | 'not-differentiable' | 'invalid-domain',
 *     domainNotes: string,
 *     suggestedMethods: import('@/lib/contracts').MethodId[],
 *     lesson: string,
 *   },
 *   theme: 'light' | 'dark',
 * }} props
 * @returns {import('react').JSX.Element}
 */
export default function ExampleCard({ example, theme }) {
  const badge = getStatusBadge(example.expectedStatus);

  // Use the same parser normalization as the app (e.g. ln -> log)
  const exprHtml = useMemo(() => {
    const parsed = validateExpression(example.expression);
    const tex = parsed.ok
      ? parsed.node.toTex({ parenthesis: 'keep' })
      : example.expression;
    return katex.renderToString(`f(x) = ${tex}`, {
      throwOnError: false,
      displayMode: false,
    });
  }, [example.expression]);

  const targetMethods =
    example.expectedStatus === 'invalid-domain'
      ? /** @type {import('@/lib/contracts').MethodId[]} */ (['central'])
      : example.suggestedMethods;

  const calculatorHref = buildPermalink({
    fn: example.expression,
    x: example.x,
    h: example.h,
    methods: targetMethods,
  });

  const exactLabel =
    typeof example.exactDerivative === 'number'
      ? String(example.exactDerivative)
      : example.expectedStatus === 'not-differentiable'
        ? 'does not exist'
        : 'not defined';

  return (
    <article className="flex flex-col justify-between rounded-xl border border-border-subtle bg-surface p-5 shadow-sm">
      <div className="space-y-3">
        {/* Header: ID, Title, Category, Status Badge */}
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold text-accent">
                {example.id}
              </span>
              <span className="rounded bg-elevated px-1.5 py-0.5 text-[11px] text-muted">
                {example.category}
              </span>
            </div>
            <h2 className="mt-1 text-base font-semibold text-primary">
              {example.title}
            </h2>
          </div>

          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${badge.className}`}
          >
            {badge.label}
          </span>
        </div>

        {/* KaTeX Expression */}
        <div
          className="overflow-x-auto rounded-lg border border-border-subtle bg-canvas px-3 py-2 text-sm text-primary"
          dangerouslySetInnerHTML={{ __html: exprHtml }}
        />

        {/* Parameters & Reference Exact Derivative */}
        <div className="grid grid-cols-3 gap-2 rounded-lg border border-border-subtle bg-elevated/60 px-3 py-2 font-mono text-xs">
          <div>
            <span className="text-muted">x: </span>
            <span className="text-primary">{example.x}</span>
          </div>
          <div>
            <span className="text-muted">h: </span>
            <span className="text-primary">{example.h}</span>
          </div>
          <div className="truncate" title={exactLabel}>
            <span className="text-muted">f&prime;: </span>
            <span className="text-primary">{exactLabel}</span>
          </div>
        </div>

        {/* Status-specific contextual explanation */}
        {example.expectedStatus === 'not-differentiable' && (
          <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
            {example.derivativeFormula}
          </p>
        )}

        {example.expectedStatus === 'invalid-domain' && (
          <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300">
            {example.domainNotes}
          </p>
        )}

        {/* Lesson */}
        <p className="text-xs leading-relaxed text-secondary">
          {example.lesson}
        </p>

        {/* Suggested Method Chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          {example.suggestedMethods.map((methodId) => {
            const meta = METHOD_MAP[methodId];
            const color = getMethodColor(methodId, theme);
            return (
              <span
                key={methodId}
                className="inline-flex items-center gap-1.5 rounded-md border border-border-subtle bg-elevated px-2 py-0.5 text-[11px] font-medium text-primary"
              >
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: color }}
                  aria-hidden="true"
                />
                {meta.shortName}
              </span>
            );
          })}
        </div>
      </div>

      {/* Footer Action */}
      <div className="mt-4 border-t border-border-subtle pt-3">
        <Link
          href={calculatorHref}
          className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white dark:text-slate-950 transition-colors hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          Open in Calculator
          <span aria-hidden="true">&rarr;</span>
        </Link>
      </div>
    </article>
  );
}
