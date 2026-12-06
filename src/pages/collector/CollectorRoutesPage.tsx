import React, { useState } from 'react';
import { ExternalLink, Info, MapPin, Navigation, Route } from 'lucide-react';
import { DashboardSectionShell } from '../../components/common/DashboardSectionShell';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useCollectorPortal } from '../../contexts/CollectorPortalContext';
import { cn } from '../../utils/cn';

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

export const CollectorRoutesPage: React.FC = () => {
  const { assignments } = useCollectorPortal();

  const activeRoutes = assignments.filter(
    (a) => a.status === 'Pending' || a.status === 'Accepted' || a.status === 'Rescheduled'
  );
  const [selectedId, setSelectedId] = useState(activeRoutes[0]?.id ?? assignments[0]?.id ?? '');
  const selected =
    assignments.find((a) => a.id === selectedId) ?? activeRoutes[0] ?? assignments[0];

  const directionsUrl = selected
    ? `https://www.google.com/maps/dir/?api=1&origin=${selected.coordinates.lat},${selected.coordinates.lng}&destination=${selected.recyclerCoordinates.lat},${selected.recyclerCoordinates.lng}`
    : 'https://www.google.com/maps';

  const embedDirectionsUrl =
    selected && GOOGLE_MAPS_API_KEY
      ? `https://www.google.com/maps/embed/v1/directions?key=${encodeURIComponent(
          GOOGLE_MAPS_API_KEY
        )}&origin=${selected.coordinates.lat},${selected.coordinates.lng}&destination=${
          selected.recyclerCoordinates.lat
        },${selected.recyclerCoordinates.lng}`
      : null;

  return (
    <DashboardSectionShell
      title="Map & Collection Routes"
      description="View pickup markers, destination recyclers, route distances, and launch turn-by-turn directions."
      breadcrumbs={[
        { label: 'Dashboard', href: '/collector/dashboard' },
        { label: 'Map & Routes' },
      ]}
    >
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Route Selector List */}
        <div className="space-y-3 lg:col-span-5">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#64748B]">
            Select Active Route
          </h3>
          {(activeRoutes.length > 0 ? activeRoutes : assignments.slice(0, 3)).map((route) => (
            <button
              key={route.id}
              type="button"
              onClick={() => setSelectedId(route.id)}
              className={cn(
                'eco-card w-full p-4 text-left transition-all',
                selected?.id === route.id
                  ? 'border-[#14532D] bg-[#F0FDF4] ring-2 ring-[#22C55E]/30'
                  : 'hover:border-[#16A34A]'
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-[#14532D]">
                  {route.id} &bull; {route.distanceKm} km
                </span>
                <StatusBadge status={route.status} />
              </div>
              <p className="mt-1.5 text-sm font-bold text-[#1E293B]">{route.productName}</p>
              <p className="mt-1 text-xs text-[#64748B]">From: {route.pickupAddress}</p>
              <p className="mt-0.5 text-xs text-[#64748B]">To: {route.recyclerName}</p>
            </button>
          ))}
        </div>

        {/* Map Canvas */}
        <div className="eco-card overflow-hidden lg:col-span-7">
          {selected && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#1E293B]">
                  <Route className="h-4 w-4 text-[#16A34A]" />
                  Route {selected.id} &bull; {selected.distanceKm} km estimated distance
                </div>
                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="eco-btn-primary min-h-[40px] px-3.5 py-2 text-xs"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  Open in Google Maps
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>

              {embedDirectionsUrl ? (
                <iframe
                  title={`Route map for ${selected.id}`}
                  src={embedDirectionsUrl}
                  className="h-96 w-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              ) : (
                <div className="space-y-5 bg-gradient-to-br from-[#F0FDF4] via-white to-slate-50 p-6">
                  <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <p>
                      <strong>Demo Map State:</strong> No <code>VITE_GOOGLE_MAPS_API_KEY</code>{' '}
                      detected. Configure the API key in your environment to render live embedded
                      Google Maps, or use <strong>Open in Google Maps</strong> above for real
                      navigation.
                    </p>
                  </div>

                  {/* Visual Route Leg Card */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-[#BBF7D0] bg-white p-4 shadow-xs">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F0FDF4] px-2.5 py-0.5 text-[11px] font-bold text-[#14532D]">
                        <MapPin className="h-3 w-3 text-[#16A34A]" />
                        Pickup Marker (Origin)
                      </span>
                      <p className="mt-2 text-sm font-bold text-[#1E293B]">
                        {selected.customerName}
                      </p>
                      <p className="mt-1 text-xs text-[#64748B]">{selected.pickupAddress}</p>
                      <p className="mt-2 font-mono text-[11px] text-slate-400">
                        {selected.coordinates.lat}, {selected.coordinates.lng}
                      </p>
                    </div>

                    <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-xs">
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-[#1E293B]">
                        <Navigation className="h-3 w-3 text-[#14532D]" />
                        Recycler Destination
                      </span>
                      <p className="mt-2 text-sm font-bold text-[#1E293B]">
                        {selected.recyclerName}
                      </p>
                      <p className="mt-1 text-xs text-[#64748B]">{selected.recyclerAddress}</p>
                      <p className="mt-2 font-mono text-[11px] text-slate-400">
                        {selected.recyclerCoordinates.lat}, {selected.recyclerCoordinates.lng}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 text-xs text-[#64748B]">
                    <p className="font-semibold text-[#1E293B]">Route Summary</p>
                    <p className="mt-1">
                      1. Collect <strong>{selected.productName}</strong> ({selected.weightKg} kg)
                      from {selected.pickupAddress}.
                    </p>
                    <p className="mt-1">
                      2. Proceed ~<strong>{selected.distanceKm} km</strong> to{' '}
                      {selected.recyclerName} receiving dock.
                    </p>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </DashboardSectionShell>
  );
};
