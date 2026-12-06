import React, { useState } from 'react';
import { Menu, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { NotificationDropdown } from '../common/NotificationDropdown';
import { ProfileDropdown } from '../common/ProfileDropdown';

interface DashboardHeaderProps {
  title: string;
  subtitle?: string;
  onOpenMobileMenu: () => void;
  actions?: React.ReactNode;
}

export const DashboardHeader: React.FC<DashboardHeaderProps> = ({
  title,
  subtitle,
  onOpenMobileMenu,
  actions,
}) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [globalQuery, setGlobalQuery] = useState('');

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = globalQuery.trim().toLowerCase();
    if (!q) return;
    if (q.includes('rec') || q.includes('greencore') || q.includes('pacific')) {
      navigate('/admin/recyclers');
    } else if (q.includes('col') || q.includes('devon')) {
      navigate('/admin/collectors');
    } else if (q.includes('ord')) {
      navigate('/admin/orders');
    } else if (q.includes('lst') || q.includes('mac') || q.includes('iphone')) {
      navigate('/admin/listings');
    } else if (q.includes('cmp') || q.includes('dispute')) {
      navigate('/admin/complaints');
    } else if (q.includes('aud')) {
      navigate('/admin/audit-logs');
    } else {
      navigate('/admin/users');
    }
    setGlobalQuery('');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/95 px-4 py-3.5 backdrop-blur-md sm:px-6 lg:px-8">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open sidebar"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#1E293B] lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-[#1E293B] sm:text-xl">{title}</h1>
            {subtitle && <p className="text-xs text-[#64748B]">{subtitle}</p>}
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {user?.role === 'admin' && (
            <form onSubmit={handleGlobalSearch} className="relative hidden md:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
              <input
                type="text"
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="Global jump (ORD-, REC-, LST-, CMP-)..."
                className="w-64 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-2 pl-9 pr-3 text-xs text-[#1E293B] placeholder:text-[#64748B] focus:border-[#16A34A] focus:bg-white focus:outline-none"
              />
            </form>
          )}
          {actions && <div className="hidden sm:flex sm:items-center sm:gap-2">{actions}</div>}
          <NotificationDropdown />
          <ProfileDropdown />
        </div>
      </div>
    </header>
  );
};
