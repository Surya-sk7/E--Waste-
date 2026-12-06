import React, { useMemo, useState } from 'react';
import { Edit2, Eye, ShieldAlert, UserCheck } from 'lucide-react';
import { ConfirmationDialog } from '../../components/common/ConfirmationDialog';
import { DashboardSectionShell } from '../../components/common/DashboardSectionShell';
import { DataTable, TableColumn } from '../../components/common/DataTable';
import { FilterDropdown } from '../../components/common/FilterDropdown';
import { Modal } from '../../components/common/Modal';
import { Pagination } from '../../components/common/Pagination';
import { SearchBar } from '../../components/common/SearchBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FormInput } from '../../components/forms/FormInput';
import { SelectInput } from '../../components/forms/SelectInput';
import { useAdminPortal } from '../../contexts/AdminPortalContext';
import { useToast } from '../../hooks/useToast';
import { AdminManagedUser } from '../../types';
import { formatDate } from '../../utils/formatters';

const PAGE_SIZE = 4;

export const AdminUsersPage: React.FC = () => {
  const { users, updateUser, toggleUserSuspension } = useAdminPortal();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const [viewTarget, setViewTarget] = useState<AdminManagedUser | null>(null);
  const [editTarget, setEditTarget] = useState<AdminManagedUser | null>(null);
  const [suspendTarget, setSuspendTarget] = useState<AdminManagedUser | null>(null);

  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editType, setEditType] = useState<'Individual' | 'Business'>('Individual');

  const filtered = useMemo(() => {
    return users.filter((u) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        u.id.toLowerCase().includes(q) ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q);
      const matchesType = typeFilter === 'ALL' || u.accountType === typeFilter;
      const matchesStatus = statusFilter === 'ALL' || u.status === statusFilter;
      return matchesSearch && matchesType && matchesStatus;
    });
  }, [users, search, typeFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const openEdit = (u: AdminManagedUser) => {
    setEditTarget(u);
    setEditName(u.name);
    setEditPhone(u.phone);
    setEditType(u.accountType);
  };

  const columns: TableColumn<AdminManagedUser>[] = [
    { key: 'id', header: 'User ID', render: (r) => <span className="font-mono text-xs font-bold">{r.id}</span> },
    { key: 'name', header: 'Name', render: (r) => <span className="font-semibold text-[#1E293B]">{r.name}</span> },
    { key: 'email', header: 'Email', render: (r) => r.email },
    { key: 'phone', header: 'Phone', render: (r) => r.phone },
    { key: 'type', header: 'Account Type', render: (r) => r.accountType },
    { key: 'reg', header: 'Registered', render: (r) => formatDate(r.registrationDate) },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setViewTarget(r)}
            aria-label={`View ${r.name}`}
            className="rounded-lg border border-[#E2E8F0] p-1.5 text-[#64748B] hover:border-[#16A34A] hover:text-[#14532D]"
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => openEdit(r)}
            aria-label={`Edit ${r.name}`}
            className="rounded-lg border border-[#E2E8F0] p-1.5 text-[#64748B] hover:border-[#16A34A] hover:text-[#14532D]"
          >
            <Edit2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setSuspendTarget(r)}
            className={
              r.status === 'Active'
                ? 'inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100'
                : 'inline-flex items-center gap-1 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-1 text-xs font-semibold text-[#14532D] hover:bg-emerald-100'
            }
          >
            {r.status === 'Active' ? (
              <>
                <ShieldAlert className="h-3 w-3" />
                Suspend
              </>
            ) : (
              <>
                <UserCheck className="h-3 w-3" />
                Reactivate
              </>
            )}
          </button>
        </div>
      ),
    },
  ];

  return (
    <DashboardSectionShell
      title="User Management"
      description="Inspect individual and business accounts, edit details, and manage account access."
      breadcrumbs={[
        { label: 'Overview', href: '/admin/dashboard' },
        { label: 'User Management' },
      ]}
    >
      <div className="eco-card flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
        <SearchBar
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search by User ID, name, or email..."
          className="flex-1"
        />
        <div className="flex flex-wrap gap-2.5">
          <FilterDropdown
            label="Account Type"
            value={typeFilter}
            onChange={(v) => {
              setTypeFilter(v);
              setPage(1);
            }}
            options={[
              { label: 'All Types', value: 'ALL' },
              { label: 'Individual', value: 'Individual' },
              { label: 'Business', value: 'Business' },
            ]}
          />
          <FilterDropdown
            label="Status"
            value={statusFilter}
            onChange={(v) => {
              setStatusFilter(v);
              setPage(1);
            }}
            options={[
              { label: 'All Statuses', value: 'ALL' },
              { label: 'Active', value: 'Active' },
              { label: 'Suspended', value: 'Suspended' },
            ]}
          />
        </div>
      </div>

      <DataTable columns={columns} data={paginated} keyExtractor={(r) => r.id} />

      <Pagination
        currentPage={safePage}
        totalPages={totalPages}
        onPageChange={setPage}
        totalItems={filtered.length}
      />

      {/* View Profile Modal */}
      <Modal
        isOpen={Boolean(viewTarget)}
        onClose={() => setViewTarget(null)}
        title={viewTarget?.name ?? 'User Profile'}
        description={viewTarget ? `${viewTarget.id} • ${viewTarget.accountType}` : ''}
      >
        {viewTarget && (
          <div className="space-y-2 text-xs">
            <p><strong>Email:</strong> {viewTarget.email}</p>
            <p><strong>Phone:</strong> {viewTarget.phone}</p>
            <p><strong>Location:</strong> {viewTarget.location}</p>
            <p><strong>Registered:</strong> {formatDate(viewTarget.registrationDate)}</p>
            <div className="pt-1">
              <StatusBadge status={viewTarget.status} />
            </div>
          </div>
        )}
      </Modal>

      {/* Edit User Modal */}
      <Modal
        isOpen={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title={`Edit User ${editTarget?.id ?? ''}`}
        footer={
          <>
            <button type="button" onClick={() => setEditTarget(null)} className="eco-btn-outline">
              Cancel
            </button>
            <button type="submit" form="admin-edit-user-form" className="eco-btn-primary">
              Save User
            </button>
          </>
        }
      >
        <form
          id="admin-edit-user-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (editTarget) {
              updateUser(editTarget.id, {
                name: editName,
                phone: editPhone,
                accountType: editType,
              });
              showToast({ title: 'User updated & logged', variant: 'success' });
            }
            setEditTarget(null);
          }}
          className="space-y-4"
        >
          <FormInput label="Name" required value={editName} onChange={(e) => setEditName(e.target.value)} />
          <FormInput label="Phone" required value={editPhone} onChange={(e) => setEditPhone(e.target.value)} />
          <SelectInput
            label="Account Type"
            value={editType}
            onChange={(e) => setEditType(e.target.value as 'Individual' | 'Business')}
            options={[
              { label: 'Individual', value: 'Individual' },
              { label: 'Business', value: 'Business' },
            ]}
          />
        </form>
      </Modal>

      {/* Suspend / Reactivate Confirmation */}
      <ConfirmationDialog
        isOpen={Boolean(suspendTarget)}
        onClose={() => setSuspendTarget(null)}
        onConfirm={() => {
          if (suspendTarget) {
            toggleUserSuspension(suspendTarget.id);
            showToast({
              title:
                suspendTarget.status === 'Active' ? 'Account suspended' : 'Account reactivated',
              description: `Action recorded in Audit Logs for ${suspendTarget.id}.`,
              variant: suspendTarget.status === 'Active' ? 'warning' : 'success',
            });
          }
        }}
        title={
          suspendTarget?.status === 'Active' ? 'Suspend User Account' : 'Reactivate User Account'
        }
        message={
          suspendTarget?.status === 'Active'
            ? `Suspend ${suspendTarget.name} (${suspendTarget.id})? They will lose portal access until reactivated.`
            : `Restore active status for ${suspendTarget?.name} (${suspendTarget?.id})?`
        }
        confirmLabel={suspendTarget?.status === 'Active' ? 'Suspend Account' : 'Reactivate Account'}
        variant={suspendTarget?.status === 'Active' ? 'danger' : 'primary'}
      />
    </DashboardSectionShell>
  );
};
