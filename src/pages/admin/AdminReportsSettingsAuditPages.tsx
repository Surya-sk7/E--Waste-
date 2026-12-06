import React, { useMemo, useState } from 'react';
import { BarChart3, Cog, Download, FileText, ShieldCheck } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { StatCard } from '../../components/cards/StatCard';
import { DashboardSectionShell } from '../../components/common/DashboardSectionShell';
import { DataTable, TableColumn } from '../../components/common/DataTable';
import { FilterDropdown } from '../../components/common/FilterDropdown';
import { SearchBar } from '../../components/common/SearchBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FormInput } from '../../components/forms/FormInput';
import { useAdminPortal } from '../../contexts/AdminPortalContext';
import { useToast } from '../../hooks/useToast';
import { AdminAuditLog } from '../../types';
import { formatCurrency } from '../../utils/formatters';

const CITY_ACTIVITY_DATA = [
  { city: 'San Francisco', weightKg: 410, transactions: 18, revenueUsd: 1420 },
  { city: 'Chicago', weightKg: 620, transactions: 24, revenueUsd: 2180 },
  { city: 'Austin', weightKg: 530, transactions: 21, revenueUsd: 1890 },
  { city: 'Seattle', weightKg: 380, transactions: 15, revenueUsd: 1150 },
  { city: 'Denver', weightKg: 240, transactions: 9, revenueUsd: 780 },
];

const GROWTH_AND_REVENUE = [
  { month: 'Jul', userGrowth: 120, revenueUsd: 2100 },
  { month: 'Aug', userGrowth: 165, revenueUsd: 2850 },
  { month: 'Sep', userGrowth: 210, revenueUsd: 3400 },
  { month: 'Oct', userGrowth: 275, revenueUsd: 4600 },
  { month: 'Nov', userGrowth: 340, revenueUsd: 5900 },
  { month: 'Dec', userGrowth: 410, revenueUsd: 6840 },
];

function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const escape = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export const AdminReportsPage: React.FC = () => {
  const { recyclers, orders, processingRecords } = useAdminPortal();
  const { showToast } = useToast();

  const totalCollectedKg = processingRecords.reduce((s, p) => s + p.weightKg, 0);
  const completedValue = orders.reduce((s, o) => s + o.transactionValueUsd, 0);
  const estRevenue = Math.round(completedValue * 0.045);

  const handleExportRecyclersCsv = () => {
    downloadCsv(
      'ecoexchange-recycler-performance.csv',
      ['Recycler ID', 'Business Name', 'Location', 'Verification', 'Monthly Volume (kg)', 'Completion Rate (%)'],
      recyclers.map((r) => [
        r.id,
        r.businessName,
        r.location,
        r.verificationStatus,
        r.monthlyVolumeKg,
        r.completionRatePct,
      ])
    );
    showToast({ title: 'Recycler report exported (CSV)', variant: 'success' });
  };

  const handleExportCityCsv = () => {
    downloadCsv(
      'ecoexchange-city-activity.csv',
      ['City', 'Collected (kg)', 'Completed Transactions', 'Platform Revenue (USD)'],
      CITY_ACTIVITY_DATA.map((c) => [c.city, c.weightKg, c.transactions, c.revenueUsd])
    );
    showToast({ title: 'City activity report exported (CSV)', variant: 'success' });
  };

  return (
    <DashboardSectionShell
      title="Reports & Analytics"
      description="Platform-wide collection volume, city activity, recycler performance, revenue, and CSV exports."
      breadcrumbs={[
        { label: 'Overview', href: '/admin/dashboard' },
        { label: 'Reports & Analytics' },
      ]}
      actions={
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleExportRecyclersCsv} className="eco-btn-outline text-xs">
            <Download className="h-3.5 w-3.5" />
            Export Recyclers CSV
          </button>
          <button type="button" onClick={handleExportCityCsv} className="eco-btn-primary text-xs">
            <Download className="h-3.5 w-3.5" />
            Export City Activity CSV
          </button>
        </div>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Collected Electronics" value={`${totalCollectedKg.toFixed(1)} kg`} icon={<BarChart3 className="h-5 w-5" />} />
        <StatCard title="Completed Transactions" value={orders.filter((o) => o.processingStatus === 'Completed').length} icon={<BarChart3 className="h-5 w-5" />} />
        <StatCard title="Platform Revenue (Est.)" value={formatCurrency(estRevenue)} subtitle="4.5% commission" icon={<BarChart3 className="h-5 w-5" />} />
        <StatCard title="Active Cities" value={CITY_ACTIVITY_DATA.length} icon={<BarChart3 className="h-5 w-5" />} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="eco-card p-5">
          <h3 className="text-base font-semibold text-[#1E293B]">City-Wise Collection &amp; Activity</h3>
          <p className="mb-4 text-xs text-[#64748B]">Collected weight (kg) by regional hub</p>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={CITY_ACTIVITY_DATA}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="city" tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} />
                <YAxis tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} />
                <Tooltip />
                <Bar dataKey="weightKg" name="Collected (kg)" fill="#16A34A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="eco-card p-5">
          <h3 className="text-base font-semibold text-[#1E293B]">User Growth &amp; Platform Revenue</h3>
          <p className="mb-4 text-xs text-[#64748B]">Cumulative users vs. monthly commission revenue</p>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={GROWTH_AND_REVENUE}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} />
                <YAxis tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="userGrowth" name="Users" stroke="#22C55E" strokeWidth={2} />
                <Line type="monotone" dataKey="revenueUsd" name="Revenue ($)" stroke="#14532D" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </DashboardSectionShell>
  );
};

export const AdminSettingsPage: React.FC = () => {
  const { settings, updatePlatformSettings } = useAdminPortal();
  const { showToast } = useToast();

  const [siteName, setSiteName] = useState(settings.siteName);
  const [supportEmail, setSupportEmail] = useState(settings.supportEmail);
  const [commissionPct, setCommissionPct] = useState(String(settings.defaultCommissionPct));
  const [basePointsPerKg, setBasePointsPerKg] = useState(String(settings.basePointsPerKg));
  const [categoriesText, setCategoriesText] = useState(settings.activeCategories.join(', '));

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updatePlatformSettings({
      siteName,
      supportEmail,
      defaultCommissionPct: Number(commissionPct) || 4.5,
      basePointsPerKg: Number(basePointsPerKg) || 25,
      activeCategories: categoriesText
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean),
    });
    showToast({ title: 'Platform settings saved & logged', variant: 'success' });
  };

  return (
    <DashboardSectionShell
      title="Platform Settings"
      description="Configure website identity, categories, reward rules, commission, notifications, and role permissions."
      breadcrumbs={[
        { label: 'Overview', href: '/admin/dashboard' },
        { label: 'Platform Settings' },
      ]}
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleSave} className="eco-card space-y-4 p-6 lg:col-span-7">
          <h3 className="flex items-center gap-2 text-base font-bold text-[#1E293B]">
            <Cog className="h-4 w-4 text-[#16A34A]" />
            General, Commission &amp; Reward Rules
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormInput label="Website Name" required value={siteName} onChange={(e) => setSiteName(e.target.value)} />
            <FormInput label="Support Email" type="email" required value={supportEmail} onChange={(e) => setSupportEmail(e.target.value)} />
            <FormInput label="Commission Rate (%)" type="number" step="0.1" value={commissionPct} onChange={(e) => setCommissionPct(e.target.value)} />
            <FormInput label="Base Reward Points / kg" type="number" value={basePointsPerKg} onChange={(e) => setBasePointsPerKg(e.target.value)} />
          </div>
          <FormInput
            label="Enabled Categories (comma-separated)"
            value={categoriesText}
            onChange={(e) => setCategoriesText(e.target.value)}
          />
          <div className="space-y-2 pt-1 text-xs">
            <label className="flex items-center justify-between rounded-lg border border-[#E2E8F0] px-3.5 py-2.5">
              <span>Notify admins on new recycler verification submissions</span>
              <input
                type="checkbox"
                checked={settings.notifyOnNewVerification}
                onChange={(e) => updatePlatformSettings({ notifyOnNewVerification: e.target.checked })}
                className="h-4 w-4 accent-[#14532D]"
              />
            </label>
            <label className="flex items-center justify-between rounded-lg border border-[#E2E8F0] px-3.5 py-2.5">
              <span>Require explicit audit log reason for order price adjustments</span>
              <input
                type="checkbox"
                checked={settings.requireTwoAdminApprovalsForPriceEdit}
                onChange={(e) =>
                  updatePlatformSettings({ requireTwoAdminApprovalsForPriceEdit: e.target.checked })
                }
                className="h-4 w-4 accent-[#14532D]"
              />
            </label>
          </div>
          <button type="submit" className="eco-btn-primary">
            Save Platform Settings
          </button>
        </form>

        <div className="eco-card space-y-3 p-6 lg:col-span-5">
          <h3 className="flex items-center gap-2 text-base font-bold text-[#1E293B]">
            <ShieldCheck className="h-4 w-4 text-[#16A34A]" />
            Role-Based Account Permissions
          </h3>
          <p className="text-xs text-[#64748B]">
            Enforced via route guards and role contexts across the platform.
          </p>
          {[
            { role: 'Platform Admin', perms: 'Full governance, verification, moderation, disputes, audit logs' },
            { role: 'Authorized Recycler', perms: 'View open listings, bid, manage pickups & processing' },
            { role: 'Collection Partner', perms: 'Accept assignments, field verification, routes & earnings' },
            { role: 'Individual / Business', perms: 'List devices, compare offers, schedule pickups, rewards' },
          ].map((item) => (
            <div key={item.role} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs">
              <p className="font-bold text-[#14532D]">{item.role}</p>
              <p className="mt-0.5 text-[#64748B]">{item.perms}</p>
            </div>
          ))}
        </div>
      </div>
    </DashboardSectionShell>
  );
};

export const AdminAuditLogsPage: React.FC = () => {
  const { auditLogs } = useAdminPortal();
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');

  const filtered = useMemo(() => {
    return auditLogs.filter((log) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        log.actionPerformed.toLowerCase().includes(q) ||
        log.relatedRecord.toLowerCase().includes(q) ||
        log.adminIdentity.toLowerCase().includes(q);
      const matchesAction =
        actionFilter === 'ALL' ||
        log.actionPerformed.toLowerCase().includes(actionFilter.toLowerCase());
      return matchesSearch && matchesAction;
    });
  }, [auditLogs, search, actionFilter]);

  const columns: TableColumn<AdminAuditLog>[] = [
    {
      key: 'id',
      header: 'Log ID',
      render: (r) => (
        <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-[#14532D]">
          <FileText className="h-3.5 w-3.5 text-[#16A34A]" />
          {r.id}
        </span>
      ),
    },
    { key: 'action', header: 'Action Performed', render: (r) => <span className="font-semibold">{r.actionPerformed}</span> },
    { key: 'admin', header: 'Admin Identity', render: (r) => <span className="text-xs">{r.adminIdentity}</span> },
    { key: 'time', header: 'Date & Time', render: (r) => <span className="text-xs text-[#64748B]">{r.timestamp}</span> },
    { key: 'rec', header: 'Related Record', render: (r) => <span className="font-mono text-xs">{r.relatedRecord}</span> },
    {
      key: 'transition',
      header: 'Status Change',
      render: (r) =>
        r.previousStatus || r.updatedStatus ? (
          <div className="flex items-center gap-1.5 text-xs">
            {r.previousStatus && <StatusBadge status={r.previousStatus} />}
            {r.previousStatus && r.updatedStatus && <span>&rarr;</span>}
            {r.updatedStatus && <StatusBadge status={r.updatedStatus} />}
          </div>
        ) : (
          <span className="text-xs text-[#64748B]">—</span>
        ),
    },
  ];

  return (
    <DashboardSectionShell
      title="Administrative Audit Logs"
      description="Immutable-style log of admin actions, identity, timestamps, and status transitions."
      breadcrumbs={[
        { label: 'Overview', href: '/admin/dashboard' },
        { label: 'Audit Logs' },
      ]}
    >
      <div className="eco-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search action, admin, or record ID..."
          className="flex-1"
        />
        <FilterDropdown
          value={actionFilter}
          onChange={setActionFilter}
          options={[
            { label: 'All Actions', value: 'ALL' },
            { label: 'Verification', value: 'Verification' },
            { label: 'User', value: 'User' },
            { label: 'Listing', value: 'Listing' },
            { label: 'Price', value: 'Price' },
            { label: 'Revoked', value: 'Revoked' },
          ]}
        />
      </div>

      <DataTable columns={columns} data={filtered} keyExtractor={(r) => r.id} />
    </DashboardSectionShell>
  );
};
