import { Moon, Sun } from 'lucide-react';
import { useReadingTheme } from '@/app/ThemeContext';

export function ThemeToggle({ className = '' }: { className?: string }) {
  const { theme, toggleTheme } = useReadingTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light paper reading mode' : 'Switch to dark cinema mode'}
      className={`inline-flex items-center gap-2 px-3.5 py-2 font-mono text-[11px] tracking-[0.04em] border border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--accent)] hover:border-[var(--accent)] transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 min-h-[38px] ${className}`}
    >
      {isDark ? (
        <>
          <Sun className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Light paper</span>
        </>
      ) : (
        <>
          <Moon className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Dark cinema</span>
        </>
      )}
    </button>
  );
}
