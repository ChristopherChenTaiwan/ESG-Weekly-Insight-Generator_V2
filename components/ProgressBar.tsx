import React from 'react';

interface ProgressBarProps {
  progress: number;
  action: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({ progress, action }) => {
  return (
    <div className="w-full max-w-2xl mx-auto py-4">
      <div className="flex justify-between items-end mb-2">
        <span className="text-sm font-semibold text-slate-600 dark:text-slate-300 animate-pulse">
          {action}
        </span>
        <span className="text-xs font-mono font-bold text-slate-400 dark:text-slate-500">
          {progress}%
        </span>
      </div>
      
      <div className="w-full bg-slate-100 dark:bg-white/10 backdrop-blur-sm rounded-full h-1.5 overflow-hidden">
        <div 
          className="h-full bg-gradient-to-r from-amber-500 via-rose-500 to-amber-500 rounded-full transition-all duration-500 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
};
