import React from 'react';
import {
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Package,
  Recycle,
  ShieldCheck,
  ShoppingBag,
  Truck,
  UserCheck,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { StatCard } from '../../components/cards/StatCard';
import { useAdminPortal } from '../../contexts/AdminPortalContext';

const MONTHLY_GROWTH = [
  { month: 'Jul', users: 18, listings: 24, transactions: 14 },
  { month: 'Aug', users: 27, listings: 31, transactions: 20 },
  { month: 'Sep', users: 34, listings: 39, transactions: 25 },
  { month: 'Oct', users: 42, listings: 48, transactions: 33 },
  { month: 'Nov', users: 55, listings: 62, transactions: 41 },
  { month: 'Dec', users: 68, listings: 74, transactions: 49 },
];

const PIE_COLORS = ['#14532D', '#16A34A', '#22C55E', '#0EA5E9', '#F59E0B', '#64748B'];

export const AdminDashboardPage: React.FC = () => {
  const { users, recyclers, collectors, listings, orders, processingRecords } = useAdminPortal();

  const individualCount = users.filter((u) => u.accountType === 'Individual').length;
  const businessCount = users.filter((u) => u.accountType === 'Business').length;
  const verifiedRecyclers = recyclers.filter((r) => r.verificationStatus === 'Verified').length;
  const pendingVerifications = recyclers.filter(
    (r) => r.verificationStatus === 'Under review' || r.verificationStatus === 'Not submitted'
  ).length;
  const activeOrders = orders.filter((o) => o.processingStatus !== 'Completed').length;
  const completedOrders = orders.filter((o) => o.processingStatus === 'Completed').length;
  const totalCollectedKg = processingRecords.reduce((sum, p) => sum + p.weightKg, 0);

  const categoryDistribution = React.useMemo(() => {
    const map: Record<string, number> = {};
    listings.forEach((l) => {
      map[l.category] = (map[l.category] ?? 0) + 1;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [listings]);

  const streamDistribution = React.useMemo(() => {
    const reuse = processingRecords.filter((p) => p.classification === 'Reusable').length;
    const refurb = processingRecords.filter(
      (p) => p.classification === 'Under refurbishment' || p.classification === 'Refurbished'
    ).length;
    const recycle = processingRecords.filter(
      (p) =>
        p.classification === 'Awaiting recycling' ||
        p.classification === 'Sent for recycling' ||
        p.classification === 'Recycling confirmed'
    ).length;
    return [
      { name: 'Reuse', value: Math.max(1, reuse) },
      { name: 'Refurbishment', value: Math.max(1, refurb) },
      { name: 'Recycling', value: Math.max(1, recycle) },
    ];
  }, [processingRecords]);

  const recyclerPerfData = React.useMemo(
    () =>
      recyclers.map((r) => ({
        name: r.businessName.split(' ')[0],
        volumeKg: r.monthlyVolumeKg,
        completionRate: r.completionRatePct,
      })),
    [recyclers]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl bg-gradient-to-r from-[#14532D] to-[#166534] p-6 text-white lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#22C55E]">
            Enterprise Governance Console
          </p>
          <h2 className="mt-1 text-2xl font-bold">EcoExchange AI Admin Overview</h2>
          <p className="mt-1 text-sm text-emerald-100">
            Real-time oversight across users, recycler verification, logistics, processing audits,
            and disputes.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/verification"
            className="inline-flex items-center gap-2 rounded-lg bg-[#22C55E] px-4 py-2 text-xs font-bold text-[#14532D] hover:bg-emerald-400"
          >
            <ClipboardCheck className="h-4 w-4" />
            Review Verifications ({pendingVerifications})
          </Link>
          <Link
            to="/admin/audit-logs"
            className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20"
          >
            View Audit Logs
          </Link>
        </div>
      </div>

      {/* 11 Overview KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Users" value={users.length} icon={<Users className="h-5 w-5" />} />
        <StatCard
          title="Individual Users"
          value={individualCount}
          icon={<UserCheck className="h-5 w-5" />}
        />
        <StatCard
          title="Business Users"
          value={businessCount}
          icon={<Building2 className="h-5 w-5" />}
        />
        <StatCard
          title="Registered Recyclers"
          value={recyclers.length}
          icon={<Building2 className="h-5 w-5" />}
        />
        <StatCard
          title="Verified Recyclers"
          value={verifiedRecyclers}
          icon={<ShieldCheck className="h-5 w-5" />}
        />
        <StatCard
          title="Pending Verifications"
          value={pendingVerifications}
          trendDirection="neutral"
          icon={<ClipboardCheck className="h-5 w-5" />}
        />
        <StatCard
          title="Collection Partners"
          value={collectors.length}
          icon={<Truck className="h-5 w-5" />}
        />
        <StatCard
          title="Total Listings"
          value={listings.length}
          icon={<Package className="h-5 w-5" />}
        />
        <StatCard
          title="Active Orders"
          value={activeOrders}
          icon={<ShoppingBag className="h-5 w-5" />}
        />
        <StatCard
          title="Completed Orders"
          value={completedOrders}
          icon={<CheckCircle2 className="h-5 w-5" />}
        />
        <StatCard
          title="Total E-Waste Collected"
          value={`${totalCollectedKg.toFixed(1)} kg`}
          subtitle="Verified intake mass"
          icon={<Recycle className="h-5 w-5" />}
          className="sm:col-span-2 lg:col-span-2"
        />
      </div>

      {/* 6 Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* 1. Monthly User Registrations */}
        <div className="eco-card p-5">
          <h3 className="text-base font-semibold text-[#1E293B]">Monthly User Registrations</h3>
          <p className="mb-4 text-xs text-[#64748B]">Illustrative monthly onboarding growth</p>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={MONTHLY_GROWTH}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} />
                <YAxis tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="users"
                  name="New Users"
                  stroke="#14532D"
                  fill="#22C55E"
                  fillOpacity={0.22}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Monthly Listings */}
        <div className="eco-card p-5">
          <h3 className="text-base font-semibold text-[#1E293B]">Monthly E-Waste Listings</h3>
          <p className="mb-4 text-xs text-[#64748B]">Submitted device lots per month</p>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={MONTHLY_GROWTH}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} />
                <YAxis tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} />
                <Tooltip />
                <Bar dataKey="listings" name="Listings" fill="#16A34A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. Monthly Completed Transactions */}
        <div className="eco-card p-5">
          <h3 className="text-base font-semibold text-[#1E293B]">
            Monthly Completed Transactions
          </h3>
          <p className="mb-4 text-xs text-[#64748B]">Closed-loop verified order completions</p>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={MONTHLY_GROWTH}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} />
                <YAxis tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="transactions"
                  name="Completed Orders"
                  stroke="#14532D"
                  strokeWidth={2.5}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 4. E-Waste Category Distribution */}
        <div className="eco-card p-5">
          <h3 className="text-base font-semibold text-[#1E293B]">
            E-Waste Category Distribution
          </h3>
          <p className="mb-4 text-xs text-[#64748B]">Active inventory share by device category</p>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={78}
                >
                  {categoryDistribution.map((entry, idx) => (
                    <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 5. Reuse / Refurbishment / Recycling Distribution */}
        <div className="eco-card p-5">
          <h3 className="text-base font-semibold text-[#1E293B]">
            Reuse / Refurbishment / Recycling Split
          </h3>
          <p className="mb-4 text-xs text-[#64748B]">Circular stream outcomes</p>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={streamDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={78}
                >
                  {streamDistribution.map((entry, idx) => (
                    <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 6. Recycler Performance */}
        <div className="eco-card p-5">
          <h3 className="text-base font-semibold text-[#1E293B]">Recycler Performance (kg)</h3>
          <p className="mb-4 text-xs text-[#64748B]">Monthly intake volume across facilities</p>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={recyclerPerfData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} />
                <YAxis tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} />
                <Tooltip />
                <Bar dataKey="volumeKg" name="Volume (kg)" fill="#22C55E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
