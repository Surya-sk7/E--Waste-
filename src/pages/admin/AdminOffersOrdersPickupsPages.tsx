import React, { useMemo, useState } from 'react';
import { AlertTriangle, CalendarClock, CheckCircle2, DollarSign, Eye, Flag, Scale, UserCheck, XCircle } from 'lucide-react';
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
import { AdminManagedOffer, AdminManagedOrder, AdminManagedPickup } from '../../types';
import { formatCurrency, formatDate } from '../../utils/formatters';

export const AdminOffersPage: React.FC = () => {
  const { offers, flagOfferSuspicious } = useAdminPortal();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [flagTarget, setFlagTarget] = useState<AdminManagedOffer | null>(null);
  const [flagNote, setFlagNote] = useState('');

  const filtered = useMemo(() => {
    return offers.filter((o) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        o.id.toLowerCase().includes(q) ||
        o.listingId.toLowerCase().includes(q) ||
        o.recyclerName.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'ALL' || o.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [offers, search, statusFilter]);

  const columns: TableColumn<AdminManagedOffer>[] = [
    { key: 'id', header: 'Offer ID', render: (r) => <span className="font-mono text-xs font-bold">{r.id}</span> },
    { key: 'lst', header: 'Listing ID', render: (r) => <span className="font-mono text-xs">{r.listingId}</span> },
    { key: 'rec', header: 'Recycler', render: (r) => r.recyclerName },
    { key: 'price', header: 'Offered Price', render: (r) => <span className="font-bold text-[#14532D]">{formatCurrency(r.offeredPriceUsd)}</span> },
    { key: 'date', header: 'Date', render: (r) => formatDate(r.submittedDate) },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Investigate',
      render: (r) =>
        r.status === 'Flagged' ? (
          <span className="text-xs text-amber-800">{r.suspiciousNote}</span>
        ) : (
          <button
            type="button"
            onClick={() => setFlagTarget(r)}
            className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100"
          >
            <Flag className="h-3 w-3" />
            Flag / Investigate
          </button>
        ),
    },
  ];

  return (
    <DashboardSectionShell
      title="Offer Management"
      description="Monitor recycler bids and investigate abnormally low or suspicious offers."
      breadcrumbs={[
        { label: 'Overview', href: '/admin/dashboard' },
        { label: 'Offer Management' },
      ]}
    >
      <div className="eco-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search Offer ID, Listing ID, or Recycler..."
          className="flex-1"
        />
        <FilterDropdown
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { label: 'All Statuses', value: 'ALL' },
            { label: 'Pending', value: 'Pending' },
            { label: 'Accepted', value: 'Accepted' },
            { label: 'Flagged', value: 'Flagged' },
          ]}
        />
      </div>

      <DataTable columns={columns} data={filtered} keyExtractor={(r) => r.id} />

      <Modal
        isOpen={Boolean(flagTarget)}
        onClose={() => setFlagTarget(null)}
        title={`Investigate Offer ${flagTarget?.id ?? ''}`}
        footer={
          <>
            <button type="button" onClick={() => setFlagTarget(null)} className="eco-btn-outline">
              Cancel
            </button>
            <button type="submit" form="admin-flag-offer-form" className="eco-btn-primary">
              Flag &amp; Log
            </button>
          </>
        }
      >
        <form
          id="admin-flag-offer-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (flagTarget && flagNote.trim()) {
              flagOfferSuspicious(flagTarget.id, flagNote.trim());
              showToast({ title: `Offer ${flagTarget.id} flagged`, variant: 'warning' });
              setFlagNote('');
              setFlagTarget(null);
            }
          }}
        >
          <FormInput
            label="Investigation Note"
            required
            placeholder="Describe suspicious pricing or bid manipulation..."
            value={flagNote}
            onChange={(e) => setFlagNote(e.target.value)}
          />
        </form>
      </Modal>
    </DashboardSectionShell>
  );
};

export const AdminOrdersPage: React.FC = () => {
  const { orders, resolveOrderDispute, adjustOrderPriceAudited } = useAdminPortal();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [disputeFilter, setDisputeFilter] = useState('ALL');
  const [disputeTarget, setDisputeTarget] = useState<AdminManagedOrder | null>(null);
  const [disputeNote, setDisputeNote] = useState('');

  const [priceTarget, setPriceTarget] = useState<AdminManagedOrder | null>(null);
  const [newPrice, setNewPrice] = useState('');
  const [priceReason, setPriceReason] = useState('');

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        o.id.toLowerCase().includes(q) ||
        o.userName.toLowerCase().includes(q) ||
        o.recyclerName.toLowerCase().includes(q) ||
        o.productName.toLowerCase().includes(q);
      const matchesDispute = disputeFilter === 'ALL' || o.disputeStatus === disputeFilter;
      return matchesSearch && matchesDispute;
    });
  }, [orders, search, disputeFilter]);

  const columns: TableColumn<AdminManagedOrder>[] = [
    { key: 'id', header: 'Order ID', render: (r) => <span className="font-mono text-xs font-bold">{r.id}</span> },
    { key: 'user', header: 'User', render: (r) => r.userName },
    { key: 'rec', header: 'Recycler', render: (r) => r.recyclerName },
    { key: 'prod', header: 'Product', render: (r) => r.productName },
    { key: 'val', header: 'Value', render: (r) => <span className="font-bold text-[#14532D]">{formatCurrency(r.transactionValueUsd)}</span> },
    { key: 'pkp', header: 'Pickup', render: (r) => <StatusBadge status={r.pickupStatus} /> },
    { key: 'proc', header: 'Processing', render: (r) => <StatusBadge status={r.processingStatus} /> },
    { key: 'comp', header: 'Completion', render: (r) => (r.completionDate ? formatDate(r.completionDate) : '—') },
    { key: 'disp', header: 'Dispute', render: (r) => <StatusBadge status={r.disputeStatus} /> },
    {
      key: 'act',
      header: 'Actions',
      render: (r) => (
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => {
              setDisputeTarget(r);
              setDisputeNote(r.disputeNote ?? '');
            }}
            className="rounded-lg border border-[#E2E8F0] px-2 py-1 text-xs font-semibold hover:bg-[#F0FDF4]"
          >
            <Scale className="mr-1 inline h-3 w-3 text-[#16A34A]" />
            Dispute
          </button>
          <button
            type="button"
            onClick={() => {
              setPriceTarget(r);
              setNewPrice(String(r.transactionValueUsd));
              setPriceReason('');
            }}
            className="rounded-lg border border-[#E2E8F0] px-2 py-1 text-xs font-medium hover:bg-slate-100"
          >
            <DollarSign className="mr-0.5 inline h-3 w-3" />
            Audited Price
          </button>
        </div>
      ),
    },
  ];

  return (
    <DashboardSectionShell
      title="Order Management"
      description="Inspect transaction values, resolve disputes, and enforce auditable price governance."
      breadcrumbs={[
        { label: 'Overview', href: '/admin/dashboard' },
        { label: 'Order Management' },
      ]}
    >
      <div className="eco-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search order ID, user, recycler, or product..."
          className="flex-1"
        />
        <FilterDropdown
          value={disputeFilter}
          onChange={setDisputeFilter}
          options={[
            { label: 'All Disputes', value: 'ALL' },
            { label: 'Open Dispute', value: 'Open Dispute' },
            { label: 'Resolved', value: 'Resolved' },
            { label: 'None', value: 'None' },
          ]}
        />
      </div>

      <DataTable columns={columns} data={filtered} keyExtractor={(r) => r.id} />

      <Modal
        isOpen={Boolean(disputeTarget)}
        onClose={() => setDisputeTarget(null)}
        title={`Order Dispute Management — ${disputeTarget?.id ?? ''}`}
        footer={
          <>
            <button type="button" onClick={() => setDisputeTarget(null)} className="eco-btn-outline">
              Close
            </button>
            <button type="submit" form="admin-dispute-form" className="eco-btn-primary">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Mark Dispute Resolved
            </button>
          </>
        }
      >
        <form
          id="admin-dispute-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (disputeTarget && disputeNote.trim()) {
              resolveOrderDispute(disputeTarget.id, disputeNote.trim());
              showToast({ title: `Dispute resolved for ${disputeTarget.id}`, variant: 'success' });
              setDisputeTarget(null);
            }
          }}
          className="space-y-3"
        >
          <FormInput
            label="Resolution Notes"
            required
            value={disputeNote}
            onChange={(e) => setDisputeNote(e.target.value)}
          />
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(priceTarget)}
        onClose={() => setPriceTarget(null)}
        title={`Audited Price Adjustment — ${priceTarget?.id ?? ''}`}
        description="Accepted transaction prices cannot be altered without a mandatory audit log reason."
        footer={
          <>
            <button type="button" onClick={() => setPriceTarget(null)} className="eco-btn-outline">
              Cancel
            </button>
            <button type="submit" form="admin-price-audit-form" className="eco-btn-primary">
              Record Audited Change
            </button>
          </>
        }
      >
        <form
          id="admin-price-audit-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (priceTarget && Number(newPrice) > 0 && priceReason.trim()) {
              adjustOrderPriceAudited(priceTarget.id, Number(newPrice), priceReason.trim());
              showToast({ title: 'Price updated with audit log entry', variant: 'info' });
              setPriceTarget(null);
            }
          }}
          className="space-y-4"
        >
          <FormInput
            label="New Transaction Value (USD)"
            type="number"
            min={1}
            required
            value={newPrice}
            onChange={(e) => setNewPrice(e.target.value)}
          />
          <FormInput
            label="Mandatory Audit Reason"
            required
            placeholder="e.g. Mutual dispute settlement agreement #CMP-302"
            value={priceReason}
            onChange={(e) => setPriceReason(e.target.value)}
          />
        </form>
      </Modal>
    </DashboardSectionShell>
  );
};

export const AdminPickupsPage: React.FC = () => {
  const {
    pickups,
    collectors,
    assignPickupCollector,
    rescheduleAdminPickup,
    cancelAdminPickup,
  } = useAdminPortal();
  const { showToast } = useToast();

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [assignTarget, setAssignTarget] = useState<AdminManagedPickup | null>(null);
  const [selectedCollector, setSelectedCollector] = useState(collectors[0]?.name ?? 'Devon Brooks');

  const [rescheduleTarget, setRescheduleTarget] = useState<AdminManagedPickup | null>(null);
  const [newDate, setNewDate] = useState('2026-12-10');
  const [newSlot, setNewSlot] = useState('10:00 AM – 12:00 PM');

  const [cancelTarget, setCancelTarget] = useState<AdminManagedPickup | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [evidenceTarget, setEvidenceTarget] = useState<AdminManagedPickup | null>(null);

  const filtered = useMemo(() => {
    return statusFilter === 'ALL' ? pickups : pickups.filter((p) => p.status === statusFilter);
  }, [pickups, statusFilter]);

  const columns: TableColumn<AdminManagedPickup>[] = [
    { key: 'id', header: 'Pickup ID', render: (r) => <span className="font-mono text-xs font-bold">{r.id}</span> },
    { key: 'ord', header: 'Order', render: (r) => <span className="font-mono text-xs">{r.orderId}</span> },
    { key: 'prod', header: 'Product', render: (r) => r.productName },
    { key: 'addr', header: 'Pickup Address', render: (r) => <span className="text-xs">{r.pickupAddress}</span> },
    { key: 'col', header: 'Collector', render: (r) => r.assignedCollector },
    { key: 'sched', header: 'Schedule', render: (r) => `${formatDate(r.scheduledDate)} • ${r.timeSlot}` },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Actions',
      render: (r) => (
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setEvidenceTarget(r)}
            className="rounded-lg border border-[#E2E8F0] p-1.5 text-[#64748B]"
            aria-label="View evidence"
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setAssignTarget(r)}
            className="rounded-lg border border-[#E2E8F0] px-2 py-1 text-xs hover:bg-[#F0FDF4]"
          >
            <UserCheck className="mr-1 inline h-3 w-3" />
            Assign
          </button>
          <button
            type="button"
            onClick={() => {
              setRescheduleTarget(r);
              setNewDate(r.scheduledDate);
              setNewSlot(r.timeSlot);
            }}
            className="rounded-lg border border-[#E2E8F0] px-2 py-1 text-xs hover:bg-[#F0FDF4]"
          >
            <CalendarClock className="mr-1 inline h-3 w-3" />
            Reschedule
          </button>
          {r.status !== 'Cancelled' && (
            <button
              type="button"
              onClick={() => setCancelTarget(r)}
              className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-xs font-semibold text-rose-700"
            >
              <XCircle className="mr-1 inline h-3 w-3" />
              Cancel
            </button>
          )}
        </div>
      ),
    },
  ];

  const failedCount = pickups.filter((p) => p.status === 'Failed').length;

  return (
    <DashboardSectionShell
      title="Pickup Management"
      description="Assign collectors, reschedule windows, track failed pickups, and inspect collection evidence."
      breadcrumbs={[
        { label: 'Overview', href: '/admin/dashboard' },
        { label: 'Pickup Management' },
      ]}
      actions={
        <div className="flex items-center gap-2">
          {failedCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700">
              <AlertTriangle className="h-3.5 w-3.5" />
              {failedCount} Failed Pickup
            </span>
          )}
          <FilterDropdown
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { label: 'All Pickups', value: 'ALL' },
              { label: 'Scheduled', value: 'Scheduled' },
              { label: 'Collected', value: 'Collected' },
              { label: 'Failed', value: 'Failed' },
              { label: 'Rescheduled', value: 'Rescheduled' },
              { label: 'Cancelled', value: 'Cancelled' },
            ]}
          />
        </div>
      }
    >
      <DataTable columns={columns} data={filtered} keyExtractor={(r) => r.id} />

      <Modal
        isOpen={Boolean(evidenceTarget)}
        onClose={() => setEvidenceTarget(null)}
        title={`Pickup Evidence — ${evidenceTarget?.id ?? ''}`}
      >
        {evidenceTarget && (
          <div className="space-y-2 text-xs">
            <p><strong>Address:</strong> {evidenceTarget.pickupAddress}</p>
            <p><strong>Collector:</strong> {evidenceTarget.assignedCollector}</p>
            <p><strong>Evidence Log:</strong> {evidenceTarget.evidenceSummary}</p>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
        title={`Assign Collector — ${assignTarget?.id ?? ''}`}
        footer={
          <>
            <button type="button" onClick={() => setAssignTarget(null)} className="eco-btn-outline">
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (assignTarget) {
                  assignPickupCollector(assignTarget.id, selectedCollector);
                  showToast({ title: 'Collector assigned & logged', variant: 'success' });
                }
                setAssignTarget(null);
              }}
              className="eco-btn-primary"
            >
              Assign Collector
            </button>
          </>
        }
      >
        <SelectInput
          label="Collection Partner"
          value={selectedCollector}
          onChange={(e) => setSelectedCollector(e.target.value)}
          options={collectors.map((c) => ({ label: c.name, value: c.name }))}
        />
      </Modal>

      <Modal
        isOpen={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title={`Reschedule Pickup — ${rescheduleTarget?.id ?? ''}`}
        footer={
          <>
            <button type="button" onClick={() => setRescheduleTarget(null)} className="eco-btn-outline">
              Cancel
            </button>
            <button type="submit" form="admin-resched-form" className="eco-btn-primary">
              Confirm Reschedule
            </button>
          </>
        }
      >
        <form
          id="admin-resched-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (rescheduleTarget) {
              rescheduleAdminPickup(rescheduleTarget.id, newDate, newSlot);
              showToast({ title: 'Pickup rescheduled & logged', variant: 'success' });
            }
            setRescheduleTarget(null);
          }}
          className="space-y-4"
        >
          <FormInput label="Date" type="date" required value={newDate} onChange={(e) => setNewDate(e.target.value)} />
          <FormInput label="Time Slot" required value={newSlot} onChange={(e) => setNewSlot(e.target.value)} />
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title={`Cancel Pickup — ${cancelTarget?.id ?? ''}`}
        footer={
          <>
            <button type="button" onClick={() => setCancelTarget(null)} className="eco-btn-outline">
              Keep Pickup
            </button>
            <button
              type="submit"
              form="admin-cancel-pkp-form"
              className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
            >
              Confirm Cancellation
            </button>
          </>
        }
      >
        <form
          id="admin-cancel-pkp-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (cancelTarget && cancelReason.trim()) {
              cancelAdminPickup(cancelTarget.id, cancelReason.trim());
              showToast({ title: 'Pickup cancelled & logged', variant: 'warning' });
              setCancelReason('');
              setCancelTarget(null);
            }
          }}
        >
          <FormInput
            label="Cancellation Reason"
            required
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
          />
        </form>
      </Modal>
    </DashboardSectionShell>
  );
};
