import React, { useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  DollarSign,
  Info,
  MapPin,
  Navigation,
  Phone,
  Truck,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { StatCard } from '../../components/cards/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useCollectorPortal } from '../../contexts/CollectorPortalContext';
import { CollectorAssignment } from '../../types';
import { formatCurrency } from '../../utils/formatters';
import { PickupVerificationModal } from './PickupVerificationModal';

const TODAY_ISO = '2026-12-06';

export const CollectorDashboardPage: React.FC = () => {
  const { assignments, payouts, profile } = useCollectorPortal();
  const [verifyTarget, setVerifyTarget] = useState<CollectorAssignment | null>(null);

  const todaysPickups = assignments.filter((a) => a.scheduledDate === TODAY_ISO);
  const pendingAssignments = assignments.filter((a) => a.status === 'Pending');
  const completedPickups = assignments.filter((a) => a.status === 'Completed');
  const cancelledPickups = assignments.filter(
    (a) => a.status === 'Cancelled' || a.status === 'Rejected' || a.status === 'Pickup Failed'
  );
  const totalDemoEarnings = payouts.reduce((sum, p) => sum + p.amountUsd, 0);

  return (
    <div className="space-y-6">
      {/* Mobile-First Header */}
      <div className="flex flex-col gap-4 rounded-2xl bg-gradient-to-r from-[#14532D] to-[#166534] p-5 text-white sm:p-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#22C55E]">
            Field Collection Partner
          </p>
          <h2 className="mt-1 text-xl font-bold sm:text-2xl">{profile.name}</h2>
          <p className="mt-1 text-xs text-emerald-100 sm:text-sm">
            {profile.serviceArea} &bull; {profile.vehicleType}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap">
          <Link
            to="/collector/assignments"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#22C55E] px-4 py-2.5 text-xs font-bold text-[#14532D] hover:bg-emerald-400"
          >
            <Truck className="h-4 w-4" />
            My Assignments
          </Link>
          <Link
            to="/collector/routes"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/20"
          >
            <Navigation className="h-4 w-4" />
            Map &amp; Routes
          </Link>
        </div>
      </div>

      {/* 6 Overview Stats */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard
          title="Today's Pickups"
          value={todaysPickups.length}
          subtitle="Dec 6, 2026"
          icon={<CalendarClock className="h-5 w-5" />}
        />
        <StatCard
          title="Pending"
          value={pendingAssignments.length}
          subtitle="Awaiting accept"
          icon={<Truck className="h-5 w-5" />}
        />
        <StatCard
          title="Completed"
          value={completedPickups.length}
          icon={<CheckCircle2 className="h-5 w-5" />}
        />
        <StatCard
          title="Cancelled"
          value={cancelledPickups.length}
          icon={<XCircle className="h-5 w-5" />}
        />
        <StatCard
          title="Monthly Done"
          value={completedPickups.length + 12}
          subtitle="Demo count"
          icon={<ClipboardCheck className="h-5 w-5" />}
        />
        <StatCard
          title="Earnings (Demo)"
          value={formatCurrency(totalDemoEarnings)}
          subtitle="Sample payouts"
          icon={<DollarSign className="h-5 w-5" />}
        />
      </div>

      {/* Demo Earnings Disclosure */}
      <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <p>
          <strong>Demo Figures:</strong> Earnings and monthly counts shown are illustrative demo
          values until connected to a live settlement service.
        </p>
      </div>

      {/* Today's Field Route Cards (Touch-Friendly) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-[#1E293B]">Today&apos;s Field Pickups</h3>
          <Link to="/collector/schedule" className="text-xs font-semibold text-[#16A34A] hover:underline">
            Full Schedule &rarr;
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {todaysPickups.map((item) => (
            <div key={item.id} className="eco-card space-y-4 p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-xs font-bold text-[#16A34A]">
                    {item.id} &bull; {item.orderId}
                  </span>
                  <h4 className="mt-1 text-base font-bold text-[#1E293B]">{item.productName}</h4>
                  <p className="text-xs text-[#64748B]">
                    {item.timeSlot} &bull; {item.customerName}
                  </p>
                </div>
                <StatusBadge status={item.status} />
              </div>

              <div className="rounded-xl bg-[#F8FAFC] p-3 text-xs text-[#64748B]">
                <p className="flex items-start gap-1.5 text-[#1E293B]">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
                  {item.pickupAddress}
                </p>
                <p className="mt-1.5">
                  Deliver to: <strong>{item.recyclerName}</strong> ({item.distanceKm} km)
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <a
                  href={`tel:${item.contactNumber}`}
                  className="eco-btn-outline min-h-[44px] w-full text-xs"
                >
                  <Phone className="h-4 w-4" />
                  Call Customer
                </a>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${item.coordinates.lat},${item.coordinates.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="eco-btn-outline min-h-[44px] w-full text-xs"
                >
                  <Navigation className="h-4 w-4" />
                  Navigate
                </a>
                <button
                  type="button"
                  onClick={() => setVerifyTarget(item)}
                  className="eco-btn-primary min-h-[44px] w-full text-xs"
                >
                  <ClipboardCheck className="h-4 w-4" />
                  Verify Pickup
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <PickupVerificationModal assignment={verifyTarget} onClose={() => setVerifyTarget(null)} />
    </div>
  );
};
