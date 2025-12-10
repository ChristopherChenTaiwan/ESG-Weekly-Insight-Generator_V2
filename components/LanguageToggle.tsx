import React from 'react';
import { Language } from '../types';

interface LanguageToggleProps {
  language: Language;
  onChange: (lang: Language) => void;
}

export const LanguageToggle: React.FC<LanguageToggleProps> = ({ language, onChange }) => {
  return (
    <div className="p-1 rounded-xl flex relative transition-colors border border-white/20 shadow-sm
      bg-white/30 backdrop-blur-md
      dark:bg-black/30 dark:border-white/10">
      
      <button
        onClick={() => onChange('ZH')}
        className={`relative z-10 px-4 py-1.5 rounded-lg text-xs font-bold transition-all duration-300
          ${language === 'ZH'
            ? 'bg-white text-blue-600 shadow-sm dark:bg-gray-700 dark:text-white'
            : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200'
        }`}
      >
        中文
      </button>
      <button
        onClick={() => onChange('EN')}
        className={`relative z-10 px-4 py-1.5 rounded-lg text-xs font-bold transition-all duration-300
          ${language === 'EN'
            ? 'bg-white text-blue-600 shadow-sm dark:bg-gray-700 dark:text-white'
            : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200'
        }`}
      >
        EN
      </button>
    </div>
  );
};