import React from 'react';
import { Filter } from 'lucide-react';
import { cn } from '../../utils/cn';

export interface FilterOption {
  label: string;
  value: string;
}

interface FilterDropdownProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  options: FilterOption[];
  className?: string;
}

export const FilterDropdown: React.FC<FilterDropdownProps> = ({
  label,
  value,
  onChange,
  options,
  className,
}) => {
  return (
    <div className={cn('relative inline-flex items-center', className)}>
      <Filter className="pointer-events-none absolute left-3 h-4 w-4 text-[#64748B]" />
      <select
        aria-label={label ?? 'Filter'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="appearance-none rounded-lg border border-[#E2E8F0] bg-white py-2 pl-9 pr-8 text-sm font-medium text-[#1E293B] focus:border-[#16A34A] focus:outline-none focus:ring-2 focus:ring-[#22C55E]/20"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
};
