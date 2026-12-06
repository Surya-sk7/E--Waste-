import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, LayoutDashboard, LogOut, Settings, User as UserIcon } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { getDashboardPathForRole, ROLE_LABELS } from '../../utils/roleRouting';

export const ProfileDropdown: React.FC = () => {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!user) return null;

  const dashboardPath = getDashboardPathForRole(user.role);
  const profilePath =
    user.role === 'individual' || user.role === 'business'
      ? '/user/profile'
      : user.role === 'recycler'
      ? '/recycler/profile'
      : user.role === 'collector'
      ? '/collector/profile'
      : '/admin/settings';

  const settingsPath =
    user.role === 'individual' || user.role === 'business'
      ? '/user/settings'
      : user.role === 'recycler'
      ? '/recycler/settings'
      : user.role === 'collector'
      ? '/collector/profile'
      : '/admin/settings';

  const handleLogout = async () => {
    setOpen(false);
    await logout();
    showToast({ title: 'Signed out', description: 'You have been logged out safely.', variant: 'info' });
    navigate('/login');
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-2.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-left hover:border-[#16A34A] hover:bg-[#F0FDF4]"
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#14532D] text-xs font-bold text-white">
          {user.avatarInitials}
        </div>
        <div className="hidden text-left sm:block">
          <p className="text-xs font-semibold leading-tight text-[#1E293B]">{user.name}</p>
          <p className="text-[11px] leading-tight text-[#64748B]">{ROLE_LABELS[user.role]}</p>
        </div>
        <ChevronDown className="h-4 w-4 text-[#64748B]" />
      </button>

      {open && (
        <div className="absolute right-0 z-40 mt-2 w-56 rounded-xl border border-[#E2E8F0] bg-white py-1.5 shadow-xl">
          <div className="border-b border-[#E2E8F0] px-4 py-2.5">
            <p className="truncate text-sm font-semibold text-[#1E293B]">{user.name}</p>
            <p className="truncate text-xs text-[#64748B]">{user.email}</p>
          </div>
          <Link
            to={dashboardPath}
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#1E293B] hover:bg-[#F0FDF4] hover:text-[#14532D]"
          >
            <LayoutDashboard className="h-4 w-4 text-[#16A34A]" />
            Dashboard
          </Link>
          <Link
            to={profilePath}
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#1E293B] hover:bg-[#F0FDF4] hover:text-[#14532D]"
          >
            <UserIcon className="h-4 w-4 text-[#16A34A]" />
            Profile
          </Link>
          <Link
            to={settingsPath}
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#1E293B] hover:bg-[#F0FDF4] hover:text-[#14532D]"
          >
            <Settings className="h-4 w-4 text-[#16A34A]" />
            Settings
          </Link>
          <div className="my-1 border-t border-[#E2E8F0]" />
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-sm font-medium text-rose-600 hover:bg-rose-50"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      )}
    </div>
  );
};
