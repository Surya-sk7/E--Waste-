import React, { useState } from 'react';
import { CalendarClock, MapPin, Phone, Truck, XCircle } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { ConfirmationDialog } from '../../components/common/ConfirmationDialog';
import { DashboardSectionShell } from '../../components/common/DashboardSectionShell';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FormInput } from '../../components/forms/FormInput';
import { SelectInput } from '../../components/forms/SelectInput';
import { useUserPortal } from '../../contexts/UserPortalContext';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { UserPickup } from '../../types';
import { formatDate } from '../../utils/formatters';

const TIME_SLOTS = [
  { label: '09:00 AM – 11:00 AM', value: '09:00 AM – 11:00 AM' },
  { label: '10:00 AM – 12:00 PM', value: '10:00 AM – 12:00 PM' },
  { label: '01:00 PM – 03:00 PM', value: '01:00 PM – 03:00 PM' },
  { label: '03:00 PM – 05:00 PM', value: '03:00 PM – 05:00 PM' },
];

export const UserPickupsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { orders, pickups, addresses, schedulePickup, reschedulePickup, cancelPickup } =
    useUserPortal();
  const { showToast } = useToast();

  const defaultAddress = addresses.find((a) => a.isDefault) ?? addresses[0];
  const initialOrderId = searchParams.get('order') ?? orders[0]?.id ?? '';

  const [selectedOrderId, setSelectedOrderId] = useState(initialOrderId);
  const [date, setDate] = useState('2026-12-10');
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0].value);
  const [pickupAddress, setPickupAddress] = useState(
    defaultAddress
      ? `${defaultAddress.street}, ${defaultAddress.city}, ${defaultAddress.state} ${defaultAddress.pinCode}`
      : '742 Mission St, San Francisco, CA 94103'
  );
  const [contactName, setContactName] = useState(user?.name ?? 'Maya Lin');
  const [contactPhone, setContactPhone] = useState(user?.phone ?? '+1 (415) 555-0194');
  const [specialInstructions, setSpecialInstructions] = useState('');

  const [rescheduleTarget, setRescheduleTarget] = useState<UserPickup | null>(null);
  const [newDate, setNewDate] = useState('2026-12-12');
  const [newSlot, setNewSlot] = useState(TIME_SLOTS[1].value);
  const [cancelTarget, setCancelTarget] = useState<UserPickup | null>(null);

  const handleScheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const order = orders.find((o) => o.id === selectedOrderId);
    if (!order) {
      showToast({ title: 'Select an order first', variant: 'error' });
      return;
    }

    const created = schedulePickup({
      orderId: order.id,
      productName: order.productName,
      recyclerName: order.recyclerName,
      date,
      timeSlot,
      pickupAddress,
      contactName,
      contactPhone,
      specialInstructions: specialInstructions.trim() || 'Standard doorstep pickup',
    });

    showToast({
      title: 'Pickup scheduled',
      description: `${created.id} booked for ${formatDate(date)} (${timeSlot}).`,
      variant: 'success',
    });
    setSpecialInstructions('');
  };

  const handleRescheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget) return;
    reschedulePickup(rescheduleTarget.id, newDate, newSlot);
    showToast({
      title: 'Pickup rescheduled',
      description: `${rescheduleTarget.id} moved to ${formatDate(newDate)} (${newSlot}).`,
      variant: 'success',
    });
    setRescheduleTarget(null);
  };

  return (
    <DashboardSectionShell
      title="Pickup Scheduling"
      description="Book, reschedule, or cancel doorstep e-waste collection windows."
      breadcrumbs={[
        { label: 'Overview', href: '/user/dashboard' },
        { label: 'Pickup Scheduling' },
      ]}
    >
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Schedule Form */}
        <form
          onSubmit={handleScheduleSubmit}
          className="eco-card space-y-4 p-6 lg:col-span-5"
        >
          <h3 className="flex items-center gap-2 text-base font-bold text-[#1E293B]">
            <CalendarClock className="h-4 w-4 text-[#16A34A]" />
            Schedule Collection
          </h3>

          <SelectInput
            label="Select Order"
            required
            value={selectedOrderId}
            onChange={(e) => setSelectedOrderId(e.target.value)}
            options={orders.map((o) => ({
              label: `${o.id} — ${o.productName}`,
              value: o.id,
            }))}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <FormInput
              label="Pickup Date"
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
            <SelectInput
              label="Time Slot"
              required
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value)}
              options={TIME_SLOTS}
            />
          </div>

          <FormInput
            label="Pickup Address"
            required
            value={pickupAddress}
            onChange={(e) => setPickupAddress(e.target.value)}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <FormInput
              label="Contact Name"
              required
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
            />
            <FormInput
              label="Contact Phone"
              required
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="pkp-notes" className="block text-sm font-medium text-[#1E293B]">
              Special Instructions
            </label>
            <textarea
              id="pkp-notes"
              rows={2}
              placeholder="Gate code, loading dock hours, elevator access..."
              value={specialInstructions}
              onChange={(e) => setSpecialInstructions(e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#16A34A] focus:outline-none focus:ring-2 focus:ring-[#22C55E]/20"
            />
          </div>

          <button type="submit" className="eco-btn-primary w-full">
            <Truck className="h-4 w-4" />
            Schedule Pickup
          </button>
        </form>

        {/* Scheduled Pickups List */}
        <div className="space-y-4 lg:col-span-7">
          <h3 className="text-base font-bold text-[#1E293B]">Your Pickup Appointments</h3>
          {pickups.map((pkp) => (
            <div key={pkp.id} className="eco-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-xs font-bold text-[#16A34A]">
                    {pkp.id} &bull; Order {pkp.orderId}
                  </span>
                  <h4 className="mt-1 text-base font-bold text-[#1E293B]">{pkp.productName}</h4>
                  <p className="text-xs text-[#64748B]">{pkp.recyclerName}</p>
                </div>
                <StatusBadge status={pkp.status} />
              </div>

              <div className="mt-4 grid gap-2 rounded-xl bg-[#F8FAFC] p-3.5 text-xs sm:grid-cols-2">
                <p className="flex items-center gap-1.5 text-[#1E293B]">
                  <CalendarClock className="h-3.5 w-3.5 text-[#16A34A]" />
                  <strong>{formatDate(pkp.date)}</strong> ({pkp.timeSlot})
                </p>
                <p className="flex items-center gap-1.5 text-[#64748B]">
                  <Phone className="h-3.5 w-3.5 text-[#16A34A]" />
                  {pkp.contactName} &bull; {pkp.contactPhone}
                </p>
                <p className="flex items-start gap-1.5 text-[#64748B] sm:col-span-2">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#16A34A]" />
                  {pkp.pickupAddress}
                </p>
              </div>

              {pkp.specialInstructions && (
                <p className="mt-2.5 text-xs text-[#64748B]">
                  Note: <span className="italic">{pkp.specialInstructions}</span>
                </p>
              )}

              {pkp.status !== 'Cancelled' && pkp.status !== 'Completed' && (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-[#E2E8F0] pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      setRescheduleTarget(pkp);
                      setNewDate(pkp.date);
                      setNewSlot(pkp.timeSlot);
                    }}
                    className="eco-btn-outline py-1.5 text-xs"
                  >
                    Reschedule
                  </button>
                  <button
                    type="button"
                    onClick={() => setCancelTarget(pkp)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Cancel Pickup
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Reschedule Modal */}
      <Modal
        isOpen={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title={`Reschedule ${rescheduleTarget?.id ?? ''}`}
        footer={
          <>
            <button
              type="button"
              onClick={() => setRescheduleTarget(null)}
              className="eco-btn-outline"
            >
              Cancel
            </button>
            <button type="submit" form="reschedule-form" className="eco-btn-primary">
              Confirm New Slot
            </button>
          </>
        }
      >
        <form id="reschedule-form" onSubmit={handleRescheduleSubmit} className="space-y-4">
          <FormInput
            label="New Date"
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

      {/* Cancel Pickup Confirmation */}
      <ConfirmationDialog
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => {
          if (cancelTarget) {
            cancelPickup(cancelTarget.id);
            showToast({
              title: 'Pickup cancelled',
              description: `${cancelTarget.id} has been cancelled.`,
              variant: 'warning',
            });
          }
        }}
        title="Cancel Scheduled Pickup"
        message={`Cancel pickup appointment ${cancelTarget?.id} on ${cancelTarget?.date}?`}
        confirmLabel="Yes, Cancel Pickup"
        variant="danger"
      />
    </DashboardSectionShell>
  );
};
