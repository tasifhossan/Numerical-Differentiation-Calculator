'use client';

import { useRef, useState } from 'react';
import { exportConfig, parseConfig } from '@/lib/config';
import { downloadJson } from '@/lib/exportUtils';
import { useCalcStore } from '@/store/useCalcStore';

/**
 * Config export/import controls (`calculator-config.json`) with inline
 * validation feedback.
 * @returns {import('react').JSX.Element}
 */
export default function ConfigBar() {
  const fileInputRef = useRef(/** @type {HTMLInputElement | null} */ (null));
  const [feedback, setFeedback] = useState(
    /** @type {{ type: 'ok' | 'warn' | 'err', text: string } | null} */ (null)
  );

  const handleExport = () => {
    const state = useCalcStore.getState();
    const cfg = exportConfig(state);
    downloadJson(cfg, 'calculator-config.json');
    setFeedback({ type: 'ok', text: 'Exported calculator-config.json.' });
  };

  const handleImportChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = parseConfig(text);

      if (!parsed.ok) {
        setFeedback({ type: 'err', text: parsed.errors.join(' ') });
        return;
      }

      const { config, warnings } = parsed;
      useCalcStore.setState({
        fn: config.fn,
        x: config.x0,
        h: config.h,
        methods: config.methods,
        showComparisonOverlay: config.showComparisonOverlay,
        showSampleMarkers: config.showSampleMarkers,
        showGrid: config.showGrid,
        lineWidth: config.lineWidth,
      });

      if (warnings.length > 0) {
        setFeedback({
          type: 'warn',
          text: `Loaded config with warnings: ${warnings.join(' ')}`,
        });
      } else {
        setFeedback({ type: 'ok', text: `Loaded config (${file.name}).` });
      }
    } catch {
      setFeedback({ type: 'err', text: 'Failed to read configuration file.' });
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleExport}
        aria-label="Export calculator configuration as JSON"
        className="rounded-lg border border-border-strong bg-elevated px-2.5 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-muted-bg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        Export config
      </button>

      <label className="cursor-pointer rounded-lg border border-border-strong bg-elevated px-2.5 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-muted-bg focus-within:ring-2 focus-within:ring-accent">
        <span>Import config</span>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleImportChange}
          className="sr-only"
        />
      </label>

      {feedback && (
        <span
          role={feedback.type === 'err' ? 'alert' : 'status'}
          className={`text-xs ${
            feedback.type === 'err'
              ? 'text-red-600 dark:text-red-400'
              : feedback.type === 'warn'
                ? 'text-amber-700 dark:text-amber-300'
                : 'text-emerald-700 dark:text-emerald-300'
          }`}
        >
          {feedback.text}
        </span>
      )}
    </div>
  );
}
