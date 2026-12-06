import React, { useEffect, useState } from 'react';
import { Camera, CheckCircle2, ShieldAlert } from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import { FormInput } from '../../components/forms/FormInput';
import { SelectInput } from '../../components/forms/SelectInput';
import { useCollectorPortal } from '../../contexts/CollectorPortalContext';
import { useToast } from '../../hooks/useToast';
import { CollectorAssignment, CollectorVerificationRecord } from '../../types';
import { cn } from '../../utils/cn';

interface PickupVerificationModalProps {
  assignment: CollectorAssignment | null;
  onClose: () => void;
}

const OUTCOMES: CollectorVerificationRecord['outcome'][] = [
  'Pickup completed',
  'Customer unavailable',
  'Product unavailable',
  'Pickup failed',
];

export const PickupVerificationModal: React.FC<PickupVerificationModalProps> = ({
  assignment,
  onClose,
}) => {
  const { submitPickupVerification } = useCollectorPortal();
  const { showToast } = useToast();

  const [orderIdConfirmed, setOrderIdConfirmed] = useState(false);
  const [capturedImageUrl, setCapturedImageUrl] = useState<string | undefined>(undefined);
  const [confirmedQuantity, setConfirmedQuantity] = useState('1');
  const [pickupCondition, setPickupCondition] =
    useState<CollectorVerificationRecord['pickupCondition']>('Intact / As Listed');
  const [collectionNotes, setCollectionNotes] = useState('');
  const [customerConfirmationName, setCustomerConfirmationName] = useState('');
  const [outcome, setOutcome] =
    useState<CollectorVerificationRecord['outcome']>('Pickup completed');
  const [failureReason, setFailureReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!assignment) return;
    setOrderIdConfirmed(false);
    setCapturedImageUrl(undefined);
    setConfirmedQuantity(String(assignment.quantity));
    setPickupCondition('Intact / As Listed');
    setCollectionNotes('');
    setCustomerConfirmationName(assignment.customerName);
    setOutcome('Pickup completed');
    setFailureReason('');
    setError(null);
  }, [assignment]);

  if (!assignment) return null;

  const isFailureOutcome = outcome !== 'Pickup completed';

  const handleCaptureImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCapturedImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isFailureOutcome && !failureReason.trim()) {
      setError(`Please provide an explanation for "${outcome}".`);
      return;
    }

    if (!isFailureOutcome) {
      if (!orderIdConfirmed) {
        setError(`Please confirm Customer & Order ID (${assignment.orderId}) before completing.`);
        return;
      }
      if (!customerConfirmationName.trim()) {
        setError('Customer confirmation name / sign-off is required.');
        return;
      }
    }

    submitPickupVerification({
      assignmentId: assignment.id,
      orderIdConfirmed,
      capturedImageUrl,
      confirmedQuantity: Math.max(0, Number(confirmedQuantity) || 0),
      pickupCondition,
      collectionNotes: collectionNotes.trim() || 'Verified on site.',
      customerConfirmationName: customerConfirmationName.trim() || 'N/A',
      outcome,
      failureReason: isFailureOutcome ? failureReason.trim() : undefined,
    });

    showToast({
      title: outcome,
      description: `${assignment.id} (${assignment.orderId}) updated.`,
      variant: outcome === 'Pickup completed' ? 'success' : 'warning',
    });
    onClose();
  };

  return (
    <Modal
      isOpen={Boolean(assignment)}
      onClose={onClose}
      title={`Pickup Verification — ${assignment.id}`}
      description={`Order ${assignment.orderId} • ${assignment.productName}`}
      size="lg"
      footer={
        <div className="flex w-full flex-col gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="eco-btn-outline min-h-[44px] w-full sm:w-auto"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="pickup-verification-form"
            className={cn(
              'min-h-[44px] w-full rounded-lg px-5 py-2.5 text-sm font-semibold text-white sm:w-auto',
              isFailureOutcome
                ? 'bg-amber-600 hover:bg-amber-700'
                : 'bg-[#14532D] hover:bg-[#166534]'
            )}
          >
            Submit Verification
          </button>
        </div>
      }
    >
      <form
        id="pickup-verification-form"
        onSubmit={handleSubmit}
        className="max-h-[68vh] space-y-4 overflow-y-auto pr-1"
      >
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        {/* Confirm Customer / Order ID */}
        <label className="flex min-h-[48px] cursor-pointer items-center gap-3 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-3.5">
          <input
            type="checkbox"
            checked={orderIdConfirmed}
            onChange={(e) => setOrderIdConfirmed(e.target.checked)}
            className="h-5 w-5 accent-[#14532D]"
          />
          <div className="text-xs">
            <p className="font-bold text-[#14532D]">
              Confirm Customer &amp; Order ID: {assignment.orderId}
            </p>
            <p className="text-[#64748B]">Customer: {assignment.customerName}</p>
          </div>
        </label>

        {/* Outcome Buttons (Touch-Friendly) */}
        <div className="space-y-2">
          <span className="block text-sm font-semibold text-[#1E293B]">Pickup Outcome</span>
          <div className="grid grid-cols-2 gap-2">
            {OUTCOMES.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setOutcome(opt)}
                className={cn(
                  'min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold transition-colors',
                  outcome === opt
                    ? opt === 'Pickup completed'
                      ? 'border-[#14532D] bg-[#14532D] text-white'
                      : 'border-amber-600 bg-amber-600 text-white'
                    : 'border-[#E2E8F0] bg-white text-[#1E293B] hover:border-[#16A34A]'
                )}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        {isFailureOutcome ? (
          <div className="space-y-1.5 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <label
              htmlFor="fail-reason"
              className="flex items-center gap-1.5 text-xs font-bold text-amber-900"
            >
              <ShieldAlert className="h-4 w-4 text-amber-600" />
              Required Explanation for &ldquo;{outcome}&rdquo; *
            </label>
            <textarea
              id="fail-reason"
              rows={3}
              required
              placeholder="Explain what happened at the pickup location (attempts made, call status, discrepancy)..."
              value={failureReason}
              onChange={(e) => setFailureReason(e.target.value)}
              className="w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm text-[#1E293B] focus:border-amber-500 focus:outline-none"
            />
          </div>
        ) : (
          <>
            {/* Capture Product Image */}
            <div className="space-y-2">
              <span className="block text-sm font-medium text-[#1E293B]">
                Capture Product Photo
              </span>
              <label className="flex min-h-[52px] cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-xs font-semibold text-[#14532D] hover:border-[#16A34A] hover:bg-[#F0FDF4]">
                <Camera className="h-5 w-5 text-[#16A34A]" />
                {capturedImageUrl ? 'Retake / Replace Photo' : 'Capture or Upload Product Photo'}
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleCaptureImage}
                  className="hidden"
                />
              </label>
              {capturedImageUrl && (
                <img
                  src={capturedImageUrl}
                  alt="Captured pickup item"
                  className="h-32 w-full rounded-xl border border-[#E2E8F0] object-cover"
                />
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <FormInput
                label="Confirmed Quantity"
                type="number"
                min={1}
                value={confirmedQuantity}
                onChange={(e) => setConfirmedQuantity(e.target.value)}
                className="min-h-[44px]"
              />
              <SelectInput
                label="Pickup Condition"
                value={pickupCondition}
                onChange={(e) =>
                  setPickupCondition(
                    e.target.value as CollectorVerificationRecord['pickupCondition']
                  )
                }
                options={[
                  { label: 'Intact / As Listed', value: 'Intact / As Listed' },
                  { label: 'Minor Wear', value: 'Minor Wear' },
                  { label: 'Damaged', value: 'Damaged' },
                  { label: 'Battery Swollen / Hazard', value: 'Battery Swollen / Hazard' },
                ]}
                className="min-h-[44px]"
              />
            </div>

            <FormInput
              label="Customer Confirmation / Sign-off Name"
              required
              placeholder="Customer full name"
              value={customerConfirmationName}
              onChange={(e) => setCustomerConfirmationName(e.target.value)}
              className="min-h-[44px]"
            />
          </>
        )}

        <div className="space-y-1.5">
          <label htmlFor="col-notes" className="block text-sm font-medium text-[#1E293B]">
            Collection Notes
          </label>
          <textarea
            id="col-notes"
            rows={2}
            placeholder="Sealed crate tag, gate access notes, weight observation..."
            value={collectionNotes}
            onChange={(e) => setCollectionNotes(e.target.value)}
            className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#16A34A] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 text-xs text-[#64748B]">
          <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
          <span>Updates assignment status and notifies the recycler immediately.</span>
        </div>
      </form>
    </Modal>
  );
};
