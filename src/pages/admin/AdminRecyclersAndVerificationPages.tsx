import React, { useMemo, useState } from 'react';
import { CheckCircle2, Eye, FileCheck2, Info, ShieldAlert, XCircle } from 'lucide-react';
import { ConfirmationDialog } from '../../components/common/ConfirmationDialog';
import { DashboardSectionShell } from '../../components/common/DashboardSectionShell';
import { DataTable, TableColumn } from '../../components/common/DataTable';
import { FilterDropdown } from '../../components/common/FilterDropdown';
import { Modal } from '../../components/common/Modal';
import { SearchBar } from '../../components/common/SearchBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FormInput } from '../../components/forms/FormInput';
import { useAdminPortal } from '../../contexts/AdminPortalContext';
import { useToast } from '../../hooks/useToast';
import { AdminManagedRecycler } from '../../types';

export const AdminRecyclersPage: React.FC = () => {
  const { recyclers, updateRecyclerStatus } = useAdminPortal();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [viewTarget, setViewTarget] = useState<AdminManagedRecycler | null>(null);
  const [approveTarget, setApproveTarget] = useState<AdminManagedRecycler | null>(null);
  const [actionModal, setActionModal] = useState<{
    recycler: AdminManagedRecycler;
    mode: 'Rejected' | 'Expired' | 'RequestDocs';
  } | null>(null);
  const [reasonText, setReasonText] = useState('');

  const filtered = useMemo(() => {
    return recyclers.filter((r) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        r.id.toLowerCase().includes(q) ||
        r.businessName.toLowerCase().includes(q) ||
        r.location.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'ALL' || r.verificationStatus === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [recyclers, search, statusFilter]);

  const columns: TableColumn<AdminManagedRecycler>[] = [
    { key: 'id', header: 'Recycler ID', render: (r) => <span className="font-mono text-xs font-bold">{r.id}</span> },
    { key: 'biz', header: 'Business Name', render: (r) => <span className="font-semibold">{r.businessName}</span> },
    {
      key: 'contact',
      header: 'Contact',
      render: (r) => (
        <div className="text-xs">
          <p className="font-medium">{r.contactName}</p>
          <p className="text-[#64748B]">{r.phone}</p>
        </div>
      ),
    },
    { key: 'loc', header: 'Location', render: (r) => r.location },
    { key: 'reg', header: 'Registration', render: (r) => <StatusBadge status={r.registrationStatus} /> },
    { key: 'ver', header: 'Verification', render: (r) => <StatusBadge status={r.verificationStatus} /> },
    { key: 'cats', header: 'Accepted Categories', render: (r) => <span className="text-xs">{r.acceptedCategories.join(', ')}</span> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setViewTarget(r)}
            className="rounded-lg border border-[#E2E8F0] p-1.5 text-[#64748B] hover:border-[#16A34A]"
            aria-label={`View ${r.businessName}`}
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
          {r.verificationStatus !== 'Verified' && (
            <button
              type="button"
              onClick={() => setApproveTarget(r)}
              className="rounded-lg bg-[#14532D] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#166534]"
            >
              Approve
            </button>
          )}
          <button
            type="button"
            onClick={() => setActionModal({ recycler: r, mode: 'RequestDocs' })}
            className="rounded-lg border border-[#E2E8F0] px-2 py-1 text-xs font-medium text-[#1E293B] hover:bg-[#F0FDF4]"
          >
            Request Docs
          </button>
          <button
            type="button"
            onClick={() => setActionModal({ recycler: r, mode: 'Rejected' })}
            className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
          >
            Reject / Suspend
          </button>
        </div>
      ),
    },
  ];

  return (
    <DashboardSectionShell
      title="Recycler Management"
      description="Manage recycler partners, registration completeness, and compliance standing."
      breadcrumbs={[
        { label: 'Overview', href: '/admin/dashboard' },
        { label: 'Recycler Management' },
      ]}
    >
      <div className="eco-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search recycler ID, business name, or city..."
          className="flex-1"
        />
        <FilterDropdown
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { label: 'All Verification Statuses', value: 'ALL' },
            { label: 'Verified', value: 'Verified' },
            { label: 'Under review', value: 'Under review' },
            { label: 'Rejected', value: 'Rejected' },
            { label: 'Expired', value: 'Expired' },
          ]}
        />
      </div>

      <DataTable columns={columns} data={filtered} keyExtractor={(r) => r.id} />

      <Modal
        isOpen={Boolean(viewTarget)}
        onClose={() => setViewTarget(null)}
        title={viewTarget?.businessName ?? 'Recycler Details'}
        description={viewTarget ? `${viewTarget.id} • ${viewTarget.location}` : ''}
      >
        {viewTarget && (
          <div className="space-y-3 text-xs">
            <p><strong>Email:</strong> {viewTarget.email}</p>
            <p><strong>Registration No.:</strong> {viewTarget.registrationNumber}</p>
            <p><strong>Applicable CPCB No.:</strong> {viewTarget.cpcbNumber}</p>
            <p><strong>Accepted Categories:</strong> {viewTarget.acceptedCategories.join(', ')}</p>
            <p><strong>Monthly Volume:</strong> {viewTarget.monthlyVolumeKg} kg</p>
          </div>
        )}
      </Modal>

      <ConfirmationDialog
        isOpen={Boolean(approveTarget)}
        onClose={() => setApproveTarget(null)}
        onConfirm={() => {
          if (approveTarget) {
            updateRecyclerStatus(approveTarget.id, 'Verified');
            showToast({ title: `${approveTarget.businessName} approved`, variant: 'success' });
          }
        }}
        title="Approve Recycler Partner"
        message={`Approve ${approveTarget?.businessName} as a Verified Recycler on EcoExchange AI?`}
        confirmLabel="Approve Recycler"
      />

      <Modal
        isOpen={Boolean(actionModal)}
        onClose={() => setActionModal(null)}
        title={
          actionModal?.mode === 'RequestDocs'
            ? `Request Additional Documents — ${actionModal.recycler.businessName}`
            : `Reject / Suspend — ${actionModal?.recycler.businessName ?? ''}`
        }
        footer={
          <>
            <button type="button" onClick={() => setActionModal(null)} className="eco-btn-outline">
              Cancel
            </button>
            <button type="submit" form="admin-rec-reason-form" className="eco-btn-primary">
              Submit &amp; Log Action
            </button>
          </>
        }
      >
        <form
          id="admin-rec-reason-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!actionModal || !reasonText.trim()) return;
            const nextStatus =
              actionModal.mode === 'RequestDocs' ? 'Under review' : actionModal.mode;
            updateRecyclerStatus(actionModal.recycler.id, nextStatus, reasonText.trim());
            showToast({ title: 'Recycler status updated & logged', variant: 'info' });
            setReasonText('');
            setActionModal(null);
          }}
        >
          <FormInput
            label="Required Reason / Document Request Note"
            required
            placeholder="Specify missing permits or compliance reason..."
            value={reasonText}
            onChange={(e) => setReasonText(e.target.value)}
          />
        </form>
      </Modal>
    </DashboardSectionShell>
  );
};

export const AdminVerificationPage: React.FC = () => {
  const { recyclers, updateRecyclerStatus } = useAdminPortal();
  const { showToast } = useToast();

  const [selectedDocPreview, setSelectedDocPreview] = useState<{
    biz: string;
    fileName: string;
    docType: string;
  } | null>(null);
  const [expiryDates, setExpiryDates] = useState<Record<string, string>>({});
  const [rejectionNotes, setRejectionNotes] = useState<Record<string, string>>({});
  const [confirmApprove, setConfirmApprove] = useState<AdminManagedRecycler | null>(null);

  return (
    <DashboardSectionShell
      title="Recycler Verification Queue"
      description="Audit submitted business registrations, environmental permits, and expiry reminders."
      breadcrumbs={[
        { label: 'Overview', href: '/admin/dashboard' },
        { label: 'Recycler Verification' },
      ]}
    >
      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <p>
          <strong>Manual Verification Policy:</strong> Recyclers are never approved automatically.
          Inspect business details and registration documents before approving or recording a
          rejection reason.
        </p>
      </div>

      <div className="space-y-5">
        {recyclers.map((rec) => (
          <div key={rec.id} className="eco-card p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-4">
              <div>
                <span className="font-mono text-xs font-bold text-[#16A34A]">{rec.id}</span>
                <h3 className="mt-0.5 text-lg font-bold text-[#1E293B]">{rec.businessName}</h3>
                <p className="text-xs text-[#64748B]">
                  {rec.location} &bull; Reg: {rec.registrationNumber} &bull; CPCB: {rec.cpcbNumber}
                </p>
              </div>
              <StatusBadge status={rec.verificationStatus} />
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-12">
              <div className="space-y-2 lg:col-span-6">
                <p className="text-xs font-semibold uppercase text-[#64748B]">
                  Submitted Documents
                </p>
                {rec.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <FileCheck2 className="h-4 w-4 text-[#16A34A]" />
                      <div>
                        <p className="font-semibold text-[#1E293B]">{doc.docType}</p>
                        <p className="text-[#64748B]">
                          {doc.fileName} &bull; {doc.uploadedAt}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedDocPreview({
                          biz: rec.businessName,
                          fileName: doc.fileName,
                          docType: doc.docType,
                        })
                      }
                      className="eco-btn-outline py-1 text-[11px]"
                    >
                      View Doc
                    </button>
                  </div>
                ))}
              </div>

              <div className="space-y-3 lg:col-span-6">
                <div className="grid gap-3 sm:grid-cols-2">
                  <FormInput
                    label="Permit Expiry / Reminder Date"
                    type="date"
                    value={expiryDates[rec.id] ?? rec.expiryDate ?? '2027-12-01'}
                    onChange={(e) =>
                      setExpiryDates((prev) => ({ ...prev, [rec.id]: e.target.value }))
                    }
                  />
                  <FormInput
                    label="Rejection / Doc Request Reason"
                    placeholder="Optional note or rejection reason"
                    value={rejectionNotes[rec.id] ?? ''}
                    onChange={(e) =>
                      setRejectionNotes((prev) => ({ ...prev, [rec.id]: e.target.value }))
                    }
                  />
                </div>

                {rec.rejectionReason && (
                  <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-800">
                    <strong>Last Recorded Note:</strong> {rec.rejectionReason}
                  </p>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setConfirmApprove(rec)}
                    className="eco-btn-primary py-2 text-xs"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve Verification
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const note =
                        rejectionNotes[rec.id]?.trim() ||
                        'Please upload updated pollution control consent.';
                      updateRecyclerStatus(
                        rec.id,
                        'Under review',
                        note,
                        expiryDates[rec.id] ?? rec.expiryDate
                      );
                      showToast({
                        title: 'Additional documents requested',
                        variant: 'info',
                      });
                    }}
                    className="eco-btn-outline py-2 text-xs"
                  >
                    Request Additional Docs
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const reason = rejectionNotes[rec.id]?.trim();
                      if (!reason) {
                        showToast({
                          title: 'Rejection reason required',
                          description: 'Enter a rejection reason before rejecting verification.',
                          variant: 'warning',
                        });
                        return;
                      }
                      updateRecyclerStatus(rec.id, 'Rejected', reason);
                      showToast({ title: 'Verification rejected & logged', variant: 'warning' });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject Verification
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Document Preview Modal */}
      <Modal
        isOpen={Boolean(selectedDocPreview)}
        onClose={() => setSelectedDocPreview(null)}
        title={selectedDocPreview?.docType ?? 'Document Preview'}
        description={selectedDocPreview?.biz}
      >
        {selectedDocPreview && (
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 text-center text-xs">
            <ShieldAlert className="mx-auto h-10 w-10 text-[#16A34A]" />
            <p className="mt-3 font-bold text-[#1E293B]">{selectedDocPreview.fileName}</p>
            <p className="mt-1 text-[#64748B]">
              Sample document viewer preview. Verify registration number and expiry before approval.
            </p>
          </div>
        )}
      </Modal>

      {/* Approve Confirmation */}
      <ConfirmationDialog
        isOpen={Boolean(confirmApprove)}
        onClose={() => setConfirmApprove(null)}
        onConfirm={() => {
          if (confirmApprove) {
            updateRecyclerStatus(
              confirmApprove.id,
              'Verified',
              undefined,
              expiryDates[confirmApprove.id] ?? confirmApprove.expiryDate
            );
            showToast({
              title: `${confirmApprove.businessName} verified`,
              description: 'Audit log recorded.',
              variant: 'success',
            });
          }
        }}
        title="Confirm Recycler Verification"
        message={`Grant Verified status to ${confirmApprove?.businessName}?`}
        confirmLabel="Approve Verification"
      />
    </DashboardSectionShell>
  );
};
