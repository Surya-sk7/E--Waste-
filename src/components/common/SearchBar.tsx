import React from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '../../utils/cn';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChange,
  placeholder = 'Search...',
  className,
}) => {
  return (
    <div className={cn('relative flex items-center', className)}>
      <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#64748B]" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-[#E2E8F0] bg-white py-2 pl-9 pr-9 text-sm text-[#1E293B] placeholder:text-[#64748B] focus:border-[#16A34A] focus:outline-none focus:ring-2 focus:ring-[#22C55E]/20"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2.5 rounded p-0.5 text-[#64748B] hover:bg-slate-100 hover:text-[#1E293B]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
};
