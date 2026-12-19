import { useState, useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { EDITORIAL_EASE } from './EditorialPrimitives';

const PRIMARY_NAV = [
  { label: 'Visuals', to: '/visuals' },
  { label: 'Travels', to: '/travels' },
  { label: 'Culture', to: '/culture' },
  { label: 'Journal', to: '/journal' },
  { label: 'Collections', to: '/collections' },
];

export function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  return (
    <header className="sticky top-0 z-40 w-full bg-[var(--bg)]/90 backdrop-blur-md border-b border-[var(--border)]">
      <div className="max-w-[1360px] mx-auto px-6 md:px-10 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <Link
          to="/"
          className="font-display text-2xl font-medium tracking-[-0.02em] text-[var(--text)] whitespace-nowrap shrink-0"
        >
          Vinay.World
        </Link>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm text-[var(--text-secondary)]"
        >
          {PRIMARY_NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `editorial-link whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'text-[var(--text)] font-medium after:scale-x-100'
                    : 'hover:text-[var(--text)]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: 1 primary action + mobile trigger */}
        <div className="flex items-center shrink-0">
          <Link
            to="/about"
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

      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            aria-label="Mobile navigation"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
            className="md:hidden border-b border-[var(--border)] bg-[var(--bg)] px-6 py-6"
          >
            <div className="flex flex-col divide-y divide-[var(--border)]">
              {[...PRIMARY_NAV, { label: 'About', to: '/about' }, { label: 'Socials', to: '/socials' }].map(
                (item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="py-3.5 min-h-[44px] flex items-center font-display text-2xl text-[var(--text)] hover:text-[var(--accent)] transition-colors"
                  >
                    {item.label}
                  </Link>
                )
              )}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
