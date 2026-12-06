import React from 'react';
import { ChevronRight, Home } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BreadcrumbItem } from '../../types';

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
}

export const Breadcrumbs: React.FC<BreadcrumbsProps> = ({ items }) => {
  return (
    <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs text-[#64748B]">
      <Link to="/" className="inline-flex items-center hover:text-[#14532D]">
        <Home className="h-3.5 w-3.5" />
      </Link>
      {items.map((item, idx) => (
        <React.Fragment key={`${item.label}-${idx}`}>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          {item.href && idx < items.length - 1 ? (
            <Link to={item.href} className="font-medium hover:text-[#14532D]">
              {item.label}
            </Link>
          ) : (
            <span className="font-semibold text-[#1E293B]">{item.label}</span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
};
