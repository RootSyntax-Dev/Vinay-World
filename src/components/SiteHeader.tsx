import { useState, useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, Moon, Search, Sun, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useReadingTheme } from '@/app/ThemeContext';
import { EDITORIAL_EASE } from './EditorialPrimitives';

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
  const { theme, setTheme } = useReadingTheme();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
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
                  isActive ? 'text-[var(--text)] font-medium' : 'hover:text-[var(--text)]'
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
              className="inline-flex items-center gap-2 h-9 px-2.5 md:px-3 border border-[var(--border)] bg-[var(--bg-subtle)]/60 text-[var(--text-secondary)] hover:text-[var(--text)] hover:border-[var(--border-strong)] transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0"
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
            className="hidden md:inline-flex items-center px-4 py-2 text-xs font-medium tracking-[0.02em] bg-[var(--text)] text-[var(--bg)] hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)] transition-colors duration-200 whitespace-nowrap shrink-0"
          >
            About
          </Link>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((open) => !open)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 text-[var(--text)] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </header>

    {/* Full-height frosted-glass editorial mobile drawer (< 768px) */}
    <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            aria-label="Mobile navigation"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
            className="fixed inset-x-0 top-16 bottom-0 z-50 md:hidden bg-[var(--bg)]/95 backdrop-blur-xl border-t border-[var(--border)] flex flex-col justify-between px-6 py-8 overflow-y-auto"
          >
            <div className="space-y-8">
              {/* Quick search trigger inside drawer */}
              {onOpenSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenSearch();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] text-sm text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text)] transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Search className="w-4 h-4 text-[var(--text-muted)]" aria-hidden="true" />
                    <span>Search the archive...</span>
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--text-muted)]">
                    ⌘K
                  </span>
                </button>
              )}

              {/* Large serif navigation links with active dot indicator */}
              <div className="flex flex-col divide-y divide-[var(--border)]">
                {MOBILE_DRAWER_MAIN.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `py-4 flex items-center justify-between gap-4 transition-colors ${
                        isActive
                          ? 'text-[var(--text)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span className="inline-flex items-center gap-3 font-display text-3xl font-medium tracking-[-0.025em] leading-none">
                          {isActive && (
                            <span
                              className="w-2 h-2 rounded-full bg-amber-600 dark:bg-amber-400 shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <span>{item.label}</span>
                        </span>
                        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--text-muted)]">
                          {item.cue}
                        </span>
                      </>
                    )}
                  </NavLink>
                ))}
              </div>

              <div className="flex items-center gap-6 pt-1">
                {MOBILE_DRAWER_SECONDARY.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `font-mono text-xs uppercase tracking-[0.12em] transition-colors ${
                        isActive
                          ? 'text-amber-700 dark:text-amber-400 font-medium'
                          : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </div>
            </div>

            {/* Bottom theme switcher pill */}
            <div className="pt-8 mt-8 border-t border-[var(--border)] flex items-center justify-between gap-4">
              <span className="font-mono text-xs uppercase tracking-[0.12em] text-[var(--text-muted)]">
                Appearance
              </span>
              <div
                role="group"
                aria-label="Color theme"
                className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] p-1"
              >
                <button
                  type="button"
                  aria-pressed={theme === 'light'}
                  onClick={() => setTheme('light')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    theme === 'light'
                      ? 'bg-[var(--text)] text-[var(--bg)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Light</span>
                </button>
                <button
                  type="button"
                  aria-pressed={theme === 'dark'}
                  onClick={() => setTheme('dark')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    theme === 'dark'
                      ? 'bg-[var(--text)] text-[var(--bg)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Dark</span>
                </button>
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </>
  );
}
