import React, { useState } from 'react';
import { Leaf, Menu, X } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { cn } from '../../utils/cn';
import { getDashboardPathForRole } from '../../utils/roleRouting';
import { ProfileDropdown } from '../common/ProfileDropdown';

const PUBLIC_NAV_LINKS = [
  { label: 'Home', to: '/', end: true },
  { label: 'Marketplace', to: '/marketplace' },
  { label: 'Find Recyclers', to: '/recyclers' },
  { label: 'AI Tools', to: '/ai-tools' },
  { label: 'Bulk Disposal', to: '/bulk-disposal' },
  { label: 'How It Works', to: '/how-it-works' },
  { label: 'About Us', to: '/about' },
  { label: 'Awareness', to: '/awareness' },
];

export const Navbar: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#14532D] text-white shadow-xs">
            <Leaf className="h-5 w-5 text-[#22C55E]" />
          </div>
          <span className="text-lg font-bold tracking-tight text-[#14532D]">
            EcoExchange <span className="text-[#16A34A]">AI</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-5 lg:flex" aria-label="Primary navigation">
          {PUBLIC_NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'text-sm font-medium transition-colors',
                  isActive
                    ? 'font-semibold text-[#14532D]'
                    : 'text-[#64748B] hover:text-[#14532D]'
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          {isAuthenticated && user ? (
            <>
              <Link
                to={getDashboardPathForRole(user.role)}
                className="eco-btn-secondary py-2 text-xs"
              >
                Dashboard
              </Link>
              <ProfileDropdown />
            </>
          ) : (
            <>
              <Link to="/login" className="eco-btn-outline py-2">
                Login
              </Link>
              <Link to="/register" className="eco-btn-primary py-2">
                Get Started
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] p-2 text-[#1E293B] lg:hidden"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#E2E8F0] bg-white px-4 py-4 lg:hidden">
          <div className="flex flex-col space-y-1.5">
            {PUBLIC_NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'rounded-lg px-3 py-2 text-sm font-medium',
                    isActive ? 'bg-[#F0FDF4] font-semibold text-[#14532D]' : 'text-[#1E293B]'
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
            <div className="mt-3 flex flex-col gap-2 border-t border-[#E2E8F0] pt-3">
              {isAuthenticated && user ? (
                <Link
                  to={getDashboardPathForRole(user.role)}
                  onClick={() => setMobileOpen(false)}
                  className="eco-btn-primary w-full"
                >
                  Open Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="eco-btn-outline w-full"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="eco-btn-primary w-full"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
