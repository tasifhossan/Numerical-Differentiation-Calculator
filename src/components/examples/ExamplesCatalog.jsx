'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import { examples } from '@/data/examples';
import { HEADING_CLASSES } from '@/lib/typography';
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
      <section className="border-b border-border-subtle pb-6">
        <h1 className={HEADING_CLASSES.pageTitle}>
          Verified Mathematical Examples
        </h1>
        <p className="prose-measure mt-2 text-sm text-secondary">
          Curated functions, corner cases, and domain-validation checks. Open
          any example in the Calculator to inspect stencils, convergence, and
          error bounds.
        </p>

        <div
          role="group"
          aria-label="Filter examples by category"
          className="mt-5 flex flex-wrap gap-4 border-t border-border-subtle pt-3"
        >
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedCategory(category)}
                className={`border-b-2 pb-1 text-xs font-medium capitalize transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  active
                    ? 'border-accent text-primary'
                    : 'border-transparent text-secondary hover:text-primary'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>
      </section>

      {/* Examples Ruled Index */}
      <section aria-label="Examples list">
        <div className="border-t border-b border-border-strong bg-surface px-4 sm:px-6">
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
