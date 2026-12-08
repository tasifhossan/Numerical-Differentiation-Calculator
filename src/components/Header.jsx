'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import ThemeToggle from './ThemeToggle';

/**
 * Navigation links for the application header.
 * @type {readonly { href: string, label: string }[]}
 */
const NAV_ITEMS = [
  { href: '/', label: 'Calculator' },
  { href: '/tutorial', label: 'Tutorial' },
  { href: '/examples', label: 'Examples' },
];

/**
 * Global application header with typographic title, underline navigation, and theme toggle.
 * @returns {import('react').JSX.Element}
 */
export default function Header() {
  const pathname = usePathname();

  return (
    <header className="border-b border-border-subtle bg-surface">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="group focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
        >
          <span className="font-serif text-lg font-medium tracking-tight text-primary group-hover:text-accent transition-colors">
            Numerical Differentiation Calculator
          </span>
        </Link>

        <div className="flex items-center gap-4 sm:gap-6">
          <nav aria-label="Main navigation" className="flex items-center gap-4">
            {NAV_ITEMS.map((item) => {
              const isActive =
                item.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`border-b-2 py-1 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    isActive
                      ? 'border-accent text-primary'
                      : 'border-transparent text-secondary hover:text-primary'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
