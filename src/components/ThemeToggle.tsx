import { Moon, Sun } from 'lucide-react';
import { useReadingTheme } from '@/app/ThemeContext';

interface ThemeToggleProps {
  className?: string;
  variant?: 'default' | 'subtle' | 'pill';
}

export function ThemeToggle({ className = '' }: ThemeToggleProps) {
  const { theme, setTheme } = useReadingTheme();

  return (
    <div
      role="group"
      aria-label="Color theme"
      className={`inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] p-1 ${className}`}
    >
      <button
        type="button"
        aria-pressed={theme === 'light'}
        onClick={() => setTheme('light')}
        className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors duration-200 cursor-pointer whitespace-nowrap ${
          theme === 'light'
            ? 'bg-[var(--text)] text-[var(--bg)]'
            : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
        }`}
      >
        <Sun className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Light</span>
      </button>
      <button
        type="button"
        aria-pressed={theme === 'dark'}
        onClick={() => setTheme('dark')}
        className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors duration-200 cursor-pointer whitespace-nowrap ${
          theme === 'dark'
            ? 'bg-[var(--text)] text-[var(--bg)]'
            : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
        }`}
      >
        <Moon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Dark</span>
      </button>
    </div>
  );
}
