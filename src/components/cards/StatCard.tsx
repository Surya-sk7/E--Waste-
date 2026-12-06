import React from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { cn } from '../../utils/cn';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: string;
  trendDirection?: 'up' | 'down' | 'neutral';
  icon?: React.ReactNode;
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  trend,
  trendDirection = 'up',
  icon,
  className,
}) => {
  return (
    <div className={cn('eco-card p-5 transition-shadow hover:shadow-card-hover', className)}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">{title}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-[#1E293B]">{value}</p>
        </div>
        {icon && (
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F0FDF4] text-[#16A34A]">
            {icon}
          </div>
        )}
      </div>
      {(trend || subtitle) && (
        <div className="mt-3 flex items-center gap-2 text-xs">
          {trend && (
            <span
              className={cn(
                'inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-semibold',
                trendDirection === 'up' && 'bg-[#F0FDF4] text-[#14532D]',
                trendDirection === 'down' && 'bg-rose-50 text-rose-700',
                trendDirection === 'neutral' && 'bg-slate-100 text-[#64748B]'
              )}
            >
              {trendDirection === 'up' && <ArrowUpRight className="h-3.5 w-3.5" />}
              {trendDirection === 'down' && <ArrowDownRight className="h-3.5 w-3.5" />}
              {trend}
            </span>
          )}
          {subtitle && <span className="text-[#64748B]">{subtitle}</span>}
        </div>
      )}
    </div>
  );
};
