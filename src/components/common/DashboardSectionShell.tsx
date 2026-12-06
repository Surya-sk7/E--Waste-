import React from 'react';
import { BreadcrumbItem } from '../../types';
import { Breadcrumbs } from './Breadcrumbs';

interface DashboardSectionShellProps {
  title: string;
  description: string;
  breadcrumbs: BreadcrumbItem[];
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export const DashboardSectionShell: React.FC<DashboardSectionShellProps> = ({
  title,
  description,
  breadcrumbs,
  actions,
  children,
}) => {
  return (
    <div className="space-y-6">
      <div>
        <Breadcrumbs items={breadcrumbs} />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#1E293B]">{title}</h2>
            <p className="mt-1 text-sm text-[#64748B]">{description}</p>
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
        </div>
      </div>
      {children}
    </div>
  );
};
