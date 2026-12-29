import { useState, useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { EDITORIAL_EASE } from './EditorialPrimitives';
import { ThemeToggle } from './ThemeToggle';

const PRIMARY_NAV = [
  { label: 'Visuals', to: '/visuals', cue: 'Photo Gallery' },
  { label: 'Travels', to: '/travels', cue: 'Journey Chapters' },
  { label: 'Culture', to: '/culture', cue: 'Favorites & Media' },
  { label: 'Journal', to: '/journal', cue: 'Essays & Notes' },
  { label: 'Collections', to: '/collections', cue: 'Curated Lists' },
];

const MOBILE_DRAWER_MAIN = [
  ...PRIMARY_NAV,
  { label: 'About', to: '/about', cue: 'Story & Principles' },
];

const MOBILE_DRAWER_SECONDARY = [
  { label: 'Timeline', to: '/timeline' },
  { label: 'Socials', to: '/socials' },
];

export function SiteHeader({ onOpenSearch }: { onOpenSearch?: () => void }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  return (
    <>
    <header className="sticky top-0 z-40 w-full bg-[var(--bg)]/80 backdrop-blur-md border-b border-[var(--border)]">
      <div className="max-w-[1360px] mx-auto px-6 md:px-10 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <Link
          to="/"
          className="font-display text-2xl font-medium tracking-[-0.02em] text-[var(--text)] whitespace-nowrap shrink-0 hover:text-[var(--accent)] transition-colors duration-200"
        >
          Vinay.World
        </Link>

        {/* Zone 2: 5 concise single-line navigation links with shared layoutId underline */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm text-[var(--text-secondary)]"
        >
          {PRIMARY_NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              title={`${item.label} — ${item.cue}`}
              className={({ isActive }) =>
                `relative py-1 whitespace-nowrap shrink-0 transition-colors duration-200 ${
                  isActive
                    ? 'text-[var(--text)] font-medium'
                    : 'editorial-link hover:text-[var(--text)]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span>{item.label}</span>
                  {isActive && (
                    <motion.span
                      layoutId="header-active-underline"
                      transition={{ duration: 0.32, ease: EDITORIAL_EASE }}
                      className="absolute left-0 right-0 -bottom-[2px] h-[1px] bg-[var(--accent)]"
                      aria-hidden="true"
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: Quick-jump search + primary About action + mobile trigger */}
        <div className="flex items-center gap-2.5 shrink-0">
          {onOpenSearch && (
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Quick search across archive (Ctrl+K)"
              title="Search archive (Cmd/Ctrl + K)"
              className="inline-flex items-center gap-2 h-9 px-2.5 md:px-3 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)]/70 text-[var(--text-secondary)] hover:text-[var(--text)] hover:border-[var(--border-strong)] transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Search className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden lg:inline font-mono text-[10px] tracking-[0.04em] text-[var(--text-muted)]">
                ⌘K
              </span>
            </button>
          )}

          <Link
            to="/about"
            title="About — Story & Principles"
            className="hidden md:inline-flex items-center rounded-lg px-4 py-2 text-xs font-medium tracking-[0.02em] bg-[var(--text)] text-[var(--bg)] hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)] transition-colors duration-200 whitespace-nowrap shrink-0"
          >
            About
          </Link>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((open) => !open)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-[var(--text)] hover:bg-[var(--surface)] transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </header>

    {/* Floating translucent frosted-glass mobile popup (< 768px) */}
    <AnimatePresence>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: EDITORIAL_EASE }}
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 glass-backdrop"
            aria-hidden="true"
          />

          <motion.nav
            aria-label="Mobile navigation"
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.97 }}
            transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
            className="fixed top-3 left-3 right-3 sm:left-auto sm:right-5 sm:w-[360px] max-h-[calc(100dvh-1.5rem)] rounded-2xl border glass-popup flex flex-col overflow-hidden"
          >
            {/* Compact popup header */}
            <div className="shrink-0 flex items-center justify-between px-5 py-3.5 border-b border-[var(--border)]/60">
              <Link
                to="/"
                onClick={() => setMobileOpen(false)}
                className="font-display text-xl font-medium tracking-[-0.02em] text-[var(--text)]"
              >
                Vinay.World
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-[var(--border)]/70 glass-surface text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto subtle-scrollbar px-5 py-5 space-y-5">
              {/* Quick search trigger inside popup */}
              {onOpenSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenSearch();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-[var(--border)]/75 glass-surface text-sm text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text)] transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Search className="w-4 h-4 text-[var(--text-muted)]" aria-hidden="true" />
                    <span>Search the archive...</span>
                  </span>
                  <span className="font-mono text-[10px] tracking-[0.04em] text-[var(--text-muted)]">
                    ⌘K
                  </span>
                </button>
              )}

              {/* Refined editorial links with active dot indicator */}
              <div className="flex flex-col divide-y divide-[var(--border)]/55">
                {MOBILE_DRAWER_MAIN.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `py-3 flex items-center justify-between gap-4 transition-colors ${
                        isActive
                          ? 'text-[var(--text)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span className="inline-flex items-center gap-2.5 font-display text-[26px] font-medium tracking-[-0.02em] leading-none">
                          {isActive && (
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <span>{item.label}</span>
                        </span>
                        <span className="font-mono text-[10px] tracking-[0.02em] text-[var(--text-muted)] shrink-0 text-right">
                          {item.cue}
                        </span>
                      </>
                    )}
                  </NavLink>
                ))}
              </div>

              {/* Secondary links + theme switcher */}
              <div className="flex items-center gap-5 pt-1">
                {MOBILE_DRAWER_SECONDARY.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `font-mono text-[11px] uppercase tracking-[0.12em] transition-colors ${
                        isActive
                          ? 'text-[var(--accent)] font-medium'
                          : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </div>

              <div className="pt-4 border-t border-[var(--border)]/60 flex items-center justify-between gap-4">
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  Appearance
                </span>
                <ThemeToggle />
              </div>
            </div>
          </motion.nav>
        </div>
      )}
    </AnimatePresence>
    </>
  );
}
