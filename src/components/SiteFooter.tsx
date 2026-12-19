import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { fetchPublicSocials } from '@/lib/publicRepository';
import { useAsyncData } from '@/lib/useAsyncData';
import { ThemeToggle } from './ThemeToggle';

const ARCHIVE_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about' },
  { label: 'Timeline', to: '/timeline' },
  { label: 'Travels', to: '/travels' },
  { label: 'Journal', to: '/journal' },
  { label: 'Culture', to: '/culture' },
  { label: 'Collections', to: '/collections' },
  { label: 'Visuals', to: '/visuals' },
];

export function SiteFooter() {
  const location = useLocation();
  const isHome = location.pathname === '/';
  const { data: socials } = useAsyncData(
    () => (isHome ? Promise.resolve([]) : fetchPublicSocials(8)),
    [isHome]
  );
  const visibleSocials = socials ?? [];

  return (
    <footer className="mt-24 border-t border-[var(--border)] bg-[var(--bg-subtle)]">
      <div className="max-w-[1360px] mx-auto px-6 md:px-10 pt-16 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 md:gap-10 pb-12 border-b border-[var(--border)]">
          {/* Column 1: Brand & Personal Note */}
          <div className="md:col-span-5 space-y-5">
            <Link
              to="/"
              className="font-display text-3xl font-medium tracking-[-0.02em] text-[var(--text)] hover:text-[var(--accent)] transition-colors duration-200 inline-block"
            >
              Vinay.World
            </Link>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)] max-w-sm">
              Notes from a life in motion—weekend roads, late-night playlists, and snapshots between Singrauli, Bhopal, and Bengaluru.
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 pt-1">
              <span className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.04em] text-[var(--text-muted)]">
                <span
                  className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] opacity-85 shrink-0"
                  aria-hidden="true"
                />
                <span>Based in Bengaluru, India</span>
              </span>
              <span className="text-[var(--border-strong)] select-none hidden sm:inline" aria-hidden="true">
                ·
              </span>
              <ThemeToggle variant="subtle" />
            </div>
          </div>

          {/* Column 2: Navigate (Balanced 2-column sub-grid) */}
          <nav
            aria-label="Footer navigation"
            className="md:col-span-4 md:pl-6 space-y-4"
          >
            <h2 className="font-mono text-xs uppercase tracking-widest text-[var(--text-muted)]">
              Navigate
            </h2>
            <ul className="grid grid-cols-2 gap-x-8 gap-y-2.5 max-w-[260px] text-sm text-[var(--text-secondary)]">
              {ARCHIVE_LINKS.map((link) => (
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
          </nav>

          {/* Column 3: Connect (Complementary on /, clean vertical stack elsewhere) */}
          <div className="md:col-span-3 space-y-4">
            <h2 className="font-mono text-xs uppercase tracking-widest text-[var(--text-muted)]">
              Connect
            </h2>

            {isHome ? (
              <div className="space-y-4">
                <p className="text-sm leading-relaxed text-[var(--text-secondary)] max-w-[240px]">
                  Active profiles are featured in Elsewhere above. Explore embeds, playlists, and every channel in one place.
                </p>
                <div className="pt-3 border-t border-[var(--border)] max-w-[220px]">
                  <Link
                    to="/socials"
                    className="group inline-flex items-center gap-1.5 text-sm text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors duration-200"
                  >
                    <span>View full directory</span>
                    <ArrowRight
                      className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {visibleSocials.length > 0 ? (
                  <ul className="space-y-2.5 text-sm text-[var(--text-secondary)]">
                    {visibleSocials.map((social) => (
                      <li key={social.id}>
                        <a
                          href={social.profileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group inline-flex items-center gap-1.5 hover:text-[var(--text)] transition-colors duration-200"
                        >
                          <span>{social.displayName}</span>
                          <ArrowUpRight
                            className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--accent)] transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                            aria-hidden="true"
                          />
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                    Published social profiles appear here when enabled.
                  </p>
                )}

                <div className="pt-3 border-t border-[var(--border)] max-w-[220px]">
                  <Link
                    to="/socials"
                    className="group inline-flex items-center gap-1.5 text-sm text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors duration-200"
                  >
                    <span>View full directory</span>
                    <ArrowRight
                      className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Bar: Human Colophon */}
        <div className="pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono text-[11px] tracking-[0.03em] text-[var(--text-muted)]">
          <p>© {new Date().getFullYear()} Vinay.World</p>
          <p>Crafted &amp; archived by Vinay · No ads, no algorithms</p>
        </div>
      </div>
    </footer>
  );
}
