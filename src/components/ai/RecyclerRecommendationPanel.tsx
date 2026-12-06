import React, { useMemo, useState } from 'react';
import { CalendarClock, Info, MapPin, ShieldCheck, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { aiService } from '../../services/aiService';
import { UserListingCategory } from '../../types';
import { FormInput } from '../forms/FormInput';
import { SelectInput } from '../forms/SelectInput';

export const RecyclerRecommendationPanel: React.FC = () => {
  const [category, setCategory] = useState<UserListingCategory>('Laptop');
  const [cityOrArea, setCityOrArea] = useState('San Jose');
  const [maxDistanceKm, setMaxDistanceKm] = useState(250);

  const matches = useMemo(
    () =>
      aiService.recommendRecyclers({
        category,
        cityOrArea,
        maxDistanceKm,
        requirePickupSlot: false,
      }),
    [category, cityOrArea, maxDistanceKm]
  );

  return (
    <div className="eco-card space-y-5 p-6">
      <div>
        <h3 className="text-lg font-bold text-[#1E293B]">Smart Recycler Recommendation</h3>
        <p className="text-xs text-[#64748B]">
          Matches facilities by accepted waste category, distance, verification status, service area,
          pickup slots, and rating.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <SelectInput
          label="Waste Category"
          value={category}
          onChange={(e) => setCategory(e.target.value as UserListingCategory)}
          options={[
            { label: 'Laptop', value: 'Laptop' },
            { label: 'Smartphone', value: 'Smartphone' },
            { label: 'Desktop', value: 'Desktop' },
            { label: 'Tablet', value: 'Tablet' },
            { label: 'TV', value: 'TV' },
            { label: 'Printer', value: 'Printer' },
            { label: 'Home appliances', value: 'Home appliances' },
          ]}
        />
        <FormInput
          label="Your City / Service Area"
          value={cityOrArea}
          onChange={(e) => setCityOrArea(e.target.value)}
          placeholder="San Jose, Austin, Chicago..."
        />
        <FormInput
          label="Max Distance (km)"
          type="number"
          min={25}
          max={1000}
          value={maxDistanceKm}
          onChange={(e) => setMaxDistanceKm(Number(e.target.value) || 250)}
        />
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <p>
          <strong>Verification Integrity:</strong> Unverified or sample demo partners are never
          labeled as Verified Real Businesses.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {matches.map(({ recycler, matchScore, estimatedDistanceKm, availablePickupSlot, matchReasons }) => {
          const isVerified = recycler.verified && !recycler.isDemoPartner;
          return (
            <div key={recycler.id} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-[#1E293B]">{recycler.name}</h4>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-[#64748B]">
                    <MapPin className="h-3.5 w-3.5 text-[#16A34A]" />
                    {recycler.location} (~{estimatedDistanceKm} km)
                  </p>
                </div>
                <span className="rounded-full bg-[#14532D] px-2.5 py-0.5 text-xs font-bold text-white">
                  {matchScore}% Match
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                {isVerified ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F0FDF4] px-2.5 py-0.5 font-semibold text-[#14532D]">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#16A34A]" />
                    Verified Business
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-900">
                    Demo Partner (Not Verified)
                  </span>
                )}
                <span className="inline-flex items-center gap-1 font-semibold text-[#1E293B]">
                  <Star className="h-3.5 w-3.5 fill-[#22C55E] text-[#22C55E]" />
                  {recycler.rating.toFixed(1)}
                </span>
              </div>

              <p className="mt-2.5 flex items-center gap-1.5 text-xs text-[#14532D]">
                <CalendarClock className="h-3.5 w-3.5 text-[#16A34A]" />
                Next Pickup Slot: <strong>{availablePickupSlot}</strong>
              </p>

              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {matchReasons.map((reason) => (
                  <span
                    key={reason}
                    className="rounded border border-[#E2E8F0] bg-white px-2 py-0.5 text-[10px] font-medium text-[#64748B]"
                  >
                    {reason}
                  </span>
                ))}
              </div>

              <div className="mt-3 pt-2">
                <Link to={`/recyclers/${recycler.id}`} className="text-xs font-semibold text-[#16A34A] hover:underline">
                  View Facility Profile &rarr;
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
