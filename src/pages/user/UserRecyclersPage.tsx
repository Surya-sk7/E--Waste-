import React, { useMemo, useState } from 'react';
import {
  ExternalLink,
  Info,
  List,
  Map as MapIcon,
  MapPin,
  Phone,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { DashboardSectionShell } from '../../components/common/DashboardSectionShell';
import { EmptyState } from '../../components/common/EmptyState';
import { FilterDropdown } from '../../components/common/FilterDropdown';
import { Modal } from '../../components/common/Modal';
import { SearchBar } from '../../components/common/SearchBar';
import { FormInput } from '../../components/forms/FormInput';
import { MOCK_RECYCLERS } from '../../data/mockData';
import { useToast } from '../../hooks/useToast';
import { RecyclerProfile } from '../../types';
import { cn } from '../../utils/cn';

const GOOGLE_MAPS_CONFIG = {
  apiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined,
};

export const UserRecyclersPage: React.FC = () => {
  const { showToast } = useToast();
  const [locationSearch, setLocationSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [distanceFilter, setDistanceFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [contactTarget, setContactTarget] = useState<RecyclerProfile | null>(null);
  const [contactMessage, setContactMessage] = useState('');

  const filtered = useMemo(() => {
    return MOCK_RECYCLERS.filter((rec) => {
      const q = locationSearch.trim().toLowerCase();
      const matchesLoc =
        !q ||
        rec.name.toLowerCase().includes(q) ||
        rec.location.toLowerCase().includes(q) ||
        rec.address.toLowerCase().includes(q);
      const matchesCat =
        categoryFilter === 'ALL' ||
        rec.acceptedElectronics.some((item) =>
          item.toLowerCase().includes(categoryFilter.toLowerCase())
        );
      const matchesDist =
        distanceFilter === 'ALL' || rec.pickupRadiusKm <= Number(distanceFilter);
      return matchesLoc && matchesCat && matchesDist;
    });
  }, [locationSearch, categoryFilter, distanceFilter]);

  const buildGoogleMapsDirectionsUrl = (rec: RecyclerProfile) =>
    `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
      `${rec.coordinates.lat},${rec.coordinates.lng}`
    )}`;

  return (
    <DashboardSectionShell
      title="Find Recyclers"
      description="Discover nearby recycling centers by location, accepted categories, and pickup distance."
      breadcrumbs={[
        { label: 'Overview', href: '/user/dashboard' },
        { label: 'Find Recyclers' },
      ]}
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold',
              viewMode === 'list'
                ? 'border-[#14532D] bg-[#14532D] text-white'
                : 'border-[#E2E8F0] bg-white text-[#64748B]'
            )}
          >
            <List className="h-4 w-4" />
            List View
          </button>
          <button
            type="button"
            onClick={() => setViewMode('map')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold',
              viewMode === 'map'
                ? 'border-[#14532D] bg-[#14532D] text-white'
                : 'border-[#E2E8F0] bg-white text-[#64748B]'
            )}
          >
            <MapIcon className="h-4 w-4" />
            Map View
          </button>
        </div>
      }
    >
      {/* Search & Filters */}
      <div className="eco-card flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
        <SearchBar
          value={locationSearch}
          onChange={setLocationSearch}
          placeholder="Search city, address, or recycler name..."
          className="flex-1"
        />
        <div className="flex flex-wrap gap-2.5">
          <FilterDropdown
            label="Category"
            value={categoryFilter}
            onChange={setCategoryFilter}
            options={[
              { label: 'All Categories', value: 'ALL' },
              { label: 'Laptops', value: 'Laptops' },
              { label: 'Smartphones', value: 'Smartphones' },
              { label: 'Desktops', value: 'Desktops' },
              { label: 'Tablets', value: 'Tablets' },
              { label: 'Printers', value: 'Printers' },
              { label: 'Televisions', value: 'Televisions' },
              { label: 'Home Appliances', value: 'Home Appliances' },
            ]}
          />
          <FilterDropdown
            label="Distance"
            value={distanceFilter}
            onChange={setDistanceFilter}
            options={[
              { label: 'Any Radius', value: 'ALL' },
              { label: 'Within 180 km', value: '180' },
              { label: 'Within 250 km', value: '250' },
              { label: 'Within 320 km', value: '320' },
            ]}
          />
        </div>
      </div>

      {/* Map View */}
      {viewMode === 'map' && (
        <div className="eco-card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3 text-xs">
            <span className="font-semibold text-[#1E293B]">
              Configurable Map Canvas ({filtered.length} locations)
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#64748B]">
              <Info className="h-3.5 w-3.5 text-[#16A34A]" />
              {GOOGLE_MAPS_CONFIG.apiKey
                ? 'Google Maps API Key configured'
                : 'Set VITE_GOOGLE_MAPS_API_KEY in .env to render live interactive Google Maps'}
            </span>
          </div>

          <div className="grid gap-4 bg-gradient-to-br from-[#F0FDF4] via-white to-slate-50 p-6 md:grid-cols-2">
            {filtered.map((rec) => (
              <div
                key={rec.id}
                className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-xs"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-[#14532D]" />
                      <h3 className="text-sm font-bold text-[#1E293B]">{rec.name}</h3>
                    </div>
                    <span className="text-xs font-semibold text-[#16A34A]">
                      {rec.pickupRadiusKm} km
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#64748B]">{rec.address}</p>
                  <p className="mt-1 font-mono text-[11px] text-slate-400">
                    Lat: {rec.coordinates.lat}, Lng: {rec.coordinates.lng}
                  </p>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a
                    href={buildGoogleMapsDirectionsUrl(rec)}
                    target="_blank"
                    rel="noreferrer"
                    className="eco-btn-primary py-1.5 text-xs"
                  >
                    Google Maps Directions
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <Link to={`/recyclers/${rec.id}`} className="eco-btn-outline py-1.5 text-xs">
                    Profile
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* List View */}
      {filtered.length === 0 ? (
        <EmptyState
          title="No matching recyclers found"
          description="Try widening your distance or category filters."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filtered.map((rec) => (
            <div key={rec.id} className="eco-card flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-[#1E293B]">{rec.name}</h3>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-[#64748B]">
                      <MapPin className="h-3.5 w-3.5 text-[#16A34A]" />
                      {rec.address}
                    </p>
                  </div>
                  {rec.verified && !rec.isDemoPartner ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#14532D] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                      <ShieldCheck className="h-3 w-3 text-[#22C55E]" />
                      Verified
                    </span>
                  ) : (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                      Demo Partner
                    </span>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
                  <span className="inline-flex items-center gap-1 font-semibold text-[#14532D]">
                    <Star className="h-3.5 w-3.5 fill-[#22C55E] text-[#22C55E]" />
                    {rec.rating.toFixed(1)} ({rec.reviewCount})
                  </span>
                  <span>&bull;</span>
                  <span>Pickup radius: {rec.pickupRadiusKm} km</span>
                  <span>&bull;</span>
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3 w-3 text-[#16A34A]" />
                    Contact available
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {rec.acceptedElectronics.map((cat) => (
                    <span
                      key={cat}
                      className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#1E293B]"
                    >
                      {cat}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2 border-t border-[#E2E8F0] pt-4">
                <Link to={`/recyclers/${rec.id}`} className="eco-btn-outline py-1.5 text-xs">
                  View Profile
                </Link>
                <button
                  type="button"
                  onClick={() => setContactTarget(rec)}
                  className="eco-btn-secondary py-1.5 text-xs"
                >
                  Contact
                </button>
                <a
                  href={buildGoogleMapsDirectionsUrl(rec)}
                  target="_blank"
                  rel="noreferrer"
                  className="eco-btn-outline py-1.5 text-xs"
                >
                  Directions
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(contactTarget)}
        onClose={() => setContactTarget(null)}
        title={contactTarget ? `Contact ${contactTarget.name}` : 'Contact Recycler'}
        description={contactTarget?.address}
        footer={
          <>
            <button
              type="button"
              onClick={() => setContactTarget(null)}
              className="eco-btn-outline"
            >
              Cancel
            </button>
            <button type="submit" form="user-recycler-contact" className="eco-btn-primary">
              Send Message
            </button>
          </>
        }
      >
        <form
          id="user-recycler-contact"
          onSubmit={(e) => {
            e.preventDefault();
            showToast({
              title: 'Inquiry sent (Demo)',
              description: `Message delivered to ${contactTarget?.name}.`,
              variant: 'success',
            });
            setContactTarget(null);
            setContactMessage('');
          }}
          className="space-y-4"
        >
          <FormInput
            label="Inquiry Message"
            required
            placeholder="Ask about accepted electronics or bulk pickup..."
            value={contactMessage}
            onChange={(e) => setContactMessage(e.target.value)}
          />
        </form>
      </Modal>
    </DashboardSectionShell>
  );
};
