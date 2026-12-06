import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardSectionShell } from '../../components/common/DashboardSectionShell';
import { useRecyclerPortal } from '../../contexts/RecyclerPortalContext';

const MONTHLY_ANALYTICS = [
  { month: 'Jul', orders: 6, acceptedOffers: 8, rejectedOffers: 3, valueUsd: 4200 },
  { month: 'Aug', orders: 9, acceptedOffers: 11, rejectedOffers: 4, valueUsd: 6450 },
  { month: 'Sep', orders: 8, acceptedOffers: 9, rejectedOffers: 2, valueUsd: 5800 },
  { month: 'Oct', orders: 12, acceptedOffers: 14, rejectedOffers: 5, valueUsd: 8900 },
  { month: 'Nov', orders: 15, acceptedOffers: 17, rejectedOffers: 4, valueUsd: 11200 },
  { month: 'Dec', orders: 14, acceptedOffers: 16, rejectedOffers: 3, valueUsd: 10450 },
];

const STREAM_COLORS = ['#22C55E', '#0EA5E9', '#14532D'];
const CAT_COLORS = ['#14532D', '#16A34A', '#22C55E', '#0EA5E9', '#F59E0B', '#64748B'];

export const RecyclerAnalyticsPage: React.FC = () => {
  const { availableListings, processingItems } = useRecyclerPortal();

  const categoryData = React.useMemo(() => {
    const map: Record<string, number> = {};
    availableListings.forEach((l) => {
      map[l.category] = (map[l.category] ?? 0) + l.quantity;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [availableListings]);

  const outcomeData = React.useMemo(() => {
    const counts = { Reusable: 0, Refurbishable: 0, Recyclable: 0 };
    processingItems.forEach((p) => {
      counts[p.stream] += p.quantity;
    });
    return [
      { name: 'Reuse', value: Math.max(4, counts.Reusable) },
      { name: 'Refurbishment', value: Math.max(8, counts.Refurbishable) },
      { name: 'Recycling', value: Math.max(6, counts.Recyclable) },
    ];
  }, [processingItems]);

  return (
    <DashboardSectionShell
      title="Recycler Analytics"
      description="Monitor monthly order volume, offer win rates, category mix, processing outcomes, and transaction value."
      breadcrumbs={[
        { label: 'Overview', href: '/recycler/dashboard' },
        { label: 'Analytics' },
      ]}
    >
      <div className="grid gap-6 lg:grid-cols-2">
        {/* 1. Monthly Orders */}
        <div className="eco-card p-5">
          <h3 className="text-base font-semibold text-[#1E293B]">Monthly Orders</h3>
          <p className="mb-4 text-xs text-[#64748B]">Confirmed orders per month</p>
          <div style={{ width: '100%', height: 250 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={MONTHLY_ANALYTICS}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} />
                <YAxis tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} />
                <Tooltip />
                <Bar dataKey="orders" name="Orders" fill="#14532D" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Offers Accepted vs Rejected */}
        <div className="eco-card p-5">
          <h3 className="text-base font-semibold text-[#1E293B]">
            Offers Accepted vs. Rejected
          </h3>
          <p className="mb-4 text-xs text-[#64748B]">Monthly bid outcome comparison</p>
          <div style={{ width: '100%', height: 250 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={MONTHLY_ANALYTICS}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} />
                <YAxis tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} />
                <Tooltip />
                <Legend />
                <Bar
                  dataKey="acceptedOffers"
                  name="Accepted"
                  fill="#16A34A"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="rejectedOffers"
                  name="Rejected"
                  fill="#F43F5E"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. Category Distribution */}
        <div className="eco-card p-5">
          <h3 className="text-base font-semibold text-[#1E293B]">Category Distribution</h3>
          <p className="mb-4 text-xs text-[#64748B]">Available &amp; sourced volume by category</p>
          <div style={{ width: '100%', height: 250 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={82}
                  label
                >
                  {categoryData.map((entry, idx) => (
                    <Cell key={entry.name} fill={CAT_COLORS[idx % CAT_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 4. Reuse vs Refurbishment vs Recycling */}
        <div className="eco-card p-5">
          <h3 className="text-base font-semibold text-[#1E293B]">
            Reuse vs. Refurbishment vs. Recycling
          </h3>
          <p className="mb-4 text-xs text-[#64748B]">Processing stream breakdown</p>
          <div style={{ width: '100%', height: 250 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={outcomeData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={82}
                >
                  {outcomeData.map((entry, idx) => (
                    <Cell key={entry.name} fill={STREAM_COLORS[idx % STREAM_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 5. Monthly Transaction Value */}
        <div className="eco-card p-5 lg:col-span-2">
          <h3 className="text-base font-semibold text-[#1E293B]">Monthly Transaction Value (USD)</h3>
          <p className="mb-4 text-xs text-[#64748B]">Gross acquisition value across completed deals</p>
          <div style={{ width: '100%', height: 270 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={MONTHLY_ANALYTICS}>
                <defs>
                  <linearGradient id="recValGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16A34A" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#16A34A" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} />
                <YAxis tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="valueUsd"
                  name="Transaction Value ($)"
                  stroke="#14532D"
                  strokeWidth={2.5}
                  fill="url(#recValGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </DashboardSectionShell>
  );
};
