import { Link } from 'react-router-dom';
import { ArrowUpRight, Compass } from 'lucide-react';
import { motion } from 'framer-motion';
import { fetchPublicSocials } from '@/lib/publicRepository';
import { useAsyncData } from '@/lib/useAsyncData';
import { getSocialBrandStyle, SocialPlatformIcon } from './PublicPagePrimitives';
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
      <div className="max-w-[1360px] mx-auto px-6 md:px-10 pt-14 pb-8 md:pt-16 md:pb-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-12 items-start">
          {/* Left: Brand signature + short tagline + desktop ThemeToggle */}
          <div className="md:col-span-5 space-y-4">
            <Link
              to="/"
              className="font-display text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-[var(--text)] hover:text-[var(--accent)] transition-colors duration-200 inline-block"
            >
              Vinay.World
            </Link>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)] max-w-xs">
              Personal archive of stories, places, culture, and photographs — Singrauli to Bengaluru.
            </p>
            <div className="hidden md:block pt-1">
              <ThemeToggle />
            </div>
          </div>

          {/* Center: Clean 2-column aligned Explore grid */}
          <nav aria-label="Footer navigation" className="md:col-span-4 space-y-4">
            <p className="font-mono text-xs uppercase tracking-[0.12em] text-[var(--text-muted)]">
              Explore
            </p>
            <ul className="grid grid-cols-2 gap-x-8 gap-y-2.5 text-sm text-[var(--text-secondary)] max-w-[260px]">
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
          </nav>

          {/* Right: Clean aligned Elsewhere grid */}
          <div className="md:col-span-3 space-y-4">
            <p className="font-mono text-xs uppercase tracking-[0.12em] text-[var(--text-muted)]">
              Elsewhere
            </p>
            <ul className="grid grid-cols-2 md:grid-cols-1 gap-x-6 gap-y-2.5 text-sm text-[var(--text-secondary)]">
              {visibleSocials.map((social) => {
                const brand = getSocialBrandStyle(
                  social.platformKey,
                  social.profileUrl,
                  social.displayName
                );
                return (
                  <li key={social.id}>
                    <motion.a
                      href={social.profileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      whileHover={{ x: 3 }}
                      whileTap={{ scale: 0.97 }}
                      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                      className="group inline-flex items-center gap-2.5 transition-colors duration-200"
                    >
                      <span
                        className={`w-6 h-6 rounded-md border inline-flex items-center justify-center shrink-0 transition-all duration-200 group-hover:scale-110 group-hover:-rotate-6 ${brand.tintClass} ${brand.shadowClass}`}
                      >
                        <SocialPlatformIcon
                          platformKey={social.platformKey}
                          profileUrl={social.profileUrl}
                          displayName={social.displayName}
                          className="w-3.5 h-3.5"
                        />
                      </span>
                      <span className={`transition-colors duration-200 ${brand.hoverTextClass}`}>
                        {social.displayName}
                      </span>
                      <ArrowUpRight
                        className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--accent)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden="true"
                      />
                    </motion.a>
                  </li>
                );
              })}
              <li>
                <motion.div
                  whileHover={{ x: 3 }}
                  whileTap={{ scale: 0.97 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="inline-block"
                >
                  <Link
                    to="/socials"
                    className="group inline-flex items-center gap-2.5 text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors duration-200"
                  >
                    <span className="w-6 h-6 rounded-md border border-[var(--border)] bg-[var(--bg)]/70 inline-flex items-center justify-center shrink-0 transition-all duration-200 group-hover:scale-110 group-hover:rotate-12 group-hover:border-[var(--accent)]/60">
                      <Compass className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
                    </span>
                    <span>Directory</span>
                    <ArrowUpRight
                      className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </motion.div>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom aligned legal & copyright strip */}
        <div className="mt-12 pt-6 border-t border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono text-xs text-[var(--text-muted)]">
          <p>© {new Date().getFullYear()} vinay.world. All rights reserved.</p>
          <div className="flex items-center gap-3">
            <Link
              to="/privacy"
              className="hover:text-[var(--text)] transition-colors duration-200"
            >
              Privacy Policy
            </Link>
            <span aria-hidden="true" className="text-[var(--border-strong)]">
              |
            </span>
            <Link
              to="/terms"
              className="hover:text-[var(--text)] transition-colors duration-200"
            >
              Terms of Use
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
