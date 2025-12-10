import React from 'react';
import { Theme } from '../types';
import { Moon, Sun } from 'lucide-react';

interface ThemeToggleProps {
  theme: Theme;
  onToggle: () => void;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ theme, onToggle }) => {
  return (
    <button
      onClick={onToggle}
      className="p-2.5 rounded-full transition-colors duration-200
        text-ios-subtext hover:bg-black/5 hover:text-ios-text
        dark:text-gray-400 dark:hover:bg-white/10 dark:hover:text-white"
      aria-label="Toggle Theme"
    >
      {theme === 'dark' ? <Moon size={20} /> : <Sun size={20} />}
    </button>
  );
};