import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../utils/cn';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalItems?: number;
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
}) => {
  if (totalPages <= 1 && !totalItems) return null;

  const pages = Array.from({ length: Math.max(1, totalPages) }, (_, idx) => idx + 1);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-4 text-sm">
      <p className="text-[#64748B]">
        Page <span className="font-semibold text-[#1E293B]">{currentPage}</span> of{' '}
        <span className="font-semibold text-[#1E293B]">{Math.max(1, totalPages)}</span>
        {typeof totalItems === 'number' && ` (${totalItems} items)`}
      </p>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#1E293B] hover:bg-[#F0FDF4] disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        {pages.map((page) => (
          <button
            key={page}
            type="button"
            onClick={() => onPageChange(page)}
            className={cn(
              'inline-flex h-8 min-w-[2rem] items-center justify-center rounded-lg px-2 text-xs font-semibold transition-colors',
              page === currentPage
                ? 'bg-[#14532D] text-white'
                : 'border border-[#E2E8F0] bg-white text-[#1E293B] hover:bg-[#F0FDF4]'
            )}
          >
            {page}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#1E293B] hover:bg-[#F0FDF4] disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Next page"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
