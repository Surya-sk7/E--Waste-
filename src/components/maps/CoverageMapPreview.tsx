import React from 'react';
import { MapPin, Navigation, Truck } from 'lucide-react';

interface HubMarker {
  name: string;
  city: string;
  activePickups: number;
}

interface CoverageMapPreviewProps {
  title?: string;
  hubs?: HubMarker[];
}

const DEFAULT_HUBS: HubMarker[] = [
  { name: 'Bay Area Sorting Hub', city: 'San Francisco, CA', activePickups: 14 },
  { name: 'Austin Circular Refinery', city: 'Austin, TX', activePickups: 9 },
  { name: 'Pacific Northwest Fleet', city: 'Seattle, WA', activePickups: 11 },
  { name: 'Midwest ITAD Center', city: 'Chicago, IL', activePickups: 17 },
];

export const CoverageMapPreview: React.FC<CoverageMapPreviewProps> = ({
  title = 'Live Collection & Recycler Coverage',
  hubs = DEFAULT_HUBS,
}) => {
  return (
    <div className="eco-card overflow-hidden">
      <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
        <div className="flex items-center gap-2">
          <Navigation className="h-4 w-4 text-[#16A34A]" />
          <h3 className="text-sm font-semibold text-[#1E293B]">{title}</h3>
        </div>
        <span className="rounded-full bg-[#F0FDF4] px-2.5 py-0.5 text-xs font-semibold text-[#14532D]">
          Active Network
        </span>
      </div>

      <div className="relative bg-gradient-to-br from-[#F0FDF4] via-white to-slate-50 p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          {hubs.map((hub) => (
            <div
              key={hub.name}
              className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-white/90 p-3.5 shadow-xs"
            >
              <div className="flex items-start gap-2.5">
                <div className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-[#F0FDF4] text-[#14532D]">
                  <MapPin className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#1E293B]">{hub.name}</p>
                  <p className="text-[11px] text-[#64748B]">{hub.city}</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F0FDF4] px-2 py-0.5 text-[11px] font-semibold text-[#16A34A]">
                <Truck className="h-3 w-3" />
                {hub.activePickups}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
