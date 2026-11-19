import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

interface ThemeToggleProps {
  variant?: 'default' | 'dark-surface';
  className?: string;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  variant = 'default',
  className = ''
}) => {
  const { isDark, toggleTheme } = useTheme();

  const baseStyles =
    variant === 'dark-surface'
      ? 'bg-neutral-800 hover:bg-neutral-700 text-amber-300 border border-neutral-700 hover:border-[#E9A923]/60'
      : 'bg-neutral-100 hover:bg-neutral-200/80 text-neutral-700 border border-neutral-200 dark:bg-slate-800/90 dark:hover:bg-slate-700 dark:text-amber-300 dark:border-slate-700';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`inline-flex items-center justify-center w-9 h-9 rounded-lg transition-colors duration-200 shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E9A923] ${baseStyles} ${className}`}
    >
      {isDark ? (
        <Sun className="w-4 h-4 text-[#F6C65B]" />
      ) : (
        <Moon className="w-4 h-4 text-slate-700 dark:text-slate-200" />
      )}
    </button>
  );
};
