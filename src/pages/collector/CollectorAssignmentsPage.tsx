import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  MapPin,
  Phone,
  XCircle,
} from 'lucide-react';
import { DashboardSectionShell } from '../../components/common/DashboardSectionShell';
import { EmptyState } from '../../components/common/EmptyState';
import { Modal } from '../../components/common/Modal';
import { SearchBar } from '../../components/common/SearchBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FormInput } from '../../components/forms/FormInput';
import { useCollectorPortal } from '../../contexts/CollectorPortalContext';
import { useToast } from '../../hooks/useToast';
import { CollectorAssignment } from '../../types';
import { cn } from '../../utils/cn';
import { formatDate } from '../../utils/formatters';
import { PickupVerificationModal } from './PickupVerificationModal';

export const CollectorAssignmentsPage: React.FC = () => {
  const { assignments, acceptAssignment, rejectAssignment } = useCollectorPortal();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [filterTab, setFilterTab] = useState<'Active' | 'Pending' | 'All'>('Active');
  const [detailTarget, setDetailTarget] = useState<CollectorAssignment | null>(null);
  const [rejectTarget, setRejectTarget] = useState<CollectorAssignment | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [contactTarget, setContactTarget] = useState<CollectorAssignment | null>(null);
  const [verifyTarget, setVerifyTarget] = useState<CollectorAssignment | null>(null);

  const filtered = useMemo(() => {
    return assignments.filter((a) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        a.id.toLowerCase().includes(q) ||
        a.orderId.toLowerCase().includes(q) ||
        a.productName.toLowerCase().includes(q) ||
        a.customerName.toLowerCase().includes(q) ||
        a.pickupAddress.toLowerCase().includes(q);
      if (!matchesSearch) return false;
      if (filterTab === 'Pending') return a.status === 'Pending';
      if (filterTab === 'Active') {
        return a.status === 'Pending' || a.status === 'Accepted' || a.status === 'Rescheduled';
      }
      return true;
    });
  }, [assignments, search, filterTab]);

  return (
    <DashboardSectionShell
      title="My Pickup Assignments"
      description="Accept or reject dispatches, contact customers, and verify field collections."
      breadcrumbs={[
        { label: 'Dashboard', href: '/collector/dashboard' },
        { label: 'My Assignments' },
      ]}
    >
      <div className="eco-card space-y-3 p-4">
        <div className="flex flex-wrap gap-2">
          {(['Active', 'Pending', 'All'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilterTab(tab)}
              className={cn(
                'min-h-[40px] rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors',
                filterTab === tab
                  ? 'bg-[#14532D] text-white'
                  : 'border border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]'
              )}
            >
              {tab}
            </button>
          ))}
        </div>
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search assignment ID, order ID, customer, or address..."
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No pickup assignments match"
          description="Switch to All or check back when a recycler dispatches a new route."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map((item) => {
            const isActionable =
              item.status === 'Pending' ||
              item.status === 'Accepted' ||
              item.status === 'Rescheduled';

            return (
              <div key={item.id} className="eco-card flex flex-col justify-between p-5">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-bold text-[#16A34A]">
                        {item.id} &bull; Order {item.orderId}
                      </span>
                      <h3 className="mt-1 text-base font-bold text-[#1E293B]">
                        {item.productName}
                      </h3>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>

                  <dl className="grid gap-2 rounded-xl bg-[#F8FAFC] p-3.5 text-xs sm:grid-cols-2">
                    <div>
                      <dt className="text-[#64748B]">Customer</dt>
                      <dd className="font-semibold text-[#1E293B]">{item.customerName}</dd>
                    </div>
                    <div>
                      <dt className="text-[#64748B]">Contact Number</dt>
                      <dd className="font-semibold text-[#14532D]">{item.contactNumber}</dd>
                    </div>
                    <div>
                      <dt className="flex items-center gap-1 text-[#64748B]">
                        <CalendarClock className="h-3.5 w-3.5 text-[#16A34A]" />
                        Schedule
                      </dt>
                      <dd className="font-semibold text-[#1E293B]">
                        {formatDate(item.scheduledDate)} &bull; {item.timeSlot}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748B]">Recycler</dt>
                      <dd className="font-semibold text-[#1E293B]">{item.recyclerName}</dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="flex items-center gap-1 text-[#64748B]">
                        <MapPin className="h-3.5 w-3.5 text-[#16A34A]" />
                        Pickup Address
                      </dt>
                      <dd className="font-medium text-[#1E293B]">{item.pickupAddress}</dd>
                    </div>
                  </dl>
                </div>

                {/* Large Touch-Friendly Actions */}
                <div className="mt-4 space-y-2 border-t border-[#E2E8F0] pt-4">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setDetailTarget(item)}
                      className="eco-btn-outline min-h-[44px] w-full text-xs"
                    >
                      <Eye className="h-4 w-4" />
                      View Details
                    </button>
                    <button
                      type="button"
                      onClick={() => setContactTarget(item)}
                      className="eco-btn-outline min-h-[44px] w-full text-xs"
                    >
                      <Phone className="h-4 w-4" />
                      Contact Customer
                    </button>
                  </div>

                  {item.status === 'Pending' && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          acceptAssignment(item.id);
                          showToast({
                            title: `Assignment ${item.id} accepted`,
                            variant: 'success',
                          });
                        }}
                        className="eco-btn-primary min-h-[44px] w-full text-xs"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => setRejectTarget(item)}
                        className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        <XCircle className="h-4 w-4" />
                        Reject
                      </button>
                    </div>
                  )}

                  {isActionable && item.status !== 'Pending' && (
                    <button
                      type="button"
                      onClick={() => setVerifyTarget(item)}
                      className="eco-btn-primary min-h-[48px] w-full text-sm"
                    >
                      <ClipboardCheck className="h-4 w-4" />
                      Start Pickup Verification
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Details Modal */}
      <Modal
        isOpen={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title={detailTarget ? `Assignment ${detailTarget.id}` : 'Assignment Details'}
        description={detailTarget ? `Order ${detailTarget.orderId}` : ''}
      >
        {detailTarget && (
          <div className="space-y-3 text-xs">
            <p className="text-sm font-bold text-[#1E293B]">{detailTarget.productName}</p>
            <div className="grid grid-cols-2 gap-2.5 rounded-xl bg-[#F8FAFC] p-3.5">
              <div>
                <span className="text-[#64748B]">Quantity:</span>{' '}
                <strong>{detailTarget.quantity} units</strong>
              </div>
              <div>
                <span className="text-[#64748B]">Est. Weight:</span>{' '}
                <strong>{detailTarget.weightKg} kg</strong>
              </div>
              <div>
                <span className="text-[#64748B]">Distance:</span>{' '}
                <strong>{detailTarget.distanceKm} km</strong>
              </div>
              <div>
                <span className="text-[#64748B]">Demo Payout:</span>{' '}
                <strong className="text-[#14532D]">${detailTarget.payoutUsd}</strong>
              </div>
            </div>
            <p className="text-[#64748B]">
              <strong>Drop-off Facility:</strong> {detailTarget.recyclerName} (
              {detailTarget.recyclerAddress})
            </p>
          </div>
        )}
      </Modal>

      {/* Contact Customer Modal */}
      <Modal
        isOpen={Boolean(contactTarget)}
        onClose={() => setContactTarget(null)}
        title={`Contact ${contactTarget?.customerName ?? 'Customer'}`}
        description={contactTarget?.pickupAddress}
      >
        {contactTarget && (
          <div className="space-y-3">
            <div className="rounded-xl bg-[#F0FDF4] p-4 text-center">
              <p className="text-xs text-[#64748B]">Registered Phone Number</p>
              <p className="mt-1 text-lg font-bold text-[#14532D]">
                {contactTarget.contactNumber}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <a
                href={`tel:${contactTarget.contactNumber}`}
                className="eco-btn-primary min-h-[44px] w-full text-xs"
              >
                <Phone className="h-4 w-4" />
                Call Now
              </a>
              <button
                type="button"
                onClick={() => {
                  showToast({
                    title: 'Arrival alert sent (Demo)',
                    description: `Sent ETA SMS to ${contactTarget.customerName}.`,
                    variant: 'success',
                  });
                  setContactTarget(null);
                }}
                className="eco-btn-outline min-h-[44px] w-full text-xs"
              >
                Send &ldquo;On My Way&rdquo; SMS
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Reject with Reason Modal */}
      <Modal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={`Reject Assignment ${rejectTarget?.id ?? ''}`}
        description="A reason is required so dispatch can reassign promptly."
        footer={
          <>
            <button type="button" onClick={() => setRejectTarget(null)} className="eco-btn-outline">
              Cancel
            </button>
            <button
              type="submit"
              form="reject-assignment-form"
              className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
            >
              Confirm Reject
            </button>
          </>
        }
      >
        <form
          id="reject-assignment-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (rejectTarget && rejectReason.trim()) {
              rejectAssignment(rejectTarget.id, rejectReason.trim());
              showToast({
                title: `Assignment ${rejectTarget.id} rejected`,
                variant: 'warning',
              });
              setRejectReason('');
              setRejectTarget(null);
            }
          }}
        >
          <FormInput
            label="Rejection Reason"
            required
            placeholder="e.g. Outside service zone / vehicle at capacity"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
          />
        </form>
      </Modal>

      <PickupVerificationModal assignment={verifyTarget} onClose={() => setVerifyTarget(null)} />
    </DashboardSectionShell>
  );
};
