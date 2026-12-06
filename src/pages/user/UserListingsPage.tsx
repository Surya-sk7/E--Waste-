import React, { useMemo, useState } from 'react';
import { Edit2, Eye, PlusCircle, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import laptopImg from '../../assets/device-laptop.svg';
import { ConfirmationDialog } from '../../components/common/ConfirmationDialog';
import { DashboardSectionShell } from '../../components/common/DashboardSectionShell';
import { DataTable, TableColumn } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';
import { SearchBar } from '../../components/common/SearchBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FormInput } from '../../components/forms/FormInput';
import { SelectInput } from '../../components/forms/SelectInput';
import { useUserPortal } from '../../contexts/UserPortalContext';
import { useToast } from '../../hooks/useToast';
import { UserListing, UserListingStatus } from '../../types';
import { cn } from '../../utils/cn';
import { formatDate } from '../../utils/formatters';

const STATUS_TABS: Array<'All' | UserListingStatus> = [
  'All',
  'Active',
  'Pending',
  'Accepted',
  'Completed',
  'Rejected',
];

export const UserListingsPage: React.FC = () => {
  const { listings, offers, updateListing, deleteListing } = useUserPortal();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [statusTab, setStatusTab] = useState<'All' | UserListingStatus>('All');
  const [viewTarget, setViewTarget] = useState<UserListing | null>(null);
  const [editTarget, setEditTarget] = useState<UserListing | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UserListing | null>(null);

  const [editName, setEditName] = useState('');
  const [editCondition, setEditCondition] = useState<UserListing['workingCondition']>('Working');
  const [editQuantity, setEditQuantity] = useState(1);

  const offerCountsByListing = useMemo(() => {
    const map: Record<string, number> = {};
    offers.forEach((o) => {
      map[o.listingId] = (map[o.listingId] ?? 0) + 1;
    });
    return map;
  }, [offers]);

  const filtered = useMemo(() => {
    return listings.filter((item) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.productName.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      const matchesStatus = statusTab === 'All' || item.status === statusTab;
      return matchesSearch && matchesStatus;
    });
  }, [listings, search, statusTab]);

  const openEditModal = (item: UserListing) => {
    setEditTarget(item);
    setEditName(item.productName);
    setEditCondition(item.workingCondition);
    setEditQuantity(item.quantity);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    updateListing(editTarget.id, {
      productName: editName.trim() || editTarget.productName,
      workingCondition: editCondition,
      quantity: Math.max(1, editQuantity),
    });
    showToast({ title: 'Listing updated', description: `${editTarget.id} saved.`, variant: 'success' });
    setEditTarget(null);
  };

  const columns: TableColumn<UserListing>[] = [
    {
      key: 'id',
      header: 'Listing ID',
      render: (r) => <span className="font-mono text-xs font-bold text-[#14532D]">{r.id}</span>,
    },
    {
      key: 'product',
      header: 'Product',
      render: (r) => (
        <div className="flex items-center gap-3">
          <img
            src={r.images[0] || laptopImg}
            alt={r.productName}
            className="h-10 w-10 rounded-lg border border-[#E2E8F0] bg-[#F0FDF4] object-cover"
          />
          <div>
            <p className="font-semibold text-[#1E293B]">{r.productName}</p>
            <p className="text-xs text-[#64748B]">
              {r.brand} &bull; {r.model}
            </p>
          </div>
        </div>
      ),
    },
    { key: 'category', header: 'Category', render: (r) => r.category },
    { key: 'condition', header: 'Condition', render: (r) => <StatusBadge status={r.workingCondition} /> },
    {
      key: 'value',
      header: 'Est. Value',
      render: (r) => (
        <span className="font-semibold text-[#14532D]">
          ${r.estimatedMinUsd}–${r.estimatedMaxUsd}
        </span>
      ),
    },
    {
      key: 'offers',
      header: 'Offers',
      render: (r) => (
        <Link
          to={`/user/offers?listing=${r.id}`}
          className="inline-flex items-center rounded-full bg-[#F0FDF4] px-2.5 py-0.5 text-xs font-bold text-[#14532D] hover:underline"
        >
          {offerCountsByListing[r.id] ?? 0} offers
        </Link>
      ),
    },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'created',
      header: 'Created Date',
      render: (r) => <span className="text-xs text-[#64748B]">{formatDate(r.createdAt)}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setViewTarget(r)}
            aria-label={`View ${r.productName}`}
            className="rounded-lg border border-[#E2E8F0] p-1.5 text-[#64748B] hover:border-[#16A34A] hover:text-[#14532D]"
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => openEditModal(r)}
            aria-label={`Edit ${r.productName}`}
            className="rounded-lg border border-[#E2E8F0] p-1.5 text-[#64748B] hover:border-[#16A34A] hover:text-[#14532D]"
          >
            <Edit2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(r)}
            aria-label={`Delete ${r.productName}`}
            className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <DashboardSectionShell
      title="My E-Waste Listings"
      description="View, filter, edit, and track offers on all submitted electronic devices."
      breadcrumbs={[
        { label: 'Overview', href: '/user/dashboard' },
        { label: 'My Listings' },
      ]}
      actions={
        <Link to="/user/listings/create" className="eco-btn-primary">
          <PlusCircle className="h-4 w-4" />
          Add E-Waste
        </Link>
      }
    >
      {/* Status Tabs + Search */}
      <div className="eco-card space-y-3 p-4">
        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusTab(tab)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                statusTab === tab
                  ? 'bg-[#14532D] text-white'
                  : 'border border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] hover:text-[#14532D]'
              )}
            >
              {tab}
            </button>
          ))}
        </div>
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search by listing ID, product name, or category..."
        />
      </div>

      <DataTable columns={columns} data={filtered} keyExtractor={(r) => r.id} />

      {/* View Details Modal */}
      <Modal
        isOpen={Boolean(viewTarget)}
        onClose={() => setViewTarget(null)}
        title={viewTarget ? `${viewTarget.productName} (${viewTarget.id})` : 'Listing Details'}
        description={viewTarget ? `${viewTarget.brand} ${viewTarget.model} • ${viewTarget.category}` : ''}
      >
        {viewTarget && (
          <div className="space-y-4 text-sm">
            <img
              src={viewTarget.images[0] || laptopImg}
              alt={viewTarget.productName}
              className="h-44 w-full rounded-xl border border-[#E2E8F0] bg-[#F0FDF4] object-cover"
            />
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#F8FAFC] p-4 text-xs">
              <div>
                <span className="text-[#64748B]">Condition:</span>{' '}
                <strong>{viewTarget.workingCondition}</strong>
              </div>
              <div>
                <span className="text-[#64748B]">Disposal:</span>{' '}
                <strong>{viewTarget.disposalPreference}</strong>
              </div>
              <div>
                <span className="text-[#64748B]">Indicative Estimate:</span>{' '}
                <strong className="text-[#14532D]">
                  ${viewTarget.estimatedMinUsd}–${viewTarget.estimatedMaxUsd}
                </strong>
              </div>
              <div>
                <span className="text-[#64748B]">Pickup:</span>{' '}
                <strong>{viewTarget.pickupPreference}</strong>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-[#64748B]">
              {viewTarget.damageDescription}
            </p>
            <p className="text-xs text-[#64748B]">
              Location: {viewTarget.address}, {viewTarget.city}, {viewTarget.state}{' '}
              {viewTarget.pinCode}
            </p>
          </div>
        )}
      </Modal>

      {/* Edit Modal */}
      <Modal
        isOpen={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title={`Edit Listing ${editTarget?.id ?? ''}`}
        footer={
          <>
            <button type="button" onClick={() => setEditTarget(null)} className="eco-btn-outline">
              Cancel
            </button>
            <button type="submit" form="edit-listing-form" className="eco-btn-primary">
              Save Changes
            </button>
          </>
        }
      >
        <form id="edit-listing-form" onSubmit={handleSaveEdit} className="space-y-4">
          <FormInput
            label="Product Name"
            required
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
          />
          <SelectInput
            label="Working Condition"
            value={editCondition}
            onChange={(e) => setEditCondition(e.target.value as typeof editCondition)}
            options={[
              { label: 'Working', value: 'Working' },
              { label: 'Minor Issues', value: 'Minor Issues' },
              { label: 'Non-Working', value: 'Non-Working' },
              { label: 'Damaged / Parts Only', value: 'Damaged / Parts Only' },
            ]}
          />
          <FormInput
            label="Quantity"
            type="number"
            min={1}
            value={editQuantity}
            onChange={(e) => setEditQuantity(Number(e.target.value))}
          />
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmationDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteListing(deleteTarget.id);
            showToast({
              title: 'Listing deleted',
              description: `${deleteTarget.productName} has been removed.`,
              variant: 'info',
            });
          }
        }}
        title="Delete E-Waste Listing"
        message={`Are you sure you want to delete "${deleteTarget?.productName}"? Associated pending offers will also be removed.`}
        confirmLabel="Delete Listing"
        variant="danger"
      />
    </DashboardSectionShell>
  );
};
