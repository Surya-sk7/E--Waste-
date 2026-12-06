import React, { useState } from 'react';
import { CalendarClock, CheckCircle2, MapPin, PackageCheck, Phone, UserCheck, XCircle } from 'lucide-react';
import { DashboardSectionShell } from '../../components/common/DashboardSectionShell';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FormInput } from '../../components/forms/FormInput';
import { SelectInput } from '../../components/forms/SelectInput';
import { useRecyclerPortal } from '../../contexts/RecyclerPortalContext';
import { useToast } from '../../hooks/useToast';
import { RecyclerPickupItem } from '../../types';
import { formatDate } from '../../utils/formatters';

const COLLECTOR_PARTNERS = [
  { label: 'Devon Brooks (EcoHaul Fleet)', value: 'Devon Brooks (EcoHaul Fleet)' },
  { label: 'MetroGreen EV Couriers', value: 'MetroGreen EV Couriers' },
  { label: 'Pacific Zero-Emission Logistics', value: 'Pacific Zero-Emission Logistics' },
];

const TIME_SLOTS = [
  { label: '09:00 AM – 11:00 AM', value: '09:00 AM – 11:00 AM' },
  { label: '10:00 AM – 12:00 PM', value: '10:00 AM – 12:00 PM' },
  { label: '01:00 PM – 03:00 PM', value: '01:00 PM – 03:00 PM' },
  { label: '03:00 PM – 05:00 PM', value: '03:00 PM – 05:00 PM' },
];

export const RecyclerPickupsPage: React.FC = () => {
  const {
    pickups,
    confirmPickup,
    assignCollector,
    reschedulePickup,
    cancelPickupWithReason,
    markPickupCollected,
  } = useRecyclerPortal();
  const { showToast } = useToast();

  const [assignTarget, setAssignTarget] = useState<RecyclerPickupItem | null>(null);
  const [selectedCollector, setSelectedCollector] = useState(COLLECTOR_PARTNERS[0].value);

  const [rescheduleTarget, setRescheduleTarget] = useState<RecyclerPickupItem | null>(null);
  const [newDate, setNewDate] = useState('2026-12-10');
  const [newSlot, setNewSlot] = useState(TIME_SLOTS[0].value);

  const [cancelTarget, setCancelTarget] = useState<RecyclerPickupItem | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  return (
    <DashboardSectionShell
      title="Pickup Management"
      description="Confirm collection schedules, assign fleet partners, reschedule, or mark items collected."
      breadcrumbs={[
        { label: 'Overview', href: '/recycler/dashboard' },
        { label: 'Pickup Management' },
      ]}
    >
      <div className="space-y-4">
        {pickups.map((pkp) => {
          const isTerminal = pkp.status === 'Collected' || pkp.status === 'Cancelled';
          return (
            <div key={pkp.id} className="eco-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="font-mono text-xs font-bold text-[#16A34A]">
                    {pkp.id} &bull; Order {pkp.orderId}
                  </span>
                  <h3 className="mt-1 text-base font-bold text-[#1E293B]">{pkp.productName}</h3>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    Assigned Collector: <strong>{pkp.assignedCollector}</strong>
                  </p>
                </div>
                <StatusBadge status={pkp.status} />
              </div>

              <div className="mt-4 grid gap-2 rounded-xl bg-[#F8FAFC] p-3.5 text-xs sm:grid-cols-3">
                <p className="flex items-center gap-1.5 text-[#1E293B]">
                  <CalendarClock className="h-3.5 w-3.5 text-[#16A34A]" />
                  {formatDate(pkp.scheduledDate)} &bull; {pkp.timeSlot}
                </p>
                <p className="flex items-center gap-1.5 text-[#64748B]">
                  <Phone className="h-3.5 w-3.5 text-[#16A34A]" />
                  {pkp.customerName} ({pkp.customerContact})
                </p>
                <p className="flex items-center gap-1.5 text-[#64748B]">
                  <MapPin className="h-3.5 w-3.5 text-[#16A34A]" />
                  {pkp.pickupLocation}
                </p>
              </div>

              {pkp.cancelReason && (
                <p className="mt-2.5 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  <strong>Cancellation Reason:</strong> {pkp.cancelReason}
                </p>
              )}

              {!isTerminal && (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-[#E2E8F0] pt-4">
                  {pkp.status === 'Pending Confirmation' && (
                    <button
                      type="button"
                      onClick={() => {
                        confirmPickup(pkp.id);
                        showToast({ title: `Pickup ${pkp.id} confirmed`, variant: 'success' });
                      }}
                      className="eco-btn-primary py-1.5 text-xs"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Confirm Pickup
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setAssignTarget(pkp)}
                    className="eco-btn-outline py-1.5 text-xs"
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    Assign Collection Partner
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setRescheduleTarget(pkp);
                      setNewDate(pkp.scheduledDate);
                      setNewSlot(pkp.timeSlot);
                    }}
                    className="eco-btn-outline py-1.5 text-xs"
                  >
                    <CalendarClock className="h-3.5 w-3.5" />
                    Reschedule
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      markPickupCollected(pkp.id);
                      showToast({
                        title: `Marked Collected — Ready for Inspection`,
                        description: `${pkp.orderId} moved to Processing Management queue.`,
                        variant: 'success',
                      });
                    }}
                    className="eco-btn-secondary py-1.5 text-xs"
                  >
                    <PackageCheck className="h-3.5 w-3.5" />
                    Mark Collected
                  </button>

                  <button
                    type="button"
                    onClick={() => setCancelTarget(pkp)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Cancel
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Assign Collector Modal */}
      <Modal
        isOpen={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
        title={`Assign Collection Partner (${assignTarget?.id ?? ''})`}
        footer={
          <>
            <button type="button" onClick={() => setAssignTarget(null)} className="eco-btn-outline">
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (assignTarget) {
                  assignCollector(assignTarget.id, selectedCollector);
                  showToast({
                    title: 'Collector assigned',
                    description: `${selectedCollector} assigned to ${assignTarget.id}.`,
                    variant: 'success',
                  });
                }
                setAssignTarget(null);
              }}
              className="eco-btn-primary"
            >
              Assign Partner
            </button>
          </>
        }
      >
        <SelectInput
          label="Collection Partner"
          value={selectedCollector}
          onChange={(e) => setSelectedCollector(e.target.value)}
          options={COLLECTOR_PARTNERS}
        />
      </Modal>

      {/* Reschedule Modal */}
      <Modal
        isOpen={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title={`Reschedule Pickup (${rescheduleTarget?.id ?? ''})`}
        footer={
          <>
            <button
              type="button"
              onClick={() => setRescheduleTarget(null)}
              className="eco-btn-outline"
            >
              Cancel
            </button>
            <button type="submit" form="rec-reschedule-form" className="eco-btn-primary">
              Save Schedule
            </button>
          </>
        }
      >
        <form
          id="rec-reschedule-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (rescheduleTarget) {
              reschedulePickup(rescheduleTarget.id, newDate, newSlot);
              showToast({ title: 'Pickup rescheduled', variant: 'success' });
            }
            setRescheduleTarget(null);
          }}
          className="space-y-4"
        >
          <FormInput
            label="New Pickup Date"
            type="date"
            required
            value={newDate}
            onChange={(e) => setNewDate(e.target.value)}
          />
          <SelectInput
            label="New Time Slot"
            value={newSlot}
            onChange={(e) => setNewSlot(e.target.value)}
            options={TIME_SLOTS}
          />
        </form>
      </Modal>

      {/* Cancel with Reason Modal */}
      <Modal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title={`Cancel Pickup (${cancelTarget?.id ?? ''})`}
        description="Please provide a cancellation reason for audit logging."
        footer={
          <>
            <button type="button" onClick={() => setCancelTarget(null)} className="eco-btn-outline">
              Keep Pickup
            </button>
            <button
              type="submit"
              form="rec-cancel-form"
              className="inline-flex items-center justify-center rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
            >
              Confirm Cancellation
            </button>
          </>
        }
      >
        <form
          id="rec-cancel-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (cancelTarget && cancelReason.trim()) {
              cancelPickupWithReason(cancelTarget.id, cancelReason.trim());
              showToast({ title: 'Pickup cancelled', variant: 'warning' });
              setCancelReason('');
              setCancelTarget(null);
            }
          }}
          className="space-y-3"
        >
          <FormInput
            label="Cancellation Reason"
            required
            placeholder="e.g. Seller requested reschedule / hazardous battery leak"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
          />
        </form>
      </Modal>
    </DashboardSectionShell>
  );
};
