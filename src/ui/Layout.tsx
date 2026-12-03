import { Check, Clock, Database, Info, Menu, X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { formatUtcDateTime } from '../lib/format';
import { useUiState } from '../lib/uiState';

function PlumeLogoGlyph() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0 text-accent"
    >
      <circle cx="12" cy="18" r="2.2" fill="currentColor" />
      <path
        d="M8.5 14.5C8.5 12.6 10.1 11 12 11C13.9 11 15.5 12.6 15.5 14.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M5.5 10.5C5.5 7.2 8.4 4.5 12 4.5C15.6 4.5 18.5 7.2 18.5 10.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

const NAV_ITEMS = [
  { to: '/', label: 'Map', end: true },
  { to: '/compare', label: 'Compare', end: false },
  { to: '/assumptions', label: 'Assumptions', end: false },
  { to: '/limitations', label: 'Limitations', end: false },
];

export function Layout({
  children,
  maxWidthClass = 'max-w-[1440px]',
}: {
  children: ReactNode;
  maxWidthClass?: string;
}) {
  const { pathname } = useLocation();
  const { toastMessage, dismissToast, dataStatus } = useUiState();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
    window.scrollTo(0, 0);
    const heading = document.querySelector<HTMLElement>('main h1');
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-surface text-ink">
      <header className="no-print sticky top-0 z-30 border-b border-line bg-surface-card">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            to="/"
            className="flex items-center gap-2 text-[20px] font-bold tracking-tight text-ink hover:text-accent"
          >
            <PlumeLogoGlyph />
            <span>Plume</span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-6 sm:flex">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `inline-flex h-16 items-center border-b-2 text-[15px] font-medium transition-colors ${
                    isActive
                      ? 'border-ink font-semibold text-ink'
                      : 'border-transparent text-ink-muted hover:text-accent'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to="/limitations"
              className="hidden items-center gap-1.5 rounded-full border border-info-line bg-info-bg px-3 py-1 text-[13px] font-medium text-info-text hover:underline sm:inline-flex"
            >
              <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Historical data</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-10 items-center gap-1.5 rounded border border-line-strong bg-surface-card px-3 text-[14px] font-medium text-ink hover:bg-surface-soft sm:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
              <span>Menu</span>
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-line bg-surface-card px-4 py-3 sm:hidden"
          >
            <ul className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `block rounded px-3 py-2 text-[15px] font-medium ${
                        isActive
                          ? 'bg-accent-tint font-semibold text-on-accent-tint'
                          : 'text-ink hover:bg-surface-soft'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </header>

      {/* Non-dismissible data-status strip */}
      <div className="no-print border-b border-info-line bg-info-bg text-info-text">
        <div className="mx-auto flex max-w-[1440px] items-start gap-2 px-4 py-2 text-[14px] sm:px-6">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            Historical public data from Carbon Mapper, released about 30 days after
            observation. Not live.{' '}
            <Link to="/limitations" className="font-medium underline">
              Read data limits
            </Link>
          </p>
        </div>
      </div>

      {dataStatus.isSnapshot && dataStatus.snapshotTimeUtc && (
        <div className="no-print border-b border-warn-line bg-warn-bg text-warn-text">
          <div className="mx-auto flex max-w-[1440px] items-start gap-2 px-4 py-2 text-[14px] sm:px-6">
            <Database className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>
              Showing the saved snapshot from{' '}
              <span className="font-mono">
                {formatUtcDateTime(dataStatus.snapshotTimeUtc)}
              </span>
              . The live fetch was not available (UI prototype uses sample wireframe data).
            </p>
          </div>
        </div>
      )}

      <main className={`mx-auto w-full flex-1 px-4 py-6 sm:px-6 ${maxWidthClass}`}>
        {children}
      </main>

      <footer className="no-print border-t border-line bg-surface-card py-6 text-[14px] text-ink-muted">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p>
              Carbon Mapper &middot; OpenStreetMap &middot; Non-commercial prototype
              for Green Shift Hacks
            </p>
            <div className="flex items-center gap-4">
              <a
                href="https://github.com/khanolkarsujal/Plume-"
                target="_blank"
                rel="noreferrer"
                className="text-accent hover:underline"
              >
                Repository
              </a>
              <Link to="/limitations" className="text-accent hover:underline">
                Limitations
              </Link>
            </div>
          </div>
          <p>Shared demo: anyone can add entries to this demo data.</p>
        </div>
      </footer>

      {/* Polite live region for toasts */}
      <div aria-live="polite" className="no-print fixed bottom-4 right-4 z-50">
        {toastMessage && (
          <div className="flex items-center gap-2 rounded-xl bg-ink px-4 py-3 text-[14px] font-medium text-white shadow-md">
            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{toastMessage}</span>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss notification"
              className="ml-2 rounded p-0.5 text-white/80 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
