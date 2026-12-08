'use client';

import { useEffect, useState } from 'react';
import { buildPermalink, parsePermalink } from '@/lib/permalink';
import { useCalcStore } from '@/store/useCalcStore';

/**
 * Synchronizes calculator state (fn, x, h, methods) with URL query parameters
 * and provides a "Copy link" button for sharing permalinks.
 * @returns {import('react').JSX.Element}
 */
export default function PermalinkBar() {
  const [copied, setCopied] = useState(false);

  // Restore state from URL query string on initial mount, then keep URL synced.
  useEffect(() => {
    const patch = parsePermalink(window.location.search);
    if (Object.keys(patch).length > 0) {
      useCalcStore.setState(patch);
    }

    const unsubscribe = useCalcStore.subscribe((state, prevState) => {
      if (
        state.fn === prevState.fn &&
        state.x === prevState.x &&
        state.h === prevState.h &&
        state.methods === prevState.methods
      ) {
        return;
      }
      const nextRelative = buildPermalink(state);
      const queryIndex = nextRelative.indexOf('?');
      const nextQuery = queryIndex >= 0 ? nextRelative.slice(queryIndex) : '';
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${nextQuery}`
      );
    });

    return () => unsubscribe();
  }, []);

  const handleCopyLink = async () => {
    const state = useCalcStore.getState();
    const nextRelative = buildPermalink(state);
    const queryIndex = nextRelative.indexOf('?');
    const nextQuery = queryIndex >= 0 ? nextRelative.slice(queryIndex) : '';
    const shareUrl = `${window.location.origin}${window.location.pathname}${nextQuery}`;
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${nextQuery}`
    );

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback if clipboard API is unavailable
      window.prompt('Copy this permalink:', shareUrl);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopyLink}
      aria-label="Copy shareable permalink to clipboard"
      className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-elevated px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-muted-bg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      <svg
        aria-hidden="true"
        className="h-3.5 w-3.5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
      </svg>
      <span>{copied ? 'Copied!' : 'Copy link'}</span>
    </button>
  );
}
