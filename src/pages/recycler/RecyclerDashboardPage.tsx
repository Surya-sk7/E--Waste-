import React from 'react';
import {
  CheckCircle2,
  DollarSign,
  Package,
  Recycle,
  ShoppingBag,
  Tag,
  Truck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { StatCard } from '../../components/cards/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useRecyclerPortal } from '../../contexts/RecyclerPortalContext';
import { IMPACT_CHART_DATA } from '../../data/mockData';
import { formatCurrency, formatDate } from '../../utils/formatters';

const CATEGORY_COLORS = ['#14532D', '#16A34A', '#22C55E', '#0EA5E9', '#F59E0B', '#64748B'];

export const RecyclerDashboardPage: React.FC = () => {
  const {
    availableListings,
    sentOffers,
    acceptedOrders,
    pickups,
    processingItems,
    businessProfile,
    verification,
  } = useRecyclerPortal();

  const acceptedOffersCount = sentOffers.filter((o) => o.offerStatus === 'Accepted').length;
  const activeOrdersCount = acceptedOrders.filter((o) => o.orderStatus !== 'Completed').length;
  const pendingPickupsCount = pickups.filter(
    (p) => p.status !== 'Collected' && p.status !== 'Cancelled'
  ).length;
  const completedOrdersCount = acceptedOrders.filter((o) => o.orderStatus === 'Completed').length;
  const totalTxValue = acceptedOrders.reduce((sum, o) => sum + o.acceptedAmountUsd, 0);
  const monthlyVolumeKg = processingItems.reduce((sum, item) => sum + item.measuredWeightKg, 0);

  const categoryDistribution = React.useMemo(() => {
    const counts: Record<string, number> = {};
    availableListings.forEach((l) => {
      counts[l.category] = (counts[l.category] ?? 0) + l.quantity;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [availableListings]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-[#BBF7D0] bg-gradient-to-r from-[#14532D] to-[#166534] p-6 text-white lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#22C55E]">
              Recycler Operations Console
            </span>
            <StatusBadge
              status={verification.adminVerified ? 'Verified' : verification.status}
              className="bg-white/95"
            />
          </div>
          <h2 className="mt-1 text-2xl font-bold">{businessProfile.businessName}</h2>
          <p className="mt-1 text-sm text-emerald-100">
            Discover incoming e-waste lots, submit bids, coordinate pickups, and confirm circular
            processing.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/recycler/listings"
            className="inline-flex items-center gap-2 rounded-lg bg-[#22C55E] px-4 py-2.5 text-xs font-semibold text-[#14532D] hover:bg-emerald-400"
          >
            <Package className="h-4 w-4" />
            Browse Available E-Waste
          </Link>
          <Link
            to="/recycler/processing"
            className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/20"
          >
            <Recycle className="h-4 w-4" />
            Processing Queue
          </Link>
        </div>
      </div>

      {/* 7 KPI Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Offers Submitted"
          value={sentOffers.length}
          icon={<Tag className="h-5 w-5" />}
        />
        <StatCard
          title="Accepted Offers"
          value={acceptedOffersCount}
          subtitle={`${Math.round((acceptedOffersCount / Math.max(1, sentOffers.length)) * 100)}% acceptance`}
          icon={<CheckCircle2 className="h-5 w-5" />}
        />
        <StatCard
          title="Active Orders"
          value={activeOrdersCount}
          icon={<ShoppingBag className="h-5 w-5" />}
        />
        <StatCard
          title="Pending Pickups"
          value={pendingPickupsCount}
          icon={<Truck className="h-5 w-5" />}
        />
        <StatCard
          title="Completed Orders"
          value={completedOrdersCount}
          icon={<CheckCircle2 className="h-5 w-5" />}
        />
        <StatCard
          title="Total Transaction Value"
          value={formatCurrency(totalTxValue)}
          icon={<DollarSign className="h-5 w-5" />}
        />
        <StatCard
          title="Monthly Recycling Volume"
          value={`${monthlyVolumeKg.toFixed(1)} kg`}
          subtitle="Measured facility intake"
          icon={<Recycle className="h-5 w-5" />}
          className="sm:col-span-2 lg:col-span-2"
        />
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="eco-card p-5 lg:col-span-7">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-[#1E293B]">Monthly Activity</h3>
            <p className="text-xs text-[#64748B]">
              Sample monthly intake volume (kg) across facility streams
            </p>
          </div>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={IMPACT_CHART_DATA}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} />
                <YAxis tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} />
                <Tooltip />
                <Bar
                  dataKey="recycledKg"
                  name="Intake Volume (kg)"
                  fill="#16A34A"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="eco-card p-5 lg:col-span-5">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-[#1E293B]">Category Distribution</h3>
            <p className="text-xs text-[#64748B]">Incoming units by electronics category</p>
          </div>
          <div style={{ width: '100%', height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={80}
                  paddingAngle={3}
                >
                  {categoryDistribution.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {categoryDistribution.map((entry, idx) => (
              <span
                key={entry.name}
                className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#64748B]"
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: CATEGORY_COLORS[idx % CATEGORY_COLORS.length] }}
                />
                {entry.name} ({entry.value})
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom 3 Columns: Recent Orders, Incoming Listings, Upcoming Pickups */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="eco-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#1E293B]">Recent Orders</h3>
            <Link to="/recycler/orders" className="text-xs font-semibold text-[#16A34A] hover:underline">
              View all
            </Link>
          </div>
          <div className="space-y-3">
            {acceptedOrders.slice(0, 3).map((ord) => (
              <div
                key={ord.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#1E293B]">{ord.productName}</p>
                  <p className="text-xs text-[#64748B]">
                    {ord.customerName} &bull; {formatCurrency(ord.acceptedAmountUsd)}
                  </p>
                </div>
                <StatusBadge status={ord.orderStatus} />
              </div>
            ))}
          </div>
        </div>

        <div className="eco-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#1E293B]">Incoming Listings</h3>
            <Link to="/recycler/listings" className="text-xs font-semibold text-[#16A34A] hover:underline">
              Submit offer
            </Link>
          </div>
          <div className="space-y-3">
            {availableListings.slice(0, 3).map((lst) => (
              <div
                key={lst.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#1E293B]">{lst.productName}</p>
                  <p className="text-xs text-[#64748B]">
                    {lst.userLocation} &bull; {lst.quantity} units
                  </p>
                </div>
                <span className="shrink-0 text-xs font-bold text-[#14532D]">
                  {formatCurrency(lst.estimatedValueUsd)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="eco-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#1E293B]">Upcoming Pickups</h3>
            <Link to="/recycler/pickups" className="text-xs font-semibold text-[#16A34A] hover:underline">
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
                  <span className="text-xs font-semibold text-[#14532D]">
                    {formatDate(pkp.scheduledDate)} &bull; {pkp.timeSlot}
                  </span>
                  <StatusBadge status={pkp.status} />
                </div>
                <p className="mt-1 truncate text-xs font-semibold text-[#1E293B]">
                  {pkp.productName}
                </p>
                <p className="truncate text-[11px] text-[#64748B]">{pkp.pickupLocation}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
