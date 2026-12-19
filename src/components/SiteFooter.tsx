import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { fetchPublicSocials } from '@/lib/publicRepository';
import { useAsyncData } from '@/lib/useAsyncData';
import { ThemeToggle } from './ThemeToggle';

export function SiteFooter() {
  const { data: socials } = useAsyncData(() => fetchPublicSocials(8), []);
  const visibleSocials = socials ?? [];

  return (
    <footer className="mt-24 border-t border-[var(--border)] bg-[var(--bg-subtle)]">
      <div className="max-w-[1360px] mx-auto px-6 md:px-10 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 pb-12 border-b border-[var(--border)]">
          <div className="md:col-span-5 space-y-4">
            <Link
              to="/"
              className="font-display text-3xl font-medium tracking-[-0.02em] text-[var(--text)] inline-block"
            >
              Vinay.World
            </Link>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)] max-w-sm">
              A personal digital universe and living archive for photography, travel chapters, essays, and curated culture.
            </p>
            <ThemeToggle className="mt-2" />
          </div>

          <div className="md:col-span-3 space-y-3">
            <p className="font-mono text-[11px] tracking-[0.08em] text-[var(--text-muted)]">
              Archive
            </p>
            <ul className="space-y-2.5 text-sm text-[var(--text-secondary)]">
              {[
                { label: 'Home', to: '/' },
                { label: 'About', to: '/about' },
                { label: 'Visuals', to: '/visuals' },
                { label: 'Travels', to: '/travels' },
                { label: 'Culture', to: '/culture' },
                { label: 'Journal', to: '/journal' },
                { label: 'Collections', to: '/collections' },
              ].map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="editorial-link hover:text-[var(--text)] transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <p className="font-mono text-[11px] tracking-[0.08em] text-[var(--text-muted)]">
                Elsewhere
              </p>
              <Link
                to="/socials"
                className="font-mono text-[11px] text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors"
              >
                Full directory
              </Link>
            </div>
            {visibleSocials.length > 0 ? (
              <ul className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-sm text-[var(--text-secondary)]">
                {visibleSocials.map((social) => (
                  <li key={social.id}>
                    <a
                      href={social.profileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 hover:text-[var(--text)] transition-colors"
                    >
                      <span>{social.displayName}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[var(--text-secondary)]">
                Verified profile links appear here when published in the social directory.
              </p>
            )}
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 font-mono text-[11px] text-[var(--text-muted)]">
          <p>© {new Date().getFullYear()} Vinay.World</p>
          <p>Published archive · Privacy-first defaults</p>
        </div>
      </div>
    </footer>
  );
}
