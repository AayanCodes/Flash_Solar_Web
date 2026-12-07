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

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      style={{ backgroundColor: '#e3c4c4' }}
      className={`inline-flex items-center justify-center w-9 h-9 rounded-lg transition-colors duration-200 shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E9A923] ${className}`}
    >
      <span style={{ backgroundColor: '#ebbaba', color: '#0b0a0a' }} className="inline-flex items-center justify-center w-full h-full rounded-md">
        {isDark ? (
          <Sun className="w-4 h-4 text-[#F6C65B]" />
        ) : (
          <Moon className="w-4 h-4 text-slate-700 dark:text-slate-200" />
        )}
      </span>
    </button>
  );
};
