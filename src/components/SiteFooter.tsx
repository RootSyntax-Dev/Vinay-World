import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { fetchPublicSocials } from '@/lib/publicRepository';
import { useAsyncData } from '@/lib/useAsyncData';
import { ThemeToggle } from './ThemeToggle';

const QUICK_ROUTES = [
  { label: 'Visuals', to: '/visuals' },
  { label: 'Travels', to: '/travels' },
  { label: 'Culture', to: '/culture' },
  { label: 'Journal', to: '/journal' },
  { label: 'Collections', to: '/collections' },
  { label: 'Timeline', to: '/timeline' },
  { label: 'About', to: '/about' },
];

export function SiteFooter() {
  const { data: socials } = useAsyncData(() => fetchPublicSocials(6), []);
  const visibleSocials = socials ?? [];

  return (
    <footer className="mt-24 border-t border-[var(--border)] bg-[var(--bg-subtle)]/60">
      <div className="max-w-[1360px] mx-auto px-6 md:px-10 py-14 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-8 items-start">
          {/* Left: Brand signature + short tagline */}
          <div className="md:col-span-4 space-y-3">
            <Link
              to="/"
              className="font-display text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-[var(--text)] hover:text-[var(--accent)] transition-colors duration-200 inline-block"
            >
              Vinay.World
            </Link>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)] max-w-xs">
              Personal archive of stories, places, culture, and photographs — Singrauli to Bengaluru.
            </p>
            <div className="pt-1">
              <ThemeToggle variant="subtle" />
            </div>
          </div>

          {/* Center: Quick route links */}
          <nav
            aria-label="Footer navigation"
            className="md:col-span-4 md:flex md:flex-col md:items-center"
          >
            <div className="space-y-3">
              <p className="font-mono text-xs uppercase tracking-[0.12em] text-[var(--text-muted)]">
                Explore
              </p>
              <ul className="flex flex-wrap gap-x-5 gap-y-2.5 text-sm text-[var(--text-secondary)] max-w-xs">
                {QUICK_ROUTES.map((link) => (
                  <li key={link.to}>
                    <Link
                      to={link.to}
                      className="editorial-link hover:text-[var(--text)] transition-colors duration-200"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </nav>

          {/* Right: Social/external links + current year */}
          <div className="md:col-span-4 md:text-right space-y-3">
            <p className="font-mono text-xs uppercase tracking-[0.12em] text-[var(--text-muted)]">
              Elsewhere
            </p>
            <ul className="flex flex-wrap md:justify-end gap-x-4 gap-y-2 text-sm text-[var(--text-secondary)]">
              {visibleSocials.map((social) => (
                <li key={social.id}>
                  <a
                    href={social.profileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-1 hover:text-[var(--text)] transition-colors duration-200"
                  >
                    <span>{social.displayName}</span>
                    <ArrowUpRight
                      className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--accent)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </a>
                </li>
              ))}
              <li>
                <Link
                  to="/socials"
                  className="group inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors duration-200"
                >
                  <span>Directory</span>
                  <ArrowUpRight
                    className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            </ul>
            <p className="font-mono text-xs text-[var(--text-muted)] pt-2">
              © {new Date().getFullYear()} Vinay.World
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
