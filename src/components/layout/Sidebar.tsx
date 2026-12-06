import React from 'react';
import {
  Award,
  BarChart3,
  Bell,
  Building2,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Cog,
  DollarSign,
  FileBadge2,
  FileText,
  Gift,
  HelpCircle,
  History,
  LayoutDashboard,
  Leaf,
  ListChecks,
  LogOut,
  Map as MapIcon,
  MessageSquareWarning,
  Package,
  PlusCircle,
  Recycle,
  Settings,
  ShieldAlert,
  ShoppingBag,
  Tag,
  Truck,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { UserRole } from '../../types';
import { cn } from '../../utils/cn';
import { ROLE_LABELS } from '../../utils/roleRouting';

interface SidebarItem {
  label: string;
  to: string;
  icon: React.ReactNode;
}

const ROLE_MENUS: Record<'user' | 'recycler' | 'collector' | 'admin', SidebarItem[]> = {
  user: [
    { label: 'Overview', to: '/user/dashboard', icon: <LayoutDashboard className="h-4 w-4 shrink-0" /> },
    { label: 'My E-Waste Listings', to: '/user/listings', icon: <Package className="h-4 w-4 shrink-0" /> },
    { label: 'Add E-Waste', to: '/user/listings/create', icon: <PlusCircle className="h-4 w-4 shrink-0" /> },
    { label: 'Recycler Offers', to: '/user/offers', icon: <Tag className="h-4 w-4 shrink-0" /> },
    { label: 'My Orders', to: '/user/orders', icon: <ShoppingBag className="h-4 w-4 shrink-0" /> },
    { label: 'Pickup Scheduling', to: '/user/pickups', icon: <Truck className="h-4 w-4 shrink-0" /> },
    { label: 'Find Recyclers', to: '/user/recyclers', icon: <Building2 className="h-4 w-4 shrink-0" /> },
    { label: 'Rewards', to: '/user/rewards', icon: <Gift className="h-4 w-4 shrink-0" /> },
    { label: 'Environmental Impact', to: '/user/impact', icon: <Leaf className="h-4 w-4 shrink-0" /> },
    { label: 'Certificates', to: '/user/certificates', icon: <FileBadge2 className="h-4 w-4 shrink-0" /> },
    { label: 'Support', to: '/user/support', icon: <HelpCircle className="h-4 w-4 shrink-0" /> },
    { label: 'Settings', to: '/user/settings', icon: <Settings className="h-4 w-4 shrink-0" /> },
  ],
  recycler: [
    { label: 'Overview', to: '/recycler/dashboard', icon: <LayoutDashboard className="h-4 w-4 shrink-0" /> },
    { label: 'Available E-Waste', to: '/recycler/listings', icon: <Package className="h-4 w-4 shrink-0" /> },
    { label: 'My Offers', to: '/recycler/offers', icon: <Tag className="h-4 w-4 shrink-0" /> },
    { label: 'Accepted Orders', to: '/recycler/orders', icon: <ShoppingBag className="h-4 w-4 shrink-0" /> },
    { label: 'Pickup Management', to: '/recycler/pickups', icon: <Truck className="h-4 w-4 shrink-0" /> },
    { label: 'Processing Management', to: '/recycler/processing', icon: <Recycle className="h-4 w-4 shrink-0" /> },
    { label: 'Certificates', to: '/recycler/certificates', icon: <Award className="h-4 w-4 shrink-0" /> },
    { label: 'Analytics', to: '/recycler/analytics', icon: <BarChart3 className="h-4 w-4 shrink-0" /> },
    { label: 'Business Profile', to: '/recycler/profile', icon: <UserIcon className="h-4 w-4 shrink-0" /> },
    { label: 'Verification', to: '/recycler/verification', icon: <ClipboardCheck className="h-4 w-4 shrink-0" /> },
    { label: 'Settings', to: '/recycler/settings', icon: <Settings className="h-4 w-4 shrink-0" /> },
  ],
  collector: [
    { label: 'Dashboard', to: '/collector/dashboard', icon: <LayoutDashboard className="h-4 w-4 shrink-0" /> },
    { label: 'My Assignments', to: '/collector/assignments', icon: <ListChecks className="h-4 w-4 shrink-0" /> },
    { label: 'Pickup Schedule', to: '/collector/schedule', icon: <CalendarClock className="h-4 w-4 shrink-0" /> },
    { label: 'Map and Routes', to: '/collector/routes', icon: <MapIcon className="h-4 w-4 shrink-0" /> },
    { label: 'Pickup History', to: '/collector/history', icon: <History className="h-4 w-4 shrink-0" /> },
    { label: 'Earnings', to: '/collector/earnings', icon: <DollarSign className="h-4 w-4 shrink-0" /> },
    { label: 'Notifications', to: '/collector/notifications', icon: <Bell className="h-4 w-4 shrink-0" /> },
    { label: 'Profile', to: '/collector/profile', icon: <UserIcon className="h-4 w-4 shrink-0" /> },
    { label: 'Settings', to: '/collector/settings', icon: <Settings className="h-4 w-4 shrink-0" /> },
  ],
  admin: [
    { label: 'Overview', to: '/admin/dashboard', icon: <LayoutDashboard className="h-4 w-4 shrink-0" /> },
    { label: 'User Management', to: '/admin/users', icon: <Users className="h-4 w-4 shrink-0" /> },
    { label: 'Recycler Management', to: '/admin/recyclers', icon: <Building2 className="h-4 w-4 shrink-0" /> },
    { label: 'Recycler Verification', to: '/admin/verification', icon: <ClipboardCheck className="h-4 w-4 shrink-0" /> },
    { label: 'Collector Management', to: '/admin/collectors', icon: <UserIcon className="h-4 w-4 shrink-0" /> },
    { label: 'E-Waste Listings', to: '/admin/listings', icon: <Package className="h-4 w-4 shrink-0" /> },
    { label: 'Offer Management', to: '/admin/offers', icon: <Tag className="h-4 w-4 shrink-0" /> },
    { label: 'Order Management', to: '/admin/orders', icon: <ShoppingBag className="h-4 w-4 shrink-0" /> },
    { label: 'Pickup Management', to: '/admin/pickups', icon: <Truck className="h-4 w-4 shrink-0" /> },
    { label: 'Processing Records', to: '/admin/processing', icon: <Recycle className="h-4 w-4 shrink-0" /> },
    { label: 'Certificates', to: '/admin/certificates', icon: <FileBadge2 className="h-4 w-4 shrink-0" /> },
    { label: 'Rewards', to: '/admin/rewards', icon: <Gift className="h-4 w-4 shrink-0" /> },
    { label: 'Complaints', to: '/admin/complaints', icon: <MessageSquareWarning className="h-4 w-4 shrink-0" /> },
    { label: 'Reports and Analytics', to: '/admin/reports', icon: <BarChart3 className="h-4 w-4 shrink-0" /> },
    { label: 'Platform Settings', to: '/admin/settings', icon: <Cog className="h-4 w-4 shrink-0" /> },
    { label: 'Audit Logs', to: '/admin/audit-logs', icon: <FileText className="h-4 w-4 shrink-0" /> },
  ],
};

interface SidebarProps {
  role: UserRole;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  role,
  mobileOpen,
  onCloseMobile,
  collapsed = false,
  onToggleCollapse,
}) => {
  const { logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const menuKey = role === 'individual' || role === 'business' ? 'user' : role;
  const items = ROLE_MENUS[menuKey];

  const handleLogout = async () => {
    onCloseMobile();
    await logout();
    showToast({ title: 'Signed out', description: 'You have been logged out safely.', variant: 'info' });
    navigate('/login');
  };

  const renderNavContent = (isCollapsed: boolean) => (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 items-center justify-between border-b border-[#E2E8F0] px-4">
        <Link to="/" className="flex items-center gap-2.5 overflow-hidden">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#14532D] text-white">
            <Leaf className="h-4 w-4 text-[#22C55E]" />
          </div>
          {!isCollapsed && (
            <span className="truncate text-base font-bold text-[#14532D]">
              EcoExchange <span className="text-[#16A34A]">AI</span>
            </span>
          )}
        </Link>
        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden rounded-lg p-1 text-[#64748B] hover:bg-slate-100 lg:inline-flex"
          >
            {isCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        )}
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1 text-[#64748B] hover:bg-slate-100 lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {!isCollapsed && (
        <div className="border-b border-[#E2E8F0] bg-[#F0FDF4]/70 px-5 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            Active Workspace
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs font-bold text-[#14532D]">
            <ShieldAlert className="h-3.5 w-3.5 text-[#16A34A]" />
            {ROLE_LABELS[role]}
          </p>
        </div>
      )}

      <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-4" aria-label="Dashboard navigation">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            title={isCollapsed ? item.label : undefined}
            end={item.to.endsWith('/dashboard') || item.to.endsWith('/listings')}
            onClick={onCloseMobile}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isCollapsed && 'justify-center px-2',
                isActive
                  ? 'bg-[#14532D] text-white shadow-xs'
                  : 'text-[#64748B] hover:bg-[#F0FDF4] hover:text-[#14532D]'
              )
            }
          >
            {item.icon}
            {!isCollapsed && <span className="truncate">{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      <div className="space-y-2 border-t border-[#E2E8F0] p-3">
        {!isCollapsed && (
          <Link
            to="/marketplace"
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#1E293B] hover:border-[#16A34A] hover:bg-[#F0FDF4] hover:text-[#14532D]"
          >
            Browse Public Marketplace
          </Link>
        )}
        <button
          type="button"
          onClick={handleLogout}
          title={isCollapsed ? 'Logout' : undefined}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100"
        >
          <LogOut className="h-3.5 w-3.5 shrink-0" />
          {!isCollapsed && <span>Logout</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={cn(
          'hidden shrink-0 border-r border-[#E2E8F0] transition-all duration-200 lg:block',
          collapsed ? 'w-[72px]' : 'w-64'
        )}
      >
        <div className="sticky top-0 h-screen">{renderNavContent(collapsed)}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/40" onClick={onCloseMobile} />
          <aside className="relative z-10 w-64 border-r border-[#E2E8F0] bg-white shadow-xl">
            {renderNavContent(false)}
          </aside>
        </div>
      )}
    </>
  );
};
