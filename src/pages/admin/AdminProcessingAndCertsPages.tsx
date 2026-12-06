import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Eye, FileCheck2, Info, XCircle } from 'lucide-react';
import { DashboardSectionShell } from '../../components/common/DashboardSectionShell';
import { DataTable, TableColumn } from '../../components/common/DataTable';
import { FilterDropdown } from '../../components/common/FilterDropdown';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FormInput } from '../../components/forms/FormInput';
import { SelectInput } from '../../components/forms/SelectInput';
import { useAdminPortal } from '../../contexts/AdminPortalContext';
import { useToast } from '../../hooks/useToast';
import {
  AdminManagedCertificate,
  AdminProcessingRecord,
  AdminProcessingStage,
} from '../../types';
import { formatDate } from '../../utils/formatters';

const PROCESSING_STAGES: AdminProcessingStage[] = [
  'Reusable',
  'Under refurbishment',
  'Refurbished',
  'Awaiting recycling',
  'Sent for recycling',
  'Recycling confirmed',
];

export const AdminProcessingPage: React.FC = () => {
  const { processingRecords, updateProcessingClassification } = useAdminPortal();
  const { showToast } = useToast();

  const [stageFilter, setStageFilter] = useState('ALL');
  const [reviewTarget, setReviewTarget] = useState<AdminProcessingRecord | null>(null);
  const [nextStage, setNextStage] = useState<AdminProcessingStage>('Reusable');
  const [auditNote, setAuditNote] = useState('');

  const filtered = useMemo(() => {
    return stageFilter === 'ALL'
      ? processingRecords
      : processingRecords.filter((p) => p.classification === stageFilter);
  }, [processingRecords, stageFilter]);

  const columns: TableColumn<AdminProcessingRecord>[] = [
    { key: 'id', header: 'Record ID', render: (r) => <span className="font-mono text-xs font-bold">{r.id}</span> },
    { key: 'ord', header: 'Order', render: (r) => <span className="font-mono text-xs">{r.orderId}</span> },
    { key: 'prod', header: 'Product', render: (r) => r.productName },
    { key: 'rec', header: 'Recycler', render: (r) => r.recyclerName },
    { key: 'wt', header: 'Weight', render: (r) => `${r.weightKg} kg` },
    { key: 'cls', header: 'Classification', render: (r) => <StatusBadge status={r.classification} /> },
    {
      key: 'ev',
      header: 'Evidence',
      render: (r) => (
        <span className="inline-flex items-center gap-1 text-xs text-[#14532D]">
          <FileCheck2 className="h-3.5 w-3.5 text-[#16A34A]" />
          {r.evidenceFiles.length} file(s)
        </span>
      ),
    },
    {
      key: 'act',
      header: 'Review',
      render: (r) => (
        <button
          type="button"
          onClick={() => {
            setReviewTarget(r);
            setNextStage(r.classification);
            setAuditNote(r.auditNotes);
          }}
          className="eco-btn-outline py-1 text-xs"
        >
          <Eye className="h-3.5 w-3.5" />
          Audit Evidence
        </button>
      ),
    },
  ];

  return (
    <DashboardSectionShell
      title="Processing Records"
      description="Audit product classifications across reuse, refurbishment, and recycling streams."
      breadcrumbs={[
        { label: 'Overview', href: '/admin/dashboard' },
        { label: 'Processing Records' },
      ]}
      actions={
        <FilterDropdown
          value={stageFilter}
          onChange={setStageFilter}
          options={[
            { label: 'All Classifications', value: 'ALL' },
            ...PROCESSING_STAGES.map((s) => ({ label: s, value: s })),
          ]}
        />
      }
    >
      <DataTable columns={columns} data={filtered} keyExtractor={(r) => r.id} />

      <Modal
        isOpen={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title={`Audit Processing Record ${reviewTarget?.id ?? ''}`}
        description={reviewTarget ? `${reviewTarget.orderId} • ${reviewTarget.productName}` : ''}
        footer={
          <>
            <button type="button" onClick={() => setReviewTarget(null)} className="eco-btn-outline">
              Cancel
            </button>
            <button type="submit" form="admin-proc-audit-form" className="eco-btn-primary">
              Save Audit Update
            </button>
          </>
        }
      >
        {reviewTarget && (
          <form
            id="admin-proc-audit-form"
            onSubmit={(e) => {
              e.preventDefault();
              updateProcessingClassification(reviewTarget.id, nextStage, auditNote);
              showToast({ title: 'Processing audit updated & logged', variant: 'success' });
              setReviewTarget(null);
            }}
            className="space-y-4"
          >
            <div className="rounded-xl bg-[#F8FAFC] p-3 text-xs">
              <p className="font-semibold text-[#1E293B]">Evidence Files:</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {reviewTarget.evidenceFiles.map((f) => (
                  <span key={f} className="rounded border border-[#E2E8F0] bg-white px-2 py-0.5">
                    {f}
                  </span>
                ))}
              </div>
            </div>
            <SelectInput
              label="Verified Classification"
              value={nextStage}
              onChange={(e) => setNextStage(e.target.value as AdminProcessingStage)}
              options={PROCESSING_STAGES.map((s) => ({ label: s, value: s }))}
            />
            <FormInput
              label="Audit Notes"
              required
              value={auditNote}
              onChange={(e) => setAuditNote(e.target.value)}
            />
          </form>
        )}
      </Modal>
    </DashboardSectionShell>
  );
};

export const AdminCertificatesPage: React.FC = () => {
  const { certificates, verifyCertificateOrder, revokeCertificate } = useAdminPortal();
  const { showToast } = useToast();

  const [viewTarget, setViewTarget] = useState<AdminManagedCertificate | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<AdminManagedCertificate | null>(null);
  const [revokeReason, setRevokeReason] = useState('');

  const columns: TableColumn<AdminManagedCertificate>[] = [
    {
      key: 'id',
      header: 'Acknowledgement ID',
      render: (r) => (
        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#14532D]">
          <Award className="h-4 w-4 text-[#16A34A]" />
          {r.id}
        </span>
      ),
    },
    { key: 'ord', header: 'Order ID', render: (r) => <span className="font-mono text-xs">{r.orderId}</span> },
    { key: 'prod', header: 'Product', render: (r) => r.productName },
    { key: 'rec', header: 'Recycler', render: (r) => r.recyclerName },
    { key: 'date', header: 'Issued', render: (r) => formatDate(r.issuedDate) },
    {
      key: 'ordVer',
      header: 'Order Verified',
      render: (r) => <StatusBadge status={r.orderVerified ? 'Verified' : 'Pending'} />,
    },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Actions',
      render: (r) => (
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setViewTarget(r)}
            className="rounded-lg border border-[#E2E8F0] px-2 py-1 text-xs"
          >
            View
          </button>
          {!r.orderVerified && r.status === 'Active' && (
            <button
              type="button"
              onClick={() => {
                verifyCertificateOrder(r.id);
                showToast({ title: `Order ${r.orderId} verified for ${r.id}`, variant: 'success' });
              }}
              className="rounded-lg bg-[#14532D] px-2 py-1 text-xs font-semibold text-white"
            >
              <CheckCircle2 className="mr-1 inline h-3 w-3" />
              Verify Order
            </button>
          )}
          {r.status === 'Active' && (
            <button
              type="button"
              onClick={() => setRevokeTarget(r)}
              className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-xs font-semibold text-rose-700"
            >
              <XCircle className="mr-1 inline h-3 w-3" />
              Revoke
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <DashboardSectionShell
      title="Certificate & Acknowledgement Management"
      description="Inspect platform acknowledgements, verify associated orders, or revoke invalid records."
      breadcrumbs={[
        { label: 'Overview', href: '/admin/dashboard' },
        { label: 'Certificates' },
      ]}
    >
      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <p>
          <strong>Compliance Boundary:</strong> EcoExchange AI manages platform-issued processing
          acknowledgements only and does <strong>not</strong> issue official government or CPCB EPR
          certificates.
        </p>
      </div>

      <DataTable columns={columns} data={certificates} keyExtractor={(r) => r.id} />

      <Modal
        isOpen={Boolean(viewTarget)}
        onClose={() => setViewTarget(null)}
        title={`Platform Acknowledgement ${viewTarget?.id ?? ''}`}
        description={`Associated Order: ${viewTarget?.orderId ?? ''}`}
      >
        {viewTarget && (
          <div className="space-y-2 text-xs">
            <p><strong>Product:</strong> {viewTarget.productName}</p>
            <p><strong>Recycler:</strong> {viewTarget.recyclerName}</p>
            <p><strong>Issued Date:</strong> {formatDate(viewTarget.issuedDate)}</p>
            <p><strong>Order Verified:</strong> {viewTarget.orderVerified ? 'Yes' : 'Pending'}</p>
            <p><strong>Status:</strong> {viewTarget.status}</p>
            {viewTarget.revocationReason && (
              <p className="rounded bg-rose-50 p-2 text-rose-800">
                <strong>Revocation Reason:</strong> {viewTarget.revocationReason}
              </p>
            )}
          </div>
        )}
      </Modal>

      <Modal
        isOpen={Boolean(revokeTarget)}
        onClose={() => setRevokeTarget(null)}
        title={`Revoke Acknowledgement ${revokeTarget?.id ?? ''}`}
        description="Provide a mandatory revocation reason recorded in Audit Logs."
        footer={
          <>
            <button type="button" onClick={() => setRevokeTarget(null)} className="eco-btn-outline">
              Cancel
            </button>
            <button
              type="submit"
              form="admin-revoke-cert-form"
              className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
            >
              Confirm Revocation
            </button>
          </>
        }
      >
        <form
          id="admin-revoke-cert-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (revokeTarget && revokeReason.trim()) {
              revokeCertificate(revokeTarget.id, revokeReason.trim());
              showToast({ title: `Acknowledgement ${revokeTarget.id} revoked`, variant: 'warning' });
              setRevokeReason('');
              setRevokeTarget(null);
            }
          }}
        >
          <FormInput
            label="Revocation Reason"
            required
            placeholder="e.g. Incorrect measured weight reported by facility"
            value={revokeReason}
            onChange={(e) => setRevokeReason(e.target.value)}
          />
        </form>
      </Modal>
    </DashboardSectionShell>
  );
};
