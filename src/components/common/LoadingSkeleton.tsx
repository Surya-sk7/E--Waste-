import React from 'react';
import { cn } from '../../utils/cn';

interface LoadingSkeletonProps {
  lines?: number;
  className?: string;
}

export const LoadingSkeleton: React.FC<LoadingSkeletonProps> = ({
  lines = 3,
  className,
}) => {
  return (
    <div className={cn('eco-card animate-pulse space-y-3 p-5', className)}>
      <div className="h-4 w-1/3 rounded bg-slate-200" />
      {Array.from({ length: lines }).map((_, idx) => (
        <div
          key={idx}
          className={cn('h-3 rounded bg-slate-200', idx === lines - 1 ? 'w-2/3' : 'w-full')}
        />
      ))}
    </div>
  );
};
