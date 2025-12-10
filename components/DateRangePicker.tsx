import React from 'react';
import { DateRange } from '../types';

interface DateRangePickerProps {
  value: DateRange;
  onChange: (range: DateRange) => void;
  disabled?: boolean;
}

export const DateRangePicker: React.FC<DateRangePickerProps> = ({ value, onChange, disabled }) => {
  return (
    <div className="flex flex-col sm:flex-row gap-4 w-full">
      <div className="flex-1">
        <label className="block text-sm font-semibold mb-2 ml-1 text-gray-600 dark:text-gray-300">
          Start Date
        </label>
        <input
          type="date"
          className="w-full h-12 px-4 rounded-xl text-base transition-all outline-none border border-transparent
            bg-white/50 backdrop-blur-md text-gray-900 focus:bg-white/80 focus:ring-2 focus:ring-blue-500/50
            dark:bg-black/30 dark:text-white dark:focus:bg-black/50 dark:focus:ring-blue-400/50
            cursor-pointer"
          value={value.startDate}
          onChange={(e) => onChange({ ...value, startDate: e.target.value })}
          disabled={disabled}
        />
      </div>
      <div className="flex-1">
        <label className="block text-sm font-semibold mb-2 ml-1 text-gray-600 dark:text-gray-300">
          End Date
        </label>
        <input
          type="date"
          className="w-full h-12 px-4 rounded-xl text-base transition-all outline-none border border-transparent
            bg-white/50 backdrop-blur-md text-gray-900 focus:bg-white/80 focus:ring-2 focus:ring-blue-500/50
            dark:bg-black/30 dark:text-white dark:focus:bg-black/50 dark:focus:ring-blue-400/50
            cursor-pointer"
          value={value.endDate}
          onChange={(e) => onChange({ ...value, endDate: e.target.value })}
          disabled={disabled}
        />
      </div>
    </div>
  );
};