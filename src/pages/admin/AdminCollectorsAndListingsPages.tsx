import React, { useMemo, useState } from 'react';
import { Activity, CheckCircle2, Eye, ShieldAlert, Trash2, UserCheck, XCircle } from 'lucide-react';
import { ConfirmationDialog } from '../../components/common/ConfirmationDialog';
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
import { AdminManagedCollector, AdminManagedListing } from '../../types';
import { formatCurrency, formatDate } from '../../utils/formatters';

export const AdminCollectorsPage: React.FC = () => {
  const {
    collectors,
    recyclers,
    approveCollector,
    suspendCollector,
    assignCollectorRecycler,
  } = useAdminPortal();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [activityTarget, setActivityTarget] = useState<AdminManagedCollector | null>(null);
  const [assignTarget, setAssignTarget] = useState<AdminManagedCollector | null>(null);
  const [selectedRecycler, setSelectedRecycler] = useState(
    recyclers[0]?.businessName ?? 'GreenCore Circular Refineries'
  );
  const [suspendTarget, setSuspendTarget] = useState<AdminManagedCollector | null>(null);

  const filtered = useMemo(() => {
    return collectors.filter((c) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        c.id.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.serviceArea.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'ALL' || c.verificationStatus === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [collectors, search, statusFilter]);

  const columns: TableColumn<AdminManagedCollector>[] = [
    { key: 'id', header: 'Collector ID', render: (r) => <span className="font-mono text-xs font-bold">{r.id}</span> },
    { key: 'name', header: 'Name', render: (r) => <span className="font-semibold">{r.name}</span> },
    { key: 'phone', header: 'Phone', render: (r) => r.phone },
    { key: 'rec', header: 'Assigned Recycler', render: (r) => r.assignedRecycler },
    { key: 'area', header: 'Service Area', render: (r) => r.serviceArea },
    { key: 'done', header: 'Completed Pickups', render: (r) => r.completedPickups },
    { key: 'status', header: 'Verification', render: (r) => <StatusBadge status={r.verificationStatus} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActivityTarget(r)}
            className="rounded-lg border border-[#E2E8F0] p-1.5 text-[#64748B] hover:border-[#16A34A]"
            aria-label={`View activity for ${r.name}`}
          >
            <Activity className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setAssignTarget(r);
              setSelectedRecycler(
                r.assignedRecycler !== 'Unassigned'
                  ? r.assignedRecycler
                  : recyclers[0]?.businessName ?? ''
              );
            }}
            className="rounded-lg border border-[#E2E8F0] px-2 py-1 text-xs font-medium hover:bg-[#F0FDF4]"
          >
            Assign Recycler
          </button>
          {r.verificationStatus !== 'Verified' && (
            <button
              type="button"
              onClick={() => {
                approveCollector(r.id);
                showToast({ title: `${r.name} approved & logged`, variant: 'success' });
              }}
              className="rounded-lg bg-[#14532D] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#166534]"
            >
              Approve
            </button>
          )}
          {r.verificationStatus !== 'Suspended' && (
            <button
              type="button"
              onClick={() => setSuspendTarget(r)}
              className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              Suspend
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <DashboardSectionShell
      title="Collector Management"
      description="Approve collection partners, assign them to recyclers, and monitor field activity."
      breadcrumbs={[
        { label: 'Overview', href: '/admin/dashboard' },
        { label: 'Collector Management' },
      ]}
    >
      <div className="eco-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search collector ID, name, or service area..."
          className="flex-1"
        />
        <FilterDropdown
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { label: 'All Statuses', value: 'ALL' },
            { label: 'Verified', value: 'Verified' },
            { label: 'Pending', value: 'Pending' },
            { label: 'Suspended', value: 'Suspended' },
          ]}
        />
      </div>

      <DataTable columns={columns} data={filtered} keyExtractor={(r) => r.id} />

      <Modal
        isOpen={Boolean(activityTarget)}
        onClose={() => setActivityTarget(null)}
        title={`Collector Activity — ${activityTarget?.name ?? ''}`}
        description={activityTarget?.serviceArea}
      >
        {activityTarget && (
          <div className="space-y-2 text-xs">
            <p><strong>Assigned Recycler:</strong> {activityTarget.assignedRecycler}</p>
            <p><strong>Completed Pickups:</strong> {activityTarget.completedPickups}</p>
            <p><strong>Recent Activity:</strong> {activityTarget.recentActivity}</p>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
        title={`Assign Recycler — ${assignTarget?.name ?? ''}`}
        footer={
          <>
            <button type="button" onClick={() => setAssignTarget(null)} className="eco-btn-outline">
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (assignTarget) {
                  assignCollectorRecycler(assignTarget.id, selectedRecycler);
                  showToast({ title: 'Recycler assigned & logged', variant: 'success' });
                }
                setAssignTarget(null);
              }}
              className="eco-btn-primary"
            >
              <UserCheck className="h-4 w-4" />
              Save Assignment
            </button>
          </>
        }
      >
        <SelectInput
          label="Select Recycler Facility"
          value={selectedRecycler}
          onChange={(e) => setSelectedRecycler(e.target.value)}
          options={recyclers.map((rec) => ({ label: rec.businessName, value: rec.businessName }))}
        />
      </Modal>

      <ConfirmationDialog
        isOpen={Boolean(suspendTarget)}
        onClose={() => setSuspendTarget(null)}
        onConfirm={() => {
          if (suspendTarget) {
            suspendCollector(suspendTarget.id);
            showToast({ title: `${suspendTarget.name} suspended`, variant: 'warning' });
          }
        }}
        title="Suspend Collection Partner"
        message={`Suspend ${suspendTarget?.name} (${suspendTarget?.id})? They will no longer receive pickup assignments.`}
        confirmLabel="Suspend Partner"
        variant="danger"
      />
    </DashboardSectionShell>
  );
};

export const AdminListingsPage: React.FC = () => {
  const { listings, moderateListing } = useAdminPortal();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [inspectTarget, setInspectTarget] = useState<AdminManagedListing | null>(null);
  const [moderationTarget, setModerationTarget] = useState<{
    listing: AdminManagedListing;
    action: 'Rejected' | 'Removed';
  } | null>(null);
  const [moderationReason, setModerationReason] = useState('');

  const filtered = useMemo(() => {
    return listings.filter((l) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        l.id.toLowerCase().includes(q) ||
        l.title.toLowerCase().includes(q) ||
        l.userName.toLowerCase().includes(q);
      const matchesCat = categoryFilter === 'ALL' || l.category === categoryFilter;
      const matchesStatus = statusFilter === 'ALL' || l.status === statusFilter;
      return matchesSearch && matchesCat && matchesStatus;
    });
  }, [listings, search, categoryFilter, statusFilter]);

  const columns: TableColumn<AdminManagedListing>[] = [
    { key: 'id', header: 'ID', render: (r) => <span className="font-mono text-xs font-bold">{r.id}</span> },
    {
      key: 'title',
      header: 'Listing',
      render: (r) => (
        <div className="flex items-center gap-3">
          <img
            src={r.imageUrl}
            alt={r.title}
            className="h-10 w-10 rounded-lg border border-[#E2E8F0] bg-[#F0FDF4] object-cover"
          />
          <div>
            <p className="font-semibold text-[#1E293B]">{r.title}</p>
            <p className="text-xs text-[#64748B]">
              {r.category} &bull; {r.brand}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'user',
      header: 'User',
      render: (r) => (
        <div className="text-xs">
          <p className="font-medium">{r.userName}</p>
          <p className="text-[#64748B]">{r.location}</p>
        </div>
      ),
    },
    { key: 'val', header: 'Est. Value', render: (r) => formatCurrency(r.estimatedValueUsd) },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      header: 'Moderation',
      render: (r) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setInspectTarget(r)}
            className="rounded-lg border border-[#E2E8F0] p-1.5 text-[#64748B] hover:border-[#16A34A]"
            aria-label={`Inspect ${r.title}`}
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
          {r.status !== 'Approved' && (
            <button
              type="button"
              onClick={() => {
                moderateListing(r.id, 'Approved', 'Passed admin review');
                showToast({ title: `Listing ${r.id} approved`, variant: 'success' });
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-[#14532D] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#166534]"
            >
              <CheckCircle2 className="h-3 w-3" />
              Approve
            </button>
          )}
          <button
            type="button"
            onClick={() => setModerationTarget({ listing: r, action: 'Rejected' })}
            className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100"
          >
            <XCircle className="h-3 w-3" />
            Reject
          </button>
          <button
            type="button"
            onClick={() => setModerationTarget({ listing: r, action: 'Removed' })}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
          >
            <Trash2 className="h-3 w-3" />
            Remove Fraud
          </button>
        </div>
      ),
    },
  ];

  return (
    <DashboardSectionShell
      title="E-Waste Listing Management"
      description="Inspect images, verify user details, approve listings, or remove fraudulent posts with recorded reasons."
      breadcrumbs={[
        { label: 'Overview', href: '/admin/dashboard' },
        { label: 'Listings' },
      ]}
    >
      <div className="eco-card flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search listing ID, title, or seller..."
          className="flex-1"
        />
        <div className="flex flex-wrap gap-2.5">
          <FilterDropdown
            value={categoryFilter}
            onChange={setCategoryFilter}
            options={[
              { label: 'All Categories', value: 'ALL' },
              { label: 'Smartphone', value: 'Smartphone' },
              { label: 'Laptop', value: 'Laptop' },
              { label: 'Desktop', value: 'Desktop' },
              { label: 'Printer', value: 'Printer' },
              { label: 'Other electronics', value: 'Other electronics' },
            ]}
          />
          <FilterDropdown
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { label: 'All Statuses', value: 'ALL' },
              { label: 'Pending Review', value: 'Pending Review' },
              { label: 'Approved', value: 'Approved' },
              { label: 'Rejected', value: 'Rejected' },
              { label: 'Removed', value: 'Removed' },
            ]}
          />
        </div>
      </div>

      <DataTable columns={columns} data={filtered} keyExtractor={(r) => r.id} />

      <Modal
        isOpen={Boolean(inspectTarget)}
        onClose={() => setInspectTarget(null)}
        title={inspectTarget?.title ?? 'Listing Inspection'}
        description={inspectTarget ? `${inspectTarget.id} • Created ${formatDate(inspectTarget.createdAt)}` : ''}
      >
        {inspectTarget && (
          <div className="space-y-3 text-xs">
            <img
              src={inspectTarget.imageUrl}
              alt={inspectTarget.title}
              className="h-44 w-full rounded-xl bg-[#F0FDF4] object-cover"
            />
            <p><strong>Seller:</strong> {inspectTarget.userName} ({inspectTarget.userEmail})</p>
            <p><strong>Location:</strong> {inspectTarget.location}</p>
            <p><strong>Weight:</strong> {inspectTarget.weightKg} kg</p>
            {inspectTarget.moderationReason && (
              <p className="rounded-lg bg-amber-50 p-2 text-amber-900">
                <strong>Moderation Reason:</strong> {inspectTarget.moderationReason}
              </p>
            )}
          </div>
        )}
      </Modal>

      <Modal
        isOpen={Boolean(moderationTarget)}
        onClose={() => setModerationTarget(null)}
        title={`${moderationTarget?.action === 'Removed' ? 'Remove Fraudulent Listing' : 'Reject Listing'} (${moderationTarget?.listing.id ?? ''})`}
        description="Moderation reason is required and recorded in Audit Logs."
        footer={
          <>
            <button type="button" onClick={() => setModerationTarget(null)} className="eco-btn-outline">
              Cancel
            </button>
            <button
              type="submit"
              form="admin-mod-listing-form"
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              Confirm {moderationTarget?.action}
            </button>
          </>
        }
      >
        <form
          id="admin-mod-listing-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (moderationTarget && moderationReason.trim()) {
              moderateListing(
                moderationTarget.listing.id,
                moderationTarget.action,
                moderationReason.trim()
              );
              showToast({
                title: `Listing ${moderationTarget.listing.id} ${moderationTarget.action.toLowerCase()}`,
                variant: 'warning',
              });
              setModerationReason('');
              setModerationTarget(null);
            }
          }}
        >
          <FormInput
            label="Moderation Reason"
            required
            placeholder="e.g. Suspected counterfeit inventory / prohibited hazardous item"
            value={moderationReason}
            onChange={(e) => setModerationReason(e.target.value)}
          />
        </form>
      </Modal>
    </DashboardSectionShell>
  );
};
