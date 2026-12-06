import React, { useMemo, useState } from 'react';
import { Bell, CheckCheck, CheckCircle2, DollarSign, Info, Truck } from 'lucide-react';
import { StatCard } from '../../components/cards/StatCard';
import { DashboardSectionShell } from '../../components/common/DashboardSectionShell';
import { DataTable, TableColumn } from '../../components/common/DataTable';
import { FilterDropdown } from '../../components/common/FilterDropdown';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FormInput } from '../../components/forms/FormInput';
import { useCollectorPortal } from '../../contexts/CollectorPortalContext';
import { CollectorAssignment, CollectorPayoutItem } from '../../types';
import { cn } from '../../utils/cn';
import { formatCurrency, formatDate } from '../../utils/formatters';

export const CollectorHistoryPage: React.FC = () => {
  const { assignments } = useCollectorPortal();
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [recyclerFilter, setRecyclerFilter] = useState('ALL');

  const historyItems = useMemo(() => {
    return assignments.filter((a) => {
      const isHistorical =
        a.status === 'Completed' ||
        a.status === 'Cancelled' ||
        a.status === 'Rejected' ||
        a.status === 'Pickup Failed' ||
        a.status === 'Customer Unavailable' ||
        a.status === 'Product Unavailable';
      if (!isHistorical) return false;
      const matchesDate = !dateFilter || a.scheduledDate === dateFilter;
      const matchesStatus = statusFilter === 'ALL' || a.status === statusFilter;
      const matchesRecycler = recyclerFilter === 'ALL' || a.recyclerName === recyclerFilter;
      return matchesDate && matchesStatus && matchesRecycler;
    });
  }, [assignments, dateFilter, statusFilter, recyclerFilter]);

  const recyclerOptions = useMemo(() => {
    const names = Array.from(new Set(assignments.map((a) => a.recyclerName))).sort();
    return [{ label: 'All Recyclers', value: 'ALL' }, ...names.map((n) => ({ label: n, value: n }))];
  }, [assignments]);

  const columns: TableColumn<CollectorAssignment>[] = [
    { key: 'id', header: 'ID', render: (r) => <span className="font-mono text-xs font-bold">{r.id}</span> },
    { key: 'product', header: 'Product', render: (r) => r.productName },
    { key: 'recycler', header: 'Recycler', render: (r) => r.recyclerName },
    { key: 'date', header: 'Date', render: (r) => formatDate(r.scheduledDate) },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'notes',
      header: 'Notes / Outcome',
      render: (r) => (
        <span className="text-xs text-[#64748B]">
          {r.verification?.failureReason ??
            r.verification?.collectionNotes ??
            r.rejectionReason ??
            '—'}
        </span>
      ),
    },
  ];

  return (
    <DashboardSectionShell
      title="Pickup History"
      description="Review completed, cancelled, rejected, and failed collection attempts."
      breadcrumbs={[
        { label: 'Dashboard', href: '/collector/dashboard' },
        { label: 'Pickup History' },
      ]}
    >
      <div className="eco-card grid gap-3 p-4 sm:grid-cols-3">
        <FormInput
          label="Filter by Date"
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
        />
        <div className="space-y-1.5">
          <span className="block text-sm font-medium text-[#1E293B]">Status</span>
          <FilterDropdown
            label="Status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { label: 'All Historical Statuses', value: 'ALL' },
              { label: 'Completed', value: 'Completed' },
              { label: 'Cancelled', value: 'Cancelled' },
              { label: 'Rejected', value: 'Rejected' },
              { label: 'Pickup Failed', value: 'Pickup Failed' },
              { label: 'Customer Unavailable', value: 'Customer Unavailable' },
              { label: 'Product Unavailable', value: 'Product Unavailable' },
            ]}
            className="w-full [&>select]:w-full"
          />
        </div>
        <div className="space-y-1.5">
          <span className="block text-sm font-medium text-[#1E293B]">Recycler</span>
          <FilterDropdown
            label="Recycler"
            value={recyclerFilter}
            onChange={setRecyclerFilter}
            options={recyclerOptions}
            className="w-full [&>select]:w-full"
          />
        </div>
      </div>

      <DataTable
        columns={columns}
        data={historyItems}
        keyExtractor={(r) => r.id}
        emptyTitle="No matching historical pickups"
        emptyDescription="Clear your date, status, or recycler filter to see more records."
      />
    </DashboardSectionShell>
  );
};

export const CollectorEarningsPage: React.FC = () => {
  const { payouts } = useCollectorPortal();

  const totalDemoEarnings = payouts.reduce((sum, p) => sum + p.amountUsd, 0);
  const pendingDemo = payouts
    .filter((p) => p.status === 'Pending (Demo)')
    .reduce((sum, p) => sum + p.amountUsd, 0);
  const avgPerPickup = payouts.length > 0 ? Math.round(totalDemoEarnings / payouts.length) : 0;

  const columns: TableColumn<CollectorPayoutItem>[] = [
    { key: 'id', header: 'Payout ID', render: (r) => <span className="font-mono text-xs">{r.id}</span> },
    { key: 'asn', header: 'Assignment', render: (r) => <span className="font-mono text-xs">{r.assignmentId}</span> },
    { key: 'prod', header: 'Pickup Item', render: (r) => r.productName },
    { key: 'date', header: 'Completed', render: (r) => formatDate(r.completedDate) },
    {
      key: 'amt',
      header: 'Demo Amount',
      render: (r) => <span className="font-bold text-[#14532D]">{formatCurrency(r.amountUsd)}</span>,
    },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <DashboardSectionShell
      title="Earnings & Payouts (Demo)"
      description="Track per-pickup rates, completed route earnings, and payment history."
      breadcrumbs={[
        { label: 'Dashboard', href: '/collector/dashboard' },
        { label: 'Earnings' },
      ]}
    >
      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <p>
          <strong>Demo Values Notice:</strong> All pickup rates, total earnings, pending payouts,
          and payment history entries shown below are illustrative demo figures.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Completed Pickups"
          value={payouts.length}
          subtitle="Demo count"
          icon={<CheckCircle2 className="h-5 w-5" />}
        />
        <StatCard
          title="Avg. Payment / Pickup"
          value={formatCurrency(avgPerPickup)}
          subtitle="Demo rate"
          icon={<Truck className="h-5 w-5" />}
        />
        <StatCard
          title="Total Earnings (Demo)"
          value={formatCurrency(totalDemoEarnings)}
          icon={<DollarSign className="h-5 w-5" />}
        />
        <StatCard
          title="Pending Payments (Demo)"
          value={formatCurrency(pendingDemo)}
          icon={<DollarSign className="h-5 w-5" />}
        />
      </div>

      <DataTable columns={columns} data={payouts} keyExtractor={(r) => r.id} />
    </DashboardSectionShell>
  );
};

export const CollectorNotificationsPage: React.FC = () => {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useCollectorPortal();
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <DashboardSectionShell
      title="Field Notifications"
      description="New pickup assignments, schedule updates, and collection confirmations."
      breadcrumbs={[
        { label: 'Dashboard', href: '/collector/dashboard' },
        { label: 'Notifications' },
      ]}
      actions={
        unreadCount > 0 && (
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="eco-btn-outline min-h-[40px] text-xs"
          >
            <CheckCheck className="h-4 w-4" />
            Mark All Read
          </button>
        )
      }
    >
      <div className="space-y-3">
        {notifications.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => markNotificationRead(item.id)}
            className={cn(
              'eco-card flex w-full items-start justify-between gap-4 p-4 text-left transition-colors',
              !item.read && 'border-[#BBF7D0] bg-[#F0FDF4]/70'
            )}
          >
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F0FDF4] text-[#16A34A]">
                <Bell className="h-4 w-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-white px-2 py-0.5 text-[10px] font-bold uppercase text-[#14532D]">
                    {item.category}
                  </span>
                  <h3 className="text-sm font-bold text-[#1E293B]">{item.title}</h3>
                </div>
                <p className="mt-1 text-xs text-[#64748B]">{item.message}</p>
                <p className="mt-1 text-[11px] text-slate-400">{item.timestamp}</p>
              </div>
            </div>
            {!item.read && <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#22C55E]" />}
          </button>
        ))}
      </div>
    </DashboardSectionShell>
  );
};
