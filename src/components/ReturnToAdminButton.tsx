import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '@/app/AuthContext';

/**
 * Compact ultra-transparent owner-only studio return pill pinned strictly
 * underneath the Vinay.World wordmark. Uses CSS grid-template-columns
 * (0fr -> 1fr) so the pill expands cleanly to the right while the left edge
 * and arrow icon stay rock-solid in place with zero transform drift or jump.
 */
export function ReturnToAdminButton() {
  const { status } = useAuth();
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    const updateScroll = () => {
      const y = window.scrollY;
      setScrolled((prev) => (prev ? y > 16 : y > 40));
    };
    setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', updateScroll, { passive: true });
    return () => window.removeEventListener('scroll', updateScroll);
  }, [pathname]);

  if (status !== 'authorized_owner' || pathname.startsWith('/admin')) {
    return null;
  }

  const expanded = !scrolled || hovered || focused;

  return (
    <div className="fixed inset-x-0 top-[4.5rem] z-40 pointer-events-none">
      <div className="max-w-[1360px] mx-auto px-6 md:px-10 flex justify-start">
        <Link
          to="/admin"
          aria-label="Return to Admin Studio"
          title="Return to Admin"
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className="pointer-events-auto group inline-flex items-center h-7 px-[7px] rounded-full bg-[var(--bg)]/25 dark:bg-black/25 backdrop-blur-xl border border-[var(--text)]/15 dark:border-white/20 hover:border-[var(--accent)]/70 hover:bg-[var(--bg)]/45 dark:hover:bg-black/40 text-[11px] font-medium tracking-[0.015em] text-[var(--text)] hover:text-[var(--accent)] shadow-[0_4px_20px_-6px_rgba(0,0,0,0.28)] transition-[border-color,background-color,color,box-shadow] duration-200 whitespace-nowrap select-none"
        >
          <span className="w-3 h-3 inline-flex items-center justify-center shrink-0 text-[var(--accent)]">
            <ArrowLeft className="w-3 h-3" aria-hidden="true" />
          </span>

          <span
            className="grid overflow-hidden transition-[grid-template-columns] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ gridTemplateColumns: expanded ? '1fr' : '0fr' }}
          >
            <span
              className={`min-w-0 overflow-hidden whitespace-nowrap transition-opacity ease-out ${
                expanded ? 'opacity-100 duration-200 delay-75' : 'opacity-0 duration-100'
              }`}
            >
              <span className="inline-block pl-1.5 pr-1">Return to Admin</span>
            </span>
          </span>
        </Link>
      </div>
    </div>
  );
}
