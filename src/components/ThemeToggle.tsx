import { Moon, Sun } from 'lucide-react';
import { useReadingTheme } from '@/app/ThemeContext';

interface ThemeToggleProps {
  className?: string;
  variant?: 'default' | 'subtle';
}

export function ThemeToggle({ className = '', variant = 'default' }: ThemeToggleProps) {
  const { theme, toggleTheme } = useReadingTheme();
  const isDark = theme === 'dark';

  const variantClasses =
    variant === 'subtle'
      ? 'inline-flex items-center gap-2 py-1 font-mono text-[11px] tracking-[0.06em] text-[var(--text-secondary)] hover:text-[var(--accent)] border-b border-[var(--border-strong)] hover:border-[var(--accent)] transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0'
      : 'inline-flex items-center gap-2 px-3.5 py-2 font-mono text-[11px] tracking-[0.04em] border border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--accent)] hover:border-[var(--accent)] transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 min-h-[38px]';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light paper reading mode' : 'Switch to obsidian dark mode'}
      className={`${variantClasses} ${className}`}
    >
      {isDark ? (
        <>
          <Sun className="w-3.5 h-3.5 opacity-80" aria-hidden="true" />
          <span>Light paper</span>
        </>
      ) : (
        <>
          <Moon className="w-3.5 h-3.5 opacity-80" aria-hidden="true" />
          <span>Obsidian dark</span>
        </>
      )}
    </button>
  );
}
