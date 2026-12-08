'use client';

import { useState } from 'react';
import ResultsTable from './ResultsTable';
import ErrorPlot from './ErrorPlot';
import PerformancePanel from './PerformancePanel';

/**
 * Underline-tabbed container switching between Results, Error plot, and Performance.
 * @returns {import('react').JSX.Element}
 */
export default function ResultsTabs() {
  const [activeTab, setActiveTab] = useState(
    /** @type {'results' | 'error' | 'performance'} */ ('results')
  );

  return (
    <section aria-label="Results and error analysis" className="space-y-4">
      <div
        role="tablist"
        aria-label="Analysis views"
        className="flex flex-wrap items-center gap-5 border-b border-border-subtle"
      >
        <button
          type="button"
          role="tab"
          id="tab-results"
          aria-selected={activeTab === 'results'}
          aria-controls="panel-results"
          onClick={() => setActiveTab('results')}
          className={`border-b-2 pb-2 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            activeTab === 'results'
              ? 'border-accent text-primary'
              : 'border-transparent text-secondary hover:text-primary'
          }`}
        >
          Results
        </button>

        <button
          type="button"
          role="tab"
          id="tab-error"
          aria-selected={activeTab === 'error'}
          aria-controls="panel-error"
          onClick={() => setActiveTab('error')}
          className={`border-b-2 pb-2 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            activeTab === 'error'
              ? 'border-accent text-primary'
              : 'border-transparent text-secondary hover:text-primary'
          }`}
        >
          Error plot
        </button>

        <button
          type="button"
          role="tab"
          id="tab-performance"
          aria-selected={activeTab === 'performance'}
          aria-controls="panel-performance"
          onClick={() => setActiveTab('performance')}
          className={`border-b-2 pb-2 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            activeTab === 'performance'
              ? 'border-accent text-primary'
              : 'border-transparent text-secondary hover:text-primary'
          }`}
        >
          Performance
        </button>
      </div>

      {activeTab === 'results' && (
        <div id="panel-results" role="tabpanel" aria-labelledby="tab-results">
          <ResultsTable />
        </div>
      )}

      {activeTab === 'error' && (
        <div id="panel-error" role="tabpanel" aria-labelledby="tab-error">
          <ErrorPlot />
        </div>
      )}

      {activeTab === 'performance' && (
        <div
          id="panel-performance"
          role="tabpanel"
          aria-labelledby="tab-performance"
        >
          <PerformancePanel />
        </div>
      )}
    </section>
  );
}
