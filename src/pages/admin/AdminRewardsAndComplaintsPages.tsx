import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Flag, Gift, MessageSquareWarning, PlusCircle } from 'lucide-react';
import { DashboardSectionShell } from '../../components/common/DashboardSectionShell';
import { DataTable, TableColumn } from '../../components/common/DataTable';
import { FilterDropdown } from '../../components/common/FilterDropdown';
import { Modal } from '../../components/common/Modal';
import { SearchBar } from '../../components/common/SearchBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FormInput } from '../../components/forms/FormInput';
import { SelectInput } from '../../components/forms/SelectInput';
import { useAdminPortal } from '../../contexts/AdminPortalContext';
import { useToast } from '../../hooks/useToast';
import { AdminManagedComplaint, AdminRewardRule, AdminRewardTx } from '../../types';
import { formatDate } from '../../utils/formatters';

export const AdminRewardsPage: React.FC = () => {
  const {
    rewardRules,
    badges,
    rewardTransactions,
    addRewardRule,
    toggleRewardRule,
    addBadge,
    clearFlaggedRewardTx,
  } = useAdminPortal();
  const { showToast } = useToast();

  const [ruleName, setRuleName] = useState('');
  const [ruleCategory, setRuleCategory] = useState('Laptop');
  const [rulePoints, setRulePoints] = useState('120');

  const [badgeName, setBadgeName] = useState('');
  const [badgeThreshold, setBadgeThreshold] = useState('5000');
  const [badgeDesc, setBadgeDesc] = useState('');

  const ruleColumns: TableColumn<AdminRewardRule>[] = [
    { key: 'name', header: 'Rule Name', render: (r) => <span className="font-semibold">{r.name}</span> },
    { key: 'cat', header: 'Category', render: (r) => r.category },
    { key: 'pts', header: 'Points', render: (r) => <span className="font-bold text-[#14532D]">{r.pointsAwarded} pts</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.active ? 'Active' : 'Draft'} /> },
    {
      key: 'act',
      header: 'Toggle',
      render: (r) => (
        <button
          type="button"
          onClick={() => {
            toggleRewardRule(r.id);
            showToast({ title: `Rule ${r.name} updated`, variant: 'info' });
          }}
          className="eco-btn-outline py-1 text-xs"
        >
          {r.active ? 'Pause' : 'Activate'}
        </button>
      ),
    },
  ];

  const txColumns: TableColumn<AdminRewardTx>[] = [
    { key: 'id', header: 'Tx ID', render: (r) => <span className="font-mono text-xs">{r.id}</span> },
    { key: 'user', header: 'User', render: (r) => r.userName },
    { key: 'action', header: 'Action', render: (r) => r.action },
    { key: 'pts', header: 'Points', render: (r) => `${r.points} pts` },
    { key: 'date', header: 'Date', render: (r) => formatDate(r.date) },
    {
      key: 'abuse',
      header: 'Abuse Check',
      render: (r) =>
        r.flaggedAbuse ? (
          <button
            type="button"
            onClick={() => {
              clearFlaggedRewardTx(r.id);
              showToast({ title: `Transaction ${r.id} cleared & logged`, variant: 'success' });
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700"
          >
            <Flag className="h-3 w-3" />
            Flagged — Clear
          </button>
        ) : (
          <StatusBadge status="Verified" />
        ),
    },
  ];

  return (
    <DashboardSectionShell
      title="Rewards Management"
      description="Create reward rules, manage badges, and investigate suspicious reward activity."
      breadcrumbs={[
        { label: 'Overview', href: '/admin/dashboard' },
        { label: 'Rewards' },
      ]}
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!ruleName.trim()) return;
            addRewardRule(ruleName.trim(), ruleCategory, Number(rulePoints) || 50);
            showToast({ title: 'Reward rule created & logged', variant: 'success' });
            setRuleName('');
          }}
          className="eco-card space-y-3 p-5"
        >
          <h3 className="flex items-center gap-2 text-base font-bold text-[#1E293B]">
            <Gift className="h-4 w-4 text-[#16A34A]" />
            Create Reward Rule
          </h3>
          <FormInput
            label="Rule Name"
            required
            placeholder="e.g. Smartphone Trade-In Bonus"
            value={ruleName}
            onChange={(e) => setRuleName(e.target.value)}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <FormInput
              label="Category"
              value={ruleCategory}
              onChange={(e) => setRuleCategory(e.target.value)}
            />
            <FormInput
              label="Points Awarded"
              type="number"
              min={10}
              value={rulePoints}
              onChange={(e) => setRulePoints(e.target.value)}
            />
          </div>
          <button type="submit" className="eco-btn-primary text-xs">
            <PlusCircle className="h-3.5 w-3.5" />
            Add Reward Rule
          </button>
        </form>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!badgeName.trim()) return;
            addBadge(badgeName.trim(), Number(badgeThreshold) || 1000, badgeDesc.trim() || 'Achievement badge');
            showToast({ title: 'Badge added & logged', variant: 'success' });
            setBadgeName('');
            setBadgeDesc('');
          }}
          className="eco-card space-y-3 p-5"
        >
          <h3 className="flex items-center gap-2 text-base font-bold text-[#1E293B]">
            <Award className="h-4 w-4 text-[#16A34A]" />
            Manage Badges ({badges.length})
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormInput
              label="Badge Name"
              required
              placeholder="e.g. Circular Champion"
              value={badgeName}
              onChange={(e) => setBadgeName(e.target.value)}
            />
            <FormInput
              label="Threshold (Points)"
              type="number"
              min={50}
              value={badgeThreshold}
              onChange={(e) => setBadgeThreshold(e.target.value)}
            />
          </div>
          <FormInput
            label="Description"
            placeholder="Awarded for milestone diversion"
            value={badgeDesc}
            onChange={(e) => setBadgeDesc(e.target.value)}
          />
          <button type="submit" className="eco-btn-outline text-xs">
            Add Badge
          </button>
        </form>
      </div>

      <div className="space-y-3">
        <h3 className="text-base font-bold text-[#1E293B]">Active Reward Rules</h3>
        <DataTable columns={ruleColumns} data={rewardRules} keyExtractor={(r) => r.id} />
      </div>

      <div className="space-y-3">
        <h3 className="text-base font-bold text-[#1E293B]">
          User Reward Transactions &amp; Abuse Review
        </h3>
        <DataTable columns={txColumns} data={rewardTransactions} keyExtractor={(r) => r.id} />
      </div>
    </DashboardSectionShell>
  );
};

export const AdminComplaintsPage: React.FC = () => {
  const { complaints, updateComplaint } = useAdminPortal();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [manageTarget, setManageTarget] = useState<AdminManagedComplaint | null>(null);
  const [assignedTo, setAssignedTo] = useState('');
  const [nextStatus, setNextStatus] = useState<AdminManagedComplaint['status']>('Assigned');
  const [responseText, setResponseText] = useState('');

  const filtered = useMemo(() => {
    return complaints.filter((c) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        c.id.toLowerCase().includes(q) ||
        c.userName.toLowerCase().includes(q) ||
        c.relatedOrder.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [complaints, search, statusFilter]);

  const openManage = (c: AdminManagedComplaint) => {
    setManageTarget(c);
    setAssignedTo(c.assignedTo);
    setNextStatus(c.status);
    setResponseText(c.adminResponse ?? '');
  };

  const columns: TableColumn<AdminManagedComplaint>[] = [
    { key: 'id', header: 'Complaint ID', render: (r) => <span className="font-mono text-xs font-bold">{r.id}</span> },
    { key: 'user', header: 'User', render: (r) => r.userName },
    { key: 'ord', header: 'Related Order', render: (r) => <span className="font-mono text-xs">{r.relatedOrder}</span> },
    { key: 'cat', header: 'Category', render: (r) => r.category },
    { key: 'desc', header: 'Description', render: (r) => <span className="max-w-xs truncate block text-xs text-[#64748B]">{r.description}</span> },
    { key: 'prio', header: 'Priority', render: (r) => <StatusBadge status={r.priority} /> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Actions',
      render: (r) => (
        <button
          type="button"
          onClick={() => openManage(r)}
          className="eco-btn-primary py-1.5 text-xs"
        >
          <MessageSquareWarning className="h-3.5 w-3.5" />
          Manage
        </button>
      ),
    },
  ];

  return (
    <DashboardSectionShell
      title="Complaint Management"
      description="Assign tickets, respond to users, escalate urgent disputes, and mark resolutions."
      breadcrumbs={[
        { label: 'Overview', href: '/admin/dashboard' },
        { label: 'Complaints' },
      ]}
    >
      <div className="eco-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search complaint ID, user, or order..."
          className="flex-1"
        />
        <FilterDropdown
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { label: 'All Statuses', value: 'ALL' },
            { label: 'Open', value: 'Open' },
            { label: 'Assigned', value: 'Assigned' },
            { label: 'Escalated', value: 'Escalated' },
            { label: 'Resolved', value: 'Resolved' },
          ]}
        />
      </div>

      <DataTable columns={columns} data={filtered} keyExtractor={(r) => r.id} />

      <Modal
        isOpen={Boolean(manageTarget)}
        onClose={() => setManageTarget(null)}
        title={`Manage Complaint ${manageTarget?.id ?? ''}`}
        description={manageTarget ? `${manageTarget.userName} • Order ${manageTarget.relatedOrder}` : ''}
        footer={
          <>
            <button type="button" onClick={() => setManageTarget(null)} className="eco-btn-outline">
              Cancel
            </button>
            <button type="submit" form="admin-complaint-form" className="eco-btn-primary">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Save &amp; Log Update
            </button>
          </>
        }
      >
        {manageTarget && (
          <form
            id="admin-complaint-form"
            onSubmit={(e) => {
              e.preventDefault();
              updateComplaint(manageTarget.id, {
                assignedTo,
                status: nextStatus,
                adminResponse: responseText,
              });
              showToast({ title: `Complaint ${manageTarget.id} updated`, variant: 'success' });
              setManageTarget(null);
            }}
            className="space-y-4"
          >
            <div className="rounded-xl bg-[#F8FAFC] p-3 text-xs text-[#64748B]">
              {manageTarget.description}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <FormInput
                label="Assign To"
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
              />
              <SelectInput
                label="Status"
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value as AdminManagedComplaint['status'])}
                options={[
                  { label: 'Open', value: 'Open' },
                  { label: 'Assigned', value: 'Assigned' },
                  { label: 'Escalated', value: 'Escalated' },
                  { label: 'Resolved', value: 'Resolved' },
                ]}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="adm-resp" className="block text-sm font-medium text-[#1E293B]">
                Admin Response
              </label>
              <textarea
                id="adm-resp"
                rows={3}
                placeholder="Write response sent to the user or recycler..."
                value={responseText}
                onChange={(e) => setResponseText(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#16A34A] focus:outline-none"
              />
            </div>
          </form>
        )}
      </Modal>
    </DashboardSectionShell>
  );
};
