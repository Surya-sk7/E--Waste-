import React, { useState } from 'react';
import { CheckCircle2, FileCheck2, Info, Recycle, UploadCloud } from 'lucide-react';
import { ConfirmationDialog } from '../../components/common/ConfirmationDialog';
import { DashboardSectionShell } from '../../components/common/DashboardSectionShell';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FormInput } from '../../components/forms/FormInput';
import { SelectInput } from '../../components/forms/SelectInput';
import { useRecyclerPortal } from '../../contexts/RecyclerPortalContext';
import { useToast } from '../../hooks/useToast';
import {
  ProcessingStream,
  ProcessingSubStage,
  RecyclerProcessingItem,
} from '../../types';

const SUB_STAGES_BY_STREAM: Record<ProcessingStream, ProcessingSubStage[]> = {
  Reusable: ['Working electronics', 'Ready for resale'],
  Refurbishable: ['Repairable electronics', 'Under repair', 'Refurbishment completed'],
  Recyclable: [
    'Non-repairable electronics',
    'Awaiting authorized processing',
    'Sent for recycling',
    'Processing confirmed',
  ],
};

export const RecyclerProcessingPage: React.FC = () => {
  const { processingItems, updateProcessingItem, confirmProcessingComplete } =
    useRecyclerPortal();
  const { showToast } = useToast();

  const [editItem, setEditItem] = useState<RecyclerProcessingItem | null>(null);
  const [stream, setStream] = useState<ProcessingStream>('Refurbishable');
  const [subStage, setSubStage] = useState<ProcessingSubStage>('Under repair');
  const [notes, setNotes] = useState('');
  const [measuredWeightKg, setMeasuredWeightKg] = useState('0');
  const [evidenceFiles, setEvidenceFiles] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<RecyclerProcessingItem | null>(null);

  const openInspectModal = (item: RecyclerProcessingItem) => {
    setEditItem(item);
    setStream(item.stream);
    setSubStage(item.subStage);
    setNotes(item.processingNotes);
    setMeasuredWeightKg(String(item.measuredWeightKg));
    setEvidenceFiles(item.evidenceFiles);
    setFormError(null);
  };

  const handleStreamChange = (nextStream: ProcessingStream) => {
    setStream(nextStream);
    setSubStage(SUB_STAGES_BY_STREAM[nextStream][0]);
  };

  const handleEvidenceSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setEvidenceFiles((prev) => [...prev, ...files.map((f) => f.name)]);
    e.target.value = '';
  };

  const handleSaveInspection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editItem) return;
    if (!notes.trim()) {
      setFormError('Processing notes are required before saving classification.');
      return;
    }
    updateProcessingItem(editItem.id, {
      stream,
      subStage,
      processingNotes: notes.trim(),
      measuredWeightKg: Number(measuredWeightKg) || editItem.measuredWeightKg,
      evidenceFiles,
    });
    showToast({
      title: `Processing record ${editItem.id} updated`,
      description: `Classified under ${stream} → ${subStage}.`,
      variant: 'success',
    });
    setEditItem(null);
  };

  return (
    <DashboardSectionShell
      title="Processing Management"
      description="Inspect collected electronics, classify recovery streams, attach evidence, and confirm completion."
      breadcrumbs={[
        { label: 'Overview', href: '/recycler/dashboard' },
        { label: 'Processing Management' },
      ]}
    >
      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <p>
          <strong>Inspection Protocol:</strong> Products are never automatically declared recycled
          upon collection. Each batch requires physical inspection, processing notes, supporting
          evidence, and explicit confirmation.
        </p>
      </div>

      {/* Stream Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        {(['Reusable', 'Refurbishable', 'Recyclable'] as ProcessingStream[]).map((s) => {
          const items = processingItems.filter((i) => i.stream === s);
          return (
            <div key={s} className="eco-card p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#1E293B]">{s} Stream</h3>
                <span className="rounded-full bg-[#F0FDF4] px-2.5 py-0.5 text-xs font-bold text-[#14532D]">
                  {items.length} batch{items.length === 1 ? '' : 'es'}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-[#64748B]">
                Stages: {SUB_STAGES_BY_STREAM[s].join(' • ')}
              </p>
            </div>
          );
        })}
      </div>

      {/* Processing Queue Items */}
      <div className="space-y-4">
        {processingItems.map((item) => (
          <div key={item.id} className="eco-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="font-mono text-xs font-bold text-[#16A34A]">
                  {item.id} &bull; Order {item.orderId}
                </span>
                <h3 className="mt-1 text-base font-bold text-[#1E293B]">{item.productName}</h3>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  {item.category} &bull; {item.quantity} units &bull; Measured Weight:{' '}
                  <strong>{item.measuredWeightKg} kg</strong>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={item.stream} tone="blue" />
                <StatusBadge status={item.subStage} />
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-[#F8FAFC] p-3.5 text-xs">
              <p className="font-semibold text-[#1E293B]">Processing Notes:</p>
              <p className="mt-1 text-[#64748B]">{item.processingNotes}</p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <span className="font-semibold text-[#1E293B]">Evidence:</span>
                {item.evidenceFiles.length > 0 ? (
                  item.evidenceFiles.map((file) => (
                    <span
                      key={file}
                      className="inline-flex items-center gap-1 rounded border border-[#E2E8F0] bg-white px-2 py-0.5 text-[11px] font-medium text-[#14532D]"
                    >
                      <FileCheck2 className="h-3 w-3 text-[#16A34A]" />
                      {file}
                    </span>
                  ))
                ) : (
                  <span className="text-amber-700">No supporting evidence attached yet</span>
                )}
              </div>
            </div>

            {!item.confirmedCompleted ? (
              <div className="mt-4 flex flex-wrap gap-2 border-t border-[#E2E8F0] pt-4">
                <button
                  type="button"
                  onClick={() => openInspectModal(item)}
                  className="eco-btn-outline py-1.5 text-xs"
                >
                  <Recycle className="h-3.5 w-3.5" />
                  Inspect &amp; Update Stage
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!item.processingNotes.trim() || item.evidenceFiles.length === 0) {
                      showToast({
                        title: 'Notes & evidence required',
                        description:
                          'Please attach supporting evidence and processing notes before confirming completion.',
                        variant: 'warning',
                      });
                      openInspectModal(item);
                      return;
                    }
                    setConfirmTarget(item);
                  }}
                  className="eco-btn-primary py-1.5 text-xs"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Confirm Processing Complete
                </button>
              </div>
            ) : (
              <p className="mt-3 text-xs font-semibold text-[#14532D]">
                ✓ Confirmed completed on {item.completedAt} — Platform acknowledgement generated.
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Inspect & Update Modal */}
      <Modal
        isOpen={Boolean(editItem)}
        onClose={() => setEditItem(null)}
        title={`Inspect & Classify (${editItem?.id ?? ''})`}
        description={editItem?.productName}
        size="lg"
        footer={
          <>
            <button type="button" onClick={() => setEditItem(null)} className="eco-btn-outline">
              Cancel
            </button>
            <button type="submit" form="processing-edit-form" className="eco-btn-primary">
              Save Classification
            </button>
          </>
        }
      >
        <form id="processing-edit-form" onSubmit={handleSaveInspection} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {formError}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <SelectInput
              label="Processing Category"
              value={stream}
              onChange={(e) => handleStreamChange(e.target.value as ProcessingStream)}
              options={[
                { label: 'A. Reusable', value: 'Reusable' },
                { label: 'B. Refurbishable', value: 'Refurbishable' },
                { label: 'C. Recyclable', value: 'Recyclable' },
              ]}
            />
            <SelectInput
              label="Workflow Stage"
              value={subStage}
              onChange={(e) => setSubStage(e.target.value as ProcessingSubStage)}
              options={SUB_STAGES_BY_STREAM[stream].map((s) => ({ label: s, value: s }))}
            />
            <FormInput
              label="Measured Weight (kg)"
              type="number"
              step="0.1"
              min={0.1}
              value={measuredWeightKg}
              onChange={(e) => setMeasuredWeightKg(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="proc-notes" className="block text-sm font-medium text-[#1E293B]">
              Processing Notes <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="proc-notes"
              rows={3}
              required
              placeholder="Document diagnostics, refurbishment actions, or dismantling weights..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#16A34A] focus:outline-none focus:ring-2 focus:ring-[#22C55E]/20"
            />
          </div>

          <div className="space-y-2">
            <span className="block text-sm font-medium text-[#1E293B]">
              Supporting Evidence (Scale Slips, Wipe Logs, Photos)
            </span>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-4 py-4 text-xs font-semibold text-[#14532D] hover:border-[#16A34A] hover:bg-[#F0FDF4]">
              <UploadCloud className="h-4 w-4 text-[#16A34A]" />
              Attach Supporting File(s)
              <input type="file" multiple onChange={handleEvidenceSelect} className="hidden" />
            </label>
            {evidenceFiles.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {evidenceFiles.map((f, idx) => (
                  <span
                    key={`${f}-${idx}`}
                    className="rounded border border-[#E2E8F0] bg-white px-2 py-0.5 text-[11px]"
                  >
                    {f}
                  </span>
                ))}
              </div>
            )}
          </div>
        </form>
      </Modal>

      {/* Confirm Processing Complete */}
      <ConfirmationDialog
        isOpen={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        onConfirm={() => {
          if (confirmTarget) {
            confirmProcessingComplete(confirmTarget.id);
            showToast({
              title: 'Processing confirmed complete',
              description: `Platform acknowledgement issued for ${confirmTarget.orderId}.`,
              variant: 'success',
            });
          }
        }}
        title="Confirm Processing Completion"
        message={
          confirmTarget
            ? `Confirm that ${confirmTarget.productName} (${confirmTarget.orderId}) has completed ${confirmTarget.stream} processing? This will finalize the order and issue a platform acknowledgement.`
            : ''
        }
        confirmLabel="Confirm & Issue Acknowledgement"
      />
    </DashboardSectionShell>
  );
};
