'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import katex from 'katex';
import { METHOD_MAP, METHODS } from '@/lib/contracts';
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
    <article className="flex flex-col justify-between border-b border-border-subtle py-5 last:border-b-0">
      <div className="space-y-3">
        {/* Header: ID, Title, Category, Status Badge */}
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-xs">
              <span className="font-mono font-medium text-accent">
                {example.id}
              </span>
              <span className="text-muted">{example.category}</span>
            </div>
            <h2 className="mt-0.5 font-serif text-lg font-medium text-primary">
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
          className="overflow-x-auto border-l-2 border-border-strong bg-elevated/40 px-3 py-2 text-sm text-primary"
          dangerouslySetInnerHTML={{ __html: exprHtml }}
        />

        {/* Parameters & Reference Exact Derivative */}
        <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs tabular-nums">
          <div>
            <span className="text-muted">x = </span>
            <span className="text-primary">{example.x}</span>
          </div>
          <div>
            <span className="text-muted">h = </span>
            <span className="text-primary">{example.h}</span>
          </div>
          <div>
            <span className="text-muted">Exact derivative = </span>
            <span className="text-primary">{exactLabel}</span>
          </div>
        </div>

        {/* Status-specific contextual explanation */}
        {example.expectedStatus === 'not-differentiable' && (
          <p className="border-l-2 border-amber-600 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-800 dark:text-amber-200">
            {example.derivativeFormula}
          </p>
        )}

        {example.expectedStatus === 'invalid-domain' && (
          <p className="border-l-2 border-red-600 bg-red-500/10 px-3 py-1.5 text-xs text-red-700 dark:text-red-300">
            {example.domainNotes}
          </p>
        )}

        {/* Lesson */}
        <p className="prose-measure text-sm text-secondary">
          {example.lesson}
        </p>

        {/* Suggested Method Chips (canonical order) & Action */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            {METHODS.map((m) => m.id)
              .filter((id) => example.suggestedMethods.includes(id))
              .map((methodId) => {
                const meta = METHOD_MAP[methodId];
                const color = getMethodColor(methodId, theme);
                return (
                  <span
                    key={methodId}
                    className="inline-flex items-center gap-1.5 text-xs text-primary"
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

          <Link
            href={calculatorHref}
            className="inline-flex items-center rounded border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-primary hover:bg-elevated focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Open in Calculator
          </Link>
        </div>
      </div>
    </article>
  );
}
