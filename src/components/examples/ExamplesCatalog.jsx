'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import { examples } from '@/data/examples';
import ExampleCard from './ExampleCard';
import ApplicationsSection from './ApplicationsSection';

const CATEGORIES = [
  'all',
  'polynomial',
  'trigonometric',
  'exponential',
  'logarithmic',
  'rational',
  'special-case',
  'validation',
];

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
 * Interactive Examples & Practical Applications catalog.
 * @returns {import('react').JSX.Element}
 */
export default function ExamplesCatalog() {
  const [selectedCategory, setSelectedCategory] = useState('all');

  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );

  const filteredExamples = useMemo(() => {
    if (selectedCategory === 'all') return examples;
    return examples.filter((ex) => ex.category === selectedCategory);
  }, [selectedCategory]);

  return (
    <div className="space-y-10">
      {/* Header & Category Filter */}
      <section className="rounded-xl border border-border-subtle bg-surface p-6 shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight text-primary">
          Verified Mathematical Examples
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-secondary">
          Explore curated functions, edge cases, and domain-validation tests.
          Open any example directly in the Calculator to inspect stencils,
          convergence, and error bounds.
        </p>

        <div
          role="group"
          aria-label="Filter examples by category"
          className="mt-5 flex flex-wrap gap-2"
        >
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedCategory(category)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium capitalize transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  active
                    ? 'border-accent bg-accent/15 text-accent'
                    : 'border-border-subtle bg-elevated text-secondary hover:bg-muted-bg hover:text-primary'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>
      </section>

      {/* Examples Grid (1 col on mobile, 2 on md+) */}
      <section aria-label="Examples list">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {filteredExamples.map((example) => (
            <ExampleCard
              key={example.id}
              example={
                /** @type {import('./ExampleCard').default extends (p: infer P) => any ? P['example'] : never} */ (
                  /** @type {any} */ (example)
                )
              }
              theme={theme}
            />
          ))}
        </div>
      </section>

      {/* Practical Applications */}
      <ApplicationsSection />
    </div>
  );
}
