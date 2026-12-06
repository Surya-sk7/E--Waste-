import React from 'react';
import {
  Activity,
  Award,
  Building2,
  CalendarClock,
  CheckCircle2,
  Leaf,
  Package,
  PlusCircle,
  ShoppingBag,
  Tag,
  Truck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { StatCard } from '../../components/cards/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useUserPortal } from '../../contexts/UserPortalContext';
import { useAuth } from '../../hooks/useAuth';
import { formatCurrency, formatDate } from '../../utils/formatters';

export const UserDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { listings, offers, orders, pickups, rewardPoints, activities } = useUserPortal();

  const activeListingsCount = listings.filter((l) => l.status === 'Active').length;
  const pendingOffersCount = offers.filter((o) => o.status === 'Pending').length;
  const completedOrdersCount = orders.filter((o) => o.status === 'Completed').length;
  const pendingPickupsCount = pickups.filter(
    (p) => p.status === 'Scheduled' || p.status === 'Rescheduled'
  ).length;

  const estimatedTotalWeightKg = listings.reduce((acc, item) => acc + item.estimatedWeightKg, 0);
  const completedWeightKg = orders
    .filter((o) => o.status === 'Completed')
    .reduce((acc, o) => acc + o.weightKg, 0);

  return (
    <div className="space-y-6">
      {/* Header Banner with Quick Actions */}
      <div className="flex flex-col gap-5 rounded-2xl border border-[#BBF7D0] bg-gradient-to-r from-[#14532D] to-[#166534] p-6 text-white lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#22C55E]">
            {user?.role === 'business' ? 'Business ITAD Overview' : 'Individual User Overview'}
          </p>
          <h2 className="mt-1 text-2xl font-bold">Welcome back, {user?.name}</h2>
          <p className="mt-1 text-sm text-emerald-100">
            Manage your e-waste listings, compare recycler bids, schedule pickups, and track
            processing milestones.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/user/listings/create"
            className="inline-flex items-center gap-2 rounded-lg bg-[#22C55E] px-4 py-2.5 text-xs font-semibold text-[#14532D] hover:bg-emerald-400"
          >
            <PlusCircle className="h-4 w-4" />
            Add E-Waste
          </Link>
          <Link
            to="/user/offers"
            className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/20"
          >
            <Tag className="h-4 w-4" />
            Review Offers
          </Link>
          <Link
            to="/user/pickups"
            className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/20"
          >
            <Truck className="h-4 w-4" />
            Schedule Pickup
          </Link>
          <Link
            to="/user/recyclers"
            className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/20"
          >
            <Building2 className="h-4 w-4" />
            Find Recyclers
          </Link>
        </div>
      </div>

      {/* 6 Overview KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard title="Total Listings" value={listings.length} icon={<Package className="h-5 w-5" />} />
        <StatCard
          title="Active Listings"
          value={activeListingsCount}
          subtitle="Receiving offers"
          icon={<CheckCircle2 className="h-5 w-5" />}
        />
        <StatCard
          title="Offers Received"
          value={offers.length}
          subtitle={`${pendingOffersCount} pending`}
          icon={<Tag className="h-5 w-5" />}
        />
        <StatCard
          title="Completed Orders"
          value={completedOrdersCount}
          subtitle={`${orders.length} total orders`}
          icon={<ShoppingBag className="h-5 w-5" />}
        />
        <StatCard
          title="Pending Pickups"
          value={pendingPickupsCount}
          subtitle="Scheduled windows"
          icon={<Truck className="h-5 w-5" />}
        />
        <StatCard
          title="Reward Points"
          value={rewardPoints.toLocaleString()}
          subtitle="Sample points"
          icon={<Award className="h-5 w-5" />}
        />
      </div>

      {/* Middle Grid: Recent Activities + Environmental Impact Summary */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="eco-card p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-base font-semibold text-[#1E293B]">
              <Activity className="h-4 w-4 text-[#16A34A]" />
              Recent Activities
            </h3>
            <span className="text-xs text-[#64748B]">Live session log</span>
          </div>
          <ul className="divide-y divide-[#E2E8F0]">
            {activities.slice(0, 5).map((act) => (
              <li key={act.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <span className="font-medium text-[#1E293B]">{act.title}</span>
                <span className="shrink-0 text-xs text-[#64748B]">{act.timestamp}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="eco-card flex flex-col justify-between border-[#BBF7D0] bg-[#F0FDF4]/60 p-5 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-semibold text-[#14532D]">
                <Leaf className="h-4 w-4 text-[#16A34A]" />
                Environmental Impact Summary
              </h3>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#64748B]">
                Estimated
              </span>
            </div>
            <p className="mt-1 text-xs text-[#64748B]">
              Indicative diversion metrics based on submitted and confirmed orders.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[#E2E8F0] bg-white p-3.5">
                <p className="text-xs text-[#64748B]">Submitted Weight</p>
                <p className="mt-1 text-xl font-bold text-[#1E293B]">
                  {estimatedTotalWeightKg.toFixed(1)} kg
                </p>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-white p-3.5">
                <p className="text-xs text-[#64748B]">Confirmed Diverted</p>
                <p className="mt-1 text-xl font-bold text-[#14532D]">
                  {completedWeightKg.toFixed(1)} kg
                </p>
              </div>
            </div>
          </div>
          <Link to="/user/impact" className="eco-btn-outline mt-4 w-full text-xs">
            View Detailed Impact Estimates &rarr;
          </Link>
        </div>
      </div>

      {/* Bottom Grid: Recent Listings, Latest Recycler Offers, Upcoming Pickups */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent Listings */}
        <div className="eco-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#1E293B]">Recent Listings</h3>
            <Link to="/user/listings" className="text-xs font-semibold text-[#16A34A] hover:underline">
              View all
            </Link>
          </div>
          <div className="space-y-3">
            {listings.slice(0, 3).map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#1E293B]">
                    {item.productName}
                  </p>
                  <p className="text-xs text-[#64748B]">
                    {item.category} &bull; ${item.estimatedMinUsd}–${item.estimatedMaxUsd}
                  </p>
                </div>
                <StatusBadge status={item.status} />
              </div>
            ))}
          </div>
        </div>

        {/* Latest Recycler Offers */}
        <div className="eco-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#1E293B]">Latest Recycler Offers</h3>
            <Link to="/user/offers" className="text-xs font-semibold text-[#16A34A] hover:underline">
              Compare all
            </Link>
          </div>
          <div className="space-y-3">
            {offers.slice(0, 3).map((offer) => (
              <div
                key={offer.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#1E293B]">
                    {offer.recyclerName}
                  </p>
                  <p className="truncate text-xs text-[#64748B]">{offer.listingName}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-[#14532D]">
                    {formatCurrency(offer.offeredPriceUsd)}
                  </p>
                  <StatusBadge status={offer.status} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Pickup Appointments */}
        <div className="eco-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#1E293B]">Upcoming Pickups</h3>
            <Link to="/user/pickups" className="text-xs font-semibold text-[#16A34A] hover:underline">
              Manage
            </Link>
          </div>
          <div className="space-y-3">
            {pickups.slice(0, 3).map((pkp) => (
              <div
                key={pkp.id}
                className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#14532D]">
                    <CalendarClock className="h-3.5 w-3.5 text-[#16A34A]" />
                    {formatDate(pkp.date)} &bull; {pkp.timeSlot}
                  </span>
                  <StatusBadge status={pkp.status} />
                </div>
                <p className="mt-1.5 truncate text-xs font-semibold text-[#1E293B]">
                  {pkp.productName}
                </p>
                <p className="truncate text-[11px] text-[#64748B]">{pkp.pickupAddress}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
