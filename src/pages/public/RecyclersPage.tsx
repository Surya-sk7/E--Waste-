import React, { useMemo, useState } from 'react';
import { Info, MapPin } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { RecyclerCard } from '../../components/cards/RecyclerCard';
import { EmptyState } from '../../components/common/EmptyState';
import { FilterDropdown } from '../../components/common/FilterDropdown';
import { Modal } from '../../components/common/Modal';
import { SearchBar } from '../../components/common/SearchBar';
import { FormInput } from '../../components/forms/FormInput';
import { CoverageMapPreview } from '../../components/maps/CoverageMapPreview';
import { MOCK_RECYCLERS } from '../../data/mockData';
import { useToast } from '../../hooks/useToast';
import { RecyclerProfile } from '../../types';

const ELECTRONICS_OPTIONS = [
  { label: 'All Accepted Electronics', value: 'ALL' },
  { label: 'Laptops', value: 'Laptops' },
  { label: 'Smartphones', value: 'Smartphones' },
  { label: 'Desktops', value: 'Desktops' },
  { label: 'Tablets', value: 'Tablets' },
  { label: 'Printers', value: 'Printers' },
  { label: 'Televisions', value: 'Televisions' },
  { label: 'Home Appliances', value: 'Home Appliances' },
];

export const RecyclersPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();
  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [acceptedFilter, setAcceptedFilter] = useState('ALL');
  const [contactTarget, setContactTarget] = useState<RecyclerProfile | null>(null);
  const [mapTarget, setMapTarget] = useState<RecyclerProfile | null>(null);
  const [contactNote, setContactNote] = useState('');

  const filtered = useMemo(() => {
    return MOCK_RECYCLERS.filter((rec) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        rec.name.toLowerCase().includes(q) ||
        rec.location.toLowerCase().includes(q) ||
        rec.address.toLowerCase().includes(q);
      const matchesAccepted =
        acceptedFilter === 'ALL' ||
        rec.acceptedElectronics.some((item) =>
          item.toLowerCase().includes(acceptedFilter.toLowerCase())
        );
      return matchesSearch && matchesAccepted;
    });
  }, [search, acceptedFilter]);

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (contactTarget) {
      showToast({
        title: 'Message sent (Demo)',
        description: `Inquiry forwarded to ${contactTarget.name}.`,
        variant: 'success',
      });
    }
    setContactTarget(null);
    setContactNote('');
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#16A34A]">
          Recycling Network
        </p>
        <h1 className="mt-1 text-3xl font-bold text-[#1E293B]">Find E-Waste Recyclers</h1>
        <p className="mt-2 text-sm text-[#64748B]">
          Discover regional refurbishers and recycling facilities by accepted device categories and
          pickup coverage.
        </p>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <p>
          <span className="font-semibold">Demo vs. Verified Distinction:</span> Profiles marked{' '}
          <strong>Demo Partner (Sample)</strong> are illustrative examples for platform testing.
          Verified real businesses will display an independently audited{' '}
          <strong>Verified Real Business</strong> badge upon certification review.
        </p>
      </div>

      <div className="eco-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search recycler name, address, or city..."
          className="flex-1"
        />
        <FilterDropdown
          label="Accepted Electronics"
          value={acceptedFilter}
          onChange={setAcceptedFilter}
          options={ELECTRONICS_OPTIONS}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No recyclers match your criteria"
          description="Broaden your accepted electronics filter or search query."
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {filtered.map((recycler) => (
            <RecyclerCard
              key={recycler.id}
              recycler={recycler}
              onContact={(r) => setContactTarget(r)}
              onViewMap={(r) => setMapTarget(r)}
            />
          ))}
        </div>
      )}

      <CoverageMapPreview />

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
            <button type="submit" form="recyclers-contact-form" className="eco-btn-primary">
              Send Inquiry
            </button>
          </>
        }
      >
        <form id="recyclers-contact-form" onSubmit={handleContactSubmit} className="space-y-4">
          <FormInput
            label="Your Message"
            required
            placeholder="Describe devices, quantity, and preferred pickup date..."
            value={contactNote}
            onChange={(e) => setContactNote(e.target.value)}
          />
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(mapTarget)}
        onClose={() => setMapTarget(null)}
        title={mapTarget ? `${mapTarget.name} — Map Location` : 'Map Location'}
        description={mapTarget?.address}
      >
        {mapTarget && (
          <div className="flex flex-col items-center rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-8 text-center">
            <MapPin className="h-10 w-10 text-[#14532D]" />
            <p className="mt-3 text-sm font-bold text-[#1E293B]">{mapTarget.location}</p>
            <p className="mt-1 text-xs text-[#64748B]">{mapTarget.address}</p>
            <p className="mt-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#16A34A]">
              {mapTarget.coordinates.lat.toFixed(3)}, {mapTarget.coordinates.lng.toFixed(3)} &bull;{' '}
              {mapTarget.pickupRadiusKm} km coverage
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
};
