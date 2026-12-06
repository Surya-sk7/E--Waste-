import React from 'react';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileBadge2,
  Info,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { DashboardSectionShell } from '../../components/common/DashboardSectionShell';
import { EmptyState } from '../../components/common/EmptyState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useUserPortal } from '../../contexts/UserPortalContext';
import { useToast } from '../../hooks/useToast';
import { cn } from '../../utils/cn';
import { formatCurrency } from '../../utils/formatters';

export const UserOrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { orders, simulateRecyclerConfirmProcessing } = useUserPortal();
  const { showToast } = useToast();

  const order = orders.find((o) => o.id === id);

  if (!order) {
    return (
      <EmptyState
        title="Order not found"
        description="The requested recycling order could not be located."
        action={
          <Link to="/user/orders" className="eco-btn-primary">
            Back to My Orders
          </Link>
        }
      />
    );
  }

  return (
    <DashboardSectionShell
      title={`Order Tracking — ${order.id}`}
      description={order.productName}
      breadcrumbs={[
        { label: 'Overview', href: '/user/dashboard' },
        { label: 'My Orders', href: '/user/orders' },
        { label: order.id },
      ]}
      actions={
        <div className="flex flex-wrap gap-2">
          {order.status === 'Offer Accepted' && (
            <Link to={`/user/pickups?order=${order.id}`} className="eco-btn-primary text-xs">
              <CalendarClock className="h-4 w-4" />
              Schedule Pickup
            </Link>
          )}
          <Link to="/user/orders" className="eco-btn-outline text-xs">
            <ArrowLeft className="h-4 w-4" />
            Back to Orders
          </Link>
        </div>
      }
    >
      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="eco-card p-5">
          <p className="text-xs font-semibold uppercase text-[#64748B]">Order Status</p>
          <div className="mt-2 flex items-center gap-2">
            <StatusBadge status={order.status} />
          </div>
          <p className="mt-2 text-xs text-[#64748B]">
            Pickup Date: <strong>{order.pickupDate}</strong>
          </p>
        </div>

        <div className="eco-card p-5">
          <p className="text-xs font-semibold uppercase text-[#64748B]">Accepted Price</p>
          <p className="mt-2 text-2xl font-bold text-[#14532D]">
            {formatCurrency(order.acceptedPriceUsd)}
          </p>
          <p className="mt-1 flex items-center gap-1 text-xs text-[#64748B]">
            <Scale className="h-3.5 w-3.5 text-[#16A34A]" />
            Estimated weight: {order.weightKg} kg
          </p>
        </div>

        <div className="eco-card p-5">
          <p className="text-xs font-semibold uppercase text-[#64748B]">Recycler &amp; Acknowledgement</p>
          <p className="mt-2 text-sm font-bold text-[#1E293B]">{order.recyclerName}</p>
          {order.recyclerConfirmedProcessing && order.certificateId ? (
            <Link
              to="/user/certificates"
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#16A34A] hover:underline"
            >
              <FileBadge2 className="h-4 w-4" />
              Acknowledgement {order.certificateId} Ready
            </Link>
          ) : (
            <p className="mt-2 text-xs text-amber-700">
              Awaiting recycler processing confirmation before certificate generation
            </p>
          )}
        </div>
      </div>

      {/* Explicit Confirmation Rule Notice */}
      {!order.recyclerConfirmedProcessing && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <p>
              <strong>Verification Guardrail:</strong> Orders are never automatically marked as
              recycled or completed until the assigned recycler confirms physical processing at
              their facility.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              simulateRecyclerConfirmProcessing(order.id);
              showToast({
                title: 'Recycler processing confirmed (Demo)',
                description: `Order ${order.id} marked Completed and platform acknowledgement issued.`,
                variant: 'success',
              });
            }}
            className="shrink-0 rounded-lg border border-amber-400 bg-white px-3 py-1.5 font-semibold text-amber-900 hover:bg-amber-100"
          >
            Demo: Simulate Recycler Confirmation
          </button>
        </div>
      )}

      {/* 8-Step Visual Order Timeline */}
      <div className="eco-card p-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-[#1E293B]">Order Tracking Timeline</h3>
            <p className="text-xs text-[#64748B]">
              Confirmed dates and times are recorded at each verified milestone.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F0FDF4] px-3 py-1 text-xs font-semibold text-[#14532D]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#16A34A]" />
            {order.timeline.filter((s) => s.confirmed).length} / {order.timeline.length} Milestones
          </span>
        </div>

        <ol className="relative space-y-6 border-l-2 border-[#E2E8F0] pl-6">
          {order.timeline.map((step, idx) => (
            <li key={step.key} className="relative">
              <span
                className={cn(
                  'absolute -left-[33px] flex h-6 w-6 items-center justify-center rounded-full border-2',
                  step.confirmed
                    ? 'border-[#16A34A] bg-[#16A34A] text-white'
                    : 'border-[#E2E8F0] bg-white text-[#64748B]'
                )}
              >
                {step.confirmed ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <Clock className="h-3.5 w-3.5" />
                )}
              </span>

              <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
                <div>
                  <p
                    className={cn(
                      'text-sm font-bold',
                      step.confirmed ? 'text-[#1E293B]' : 'text-[#64748B]'
                    )}
                  >
                    {idx + 1}. {step.label}
                  </p>
                  <p className="text-xs text-[#64748B]">{step.description}</p>
                </div>

                {step.confirmed && step.confirmedAt ? (
                  <span className="shrink-0 rounded-full bg-[#F0FDF4] px-3 py-1 text-xs font-semibold text-[#14532D]">
                    {step.confirmedAt}
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-[#64748B]">
                    Pending confirmation
                  </span>
                )}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </DashboardSectionShell>
  );
};
