import React, { useMemo, useState } from 'react';
import { Calendar, Eye, MapPin, Package, Send, Tag } from 'lucide-react';
import { DashboardSectionShell } from '../../components/common/DashboardSectionShell';
import { EmptyState } from '../../components/common/EmptyState';
import { FilterDropdown } from '../../components/common/FilterDropdown';
import { Modal } from '../../components/common/Modal';
import { SearchBar } from '../../components/common/SearchBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FormInput } from '../../components/forms/FormInput';
import { SelectInput } from '../../components/forms/SelectInput';
import { useRecyclerPortal } from '../../contexts/RecyclerPortalContext';
import { useToast } from '../../hooks/useToast';
import { RecyclerAvailableListing } from '../../types';
import { formatCurrency, formatDate } from '../../utils/formatters';

export const RecyclerListingsPage: React.FC = () => {
  const { availableListings, submitOffer } = useRecyclerPortal();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [conditionFilter, setConditionFilter] = useState('ALL');
  const [locationFilter, setLocationFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('newest');

  const [detailTarget, setDetailTarget] = useState<RecyclerAvailableListing | null>(null);
  const [offerTarget, setOfferTarget] = useState<RecyclerAvailableListing | null>(null);

  // Offer submission form state
  const [offeredAmountUsd, setOfferedAmountUsd] = useState('');
  const [acceptedQuantity, setAcceptedQuantity] = useState('1');
  const [pickupAvailability, setPickupAvailability] = useState('Doorstep / Dock Pickup within 48h');
  const [expectedPickupDate, setExpectedPickupDate] = useState('2026-12-10');
  const [expiryDate, setExpiryDate] = useState('2026-12-14');
  const [additionalConditions, setAdditionalConditions] = useState('');
  const [messageToUser, setMessageToUser] = useState('');
  const [offerError, setOfferError] = useState<string | null>(null);

  const locationOptions = useMemo(() => {
    const locs = Array.from(new Set(availableListings.map((l) => l.userLocation))).sort();
    return [{ label: 'All Locations', value: 'ALL' }, ...locs.map((l) => ({ label: l, value: l }))];
  }, [availableListings]);

  const filteredAndSorted = useMemo(() => {
    const filtered = availableListings.filter((item) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.productName.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.model.toLowerCase().includes(q) ||
        item.userLocation.toLowerCase().includes(q);
      const matchesCat = categoryFilter === 'ALL' || item.category === categoryFilter;
      const matchesCond = conditionFilter === 'ALL' || item.workingCondition === conditionFilter;
      const matchesLoc = locationFilter === 'ALL' || item.userLocation === locationFilter;
      return matchesSearch && matchesCat && matchesCond && matchesLoc;
    });

    const sorted = [...filtered];
    if (sortBy === 'price_desc') sorted.sort((a, b) => b.estimatedValueUsd - a.estimatedValueUsd);
    if (sortBy === 'price_asc') sorted.sort((a, b) => a.estimatedValueUsd - b.estimatedValueUsd);
    if (sortBy === 'newest') sorted.sort((a, b) => b.listingDate.localeCompare(a.listingDate));
    if (sortBy === 'qty_desc') sorted.sort((a, b) => b.quantity - a.quantity);
    return sorted;
  }, [availableListings, search, categoryFilter, conditionFilter, locationFilter, sortBy]);

  const openOfferModal = (listing: RecyclerAvailableListing) => {
    setOfferTarget(listing);
    setOfferedAmountUsd(String(listing.estimatedValueUsd));
    setAcceptedQuantity(String(listing.quantity));
    setOfferError(null);
  };

  const handleOfferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!offerTarget) return;

    const amountNum = Number(offeredAmountUsd);
    const qtyNum = Number(acceptedQuantity);

    if (!amountNum || amountNum <= 0) {
      setOfferError('Please enter a valid offered price greater than $0.');
      return;
    }
    if (!qtyNum || qtyNum < 1 || qtyNum > offerTarget.quantity) {
      setOfferError(`Accepted quantity must be between 1 and ${offerTarget.quantity}.`);
      return;
    }
    if (!expectedPickupDate || !expiryDate) {
      setOfferError('Expected pickup date and offer validity expiry date are required.');
      return;
    }
    if (expiryDate < new Date().toISOString().slice(0, 10)) {
      setOfferError('Offer expiry date cannot be in the past.');
      return;
    }

    const created = submitOffer({
      listingId: offerTarget.id,
      offeredAmountUsd: amountNum,
      acceptedQuantity: qtyNum,
      pickupAvailability,
      expectedPickupDate,
      expiryDate,
      additionalConditions: additionalConditions.trim() || 'Standard facility inspection on intake.',
      messageToUser: messageToUser.trim() || 'Ready to coordinate pickup at your convenience.',
    });

    if (created) {
      showToast({
        title: 'Offer submitted',
        description: `${created.id} for ${formatCurrency(amountNum)} sent to ${offerTarget.userName}.`,
        variant: 'success',
      });
    }
    setOfferTarget(null);
    setAdditionalConditions('');
    setMessageToUser('');
  };

  return (
    <DashboardSectionShell
      title="Available E-Waste Marketplace"
      description="Inspect user listings and submit competitive acquisition or recycling offers."
      breadcrumbs={[
        { label: 'Overview', href: '/recycler/dashboard' },
        { label: 'Available E-Waste' },
      ]}
    >
      {/* Filters & Sorting */}
      <div className="eco-card space-y-3 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search product name, brand, model, or location..."
            className="flex-1"
          />
          <FilterDropdown
            label="Sort"
            value={sortBy}
            onChange={setSortBy}
            options={[
              { label: 'Newest First', value: 'newest' },
              { label: 'Est. Value: High to Low', value: 'price_desc' },
              { label: 'Est. Value: Low to High', value: 'price_asc' },
              { label: 'Highest Quantity', value: 'qty_desc' },
            ]}
          />
        </div>
        <div className="grid gap-2.5 sm:grid-cols-3">
          <FilterDropdown
            label="Category"
            value={categoryFilter}
            onChange={setCategoryFilter}
            options={[
              { label: 'All Categories', value: 'ALL' },
              { label: 'Smartphone', value: 'Smartphone' },
              { label: 'Laptop', value: 'Laptop' },
              { label: 'Desktop', value: 'Desktop' },
              { label: 'Tablet', value: 'Tablet' },
              { label: 'TV', value: 'TV' },
              { label: 'Printer', value: 'Printer' },
            ]}
            className="w-full [&>select]:w-full"
          />
          <FilterDropdown
            label="Condition"
            value={conditionFilter}
            onChange={setConditionFilter}
            options={[
              { label: 'All Conditions', value: 'ALL' },
              { label: 'Working', value: 'Working' },
              { label: 'Minor Issues', value: 'Minor Issues' },
              { label: 'Non-Working', value: 'Non-Working' },
              { label: 'Damaged / Parts Only', value: 'Damaged / Parts Only' },
            ]}
            className="w-full [&>select]:w-full"
          />
          <FilterDropdown
            label="Location"
            value={locationFilter}
            onChange={setLocationFilter}
            options={locationOptions}
            className="w-full [&>select]:w-full"
          />
        </div>
      </div>

      {filteredAndSorted.length === 0 ? (
        <EmptyState
          title="No available e-waste listings match"
          description="Try clearing your search or category/condition filters."
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredAndSorted.map((item) => (
            <div key={item.id} className="eco-card flex flex-col overflow-hidden">
              <div className="relative h-40 w-full bg-[#F0FDF4]">
                <img
                  src={item.imageUrl}
                  alt={item.productName}
                  className="h-full w-full object-cover"
                />
                <div className="absolute left-3 top-3">
                  <StatusBadge status={item.workingCondition} />
                </div>
                <div className="absolute right-3 top-3 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-bold text-[#14532D]">
                  {item.quantity} units
                </div>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase text-[#16A34A]">{item.category}</span>
                  <span className="inline-flex items-center gap-1 text-[#64748B]">
                    <Tag className="h-3 w-3" />
                    {item.brand} {item.model}
                  </span>
                </div>

                <h3 className="mt-1.5 text-base font-bold text-[#1E293B]">{item.productName}</h3>
                <p className="mt-1 line-clamp-2 text-xs text-[#64748B]">
                  {item.damageDescription}
                </p>

                <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg bg-[#F8FAFC] p-2.5 text-xs text-[#64748B]">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#16A34A]" />
                    {item.userLocation}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-[#16A34A]" />
                    Age: {item.productAgeYears} yrs
                  </span>
                  <span className="flex items-center gap-1">
                    <Package className="h-3.5 w-3.5 text-[#16A34A]" />
                    {item.weightKg} kg
                  </span>
                  <span>Listed {formatDate(item.listingDate)}</span>
                </div>

                <div className="mt-auto flex items-center justify-between border-t border-[#E2E8F0] pt-4">
                  <div>
                    <p className="text-[11px] text-[#64748B]">Est. Value</p>
                    <p className="text-lg font-bold text-[#14532D]">
                      {formatCurrency(item.estimatedValueUsd)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setDetailTarget(item)}
                      className="eco-btn-outline px-3 py-2 text-xs"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Details
                    </button>
                    <button
                      type="button"
                      onClick={() => openOfferModal(item)}
                      className="eco-btn-primary px-3 py-2 text-xs"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Offer
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Listing Details Modal */}
      <Modal
        isOpen={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title={detailTarget?.productName ?? 'Listing Details'}
        description={
          detailTarget
            ? `${detailTarget.brand} ${detailTarget.model} • Listed by ${detailTarget.userName}`
            : ''
        }
        footer={
          detailTarget && (
            <>
              <button
                type="button"
                onClick={() => setDetailTarget(null)}
                className="eco-btn-outline"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = detailTarget;
                  setDetailTarget(null);
                  openOfferModal(target);
                }}
                className="eco-btn-primary"
              >
                Submit Recycler Offer
              </button>
            </>
          )
        }
      >
        {detailTarget && (
          <div className="space-y-4 text-xs">
            <img
              src={detailTarget.imageUrl}
              alt={detailTarget.productName}
              className="h-44 w-full rounded-xl bg-[#F0FDF4] object-cover"
            />
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#F8FAFC] p-4">
              <div>
                <span className="text-[#64748B]">Category:</span>{' '}
                <strong>{detailTarget.category}</strong>
              </div>
              <div>
                <span className="text-[#64748B]">Condition:</span>{' '}
                <strong>{detailTarget.workingCondition}</strong>
              </div>
              <div>
                <span className="text-[#64748B]">Quantity:</span>{' '}
                <strong>{detailTarget.quantity} units</strong>
              </div>
              <div>
                <span className="text-[#64748B]">Product Age:</span>{' '}
                <strong>{detailTarget.productAgeYears} years</strong>
              </div>
              <div>
                <span className="text-[#64748B]">Location:</span>{' '}
                <strong>{detailTarget.userLocation}</strong>
              </div>
              <div>
                <span className="text-[#64748B]">Est. Value:</span>{' '}
                <strong className="text-[#14532D]">
                  {formatCurrency(detailTarget.estimatedValueUsd)}
                </strong>
              </div>
            </div>
            <p className="leading-relaxed text-[#64748B]">{detailTarget.damageDescription}</p>
          </div>
        )}
      </Modal>

      {/* Offer Submission Modal */}
      <Modal
        isOpen={Boolean(offerTarget)}
        onClose={() => setOfferTarget(null)}
        title={`Submit Offer — ${offerTarget?.productName ?? ''}`}
        description={`Available quantity: ${offerTarget?.quantity ?? 0} units • Est. value: ${formatCurrency(offerTarget?.estimatedValueUsd ?? 0)}`}
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setOfferTarget(null)}
              className="eco-btn-outline"
            >
              Cancel
            </button>
            <button type="submit" form="recycler-offer-form" className="eco-btn-primary">
              Submit Offer
            </button>
          </>
        }
      >
        <form id="recycler-offer-form" onSubmit={handleOfferSubmit} className="space-y-4">
          {offerError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {offerError}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <FormInput
              label="Offered Price (USD)"
              type="number"
              min={1}
              required
              value={offeredAmountUsd}
              onChange={(e) => setOfferedAmountUsd(e.target.value)}
            />
            <FormInput
              label="Accepted Quantity"
              type="number"
              min={1}
              max={offerTarget?.quantity ?? 100}
              required
              value={acceptedQuantity}
              onChange={(e) => setAcceptedQuantity(e.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <SelectInput
              label="Pickup Availability"
              value={pickupAvailability}
              onChange={(e) => setPickupAvailability(e.target.value)}
              options={[
                { label: 'Doorstep / Dock Pickup within 48h', value: 'Doorstep / Dock Pickup within 48h' },
                { label: 'Same-Week Courier Dispatch', value: 'Same-Week Courier Dispatch' },
                { label: 'Facility Drop-off Accepted', value: 'Facility Drop-off Accepted' },
              ]}
            />
            <FormInput
              label="Expected Pickup Date"
              type="date"
              required
              value={expectedPickupDate}
              onChange={(e) => setExpectedPickupDate(e.target.value)}
            />
            <FormInput
              label="Offer Validity (Expiry)"
              type="date"
              required
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
            />
          </div>

          <FormInput
            label="Additional Conditions"
            placeholder="e.g. Drives wiped or ready for NIST 800-88 destruction"
            value={additionalConditions}
            onChange={(e) => setAdditionalConditions(e.target.value)}
          />

          <div className="space-y-1.5">
            <label htmlFor="offer-msg" className="block text-sm font-medium text-[#1E293B]">
              Message to User
            </label>
            <textarea
              id="offer-msg"
              rows={2}
              placeholder="Introduce your facility and pickup schedule..."
              value={messageToUser}
              onChange={(e) => setMessageToUser(e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#16A34A] focus:outline-none focus:ring-2 focus:ring-[#22C55E]/20"
            />
          </div>
        </form>
      </Modal>
    </DashboardSectionShell>
  );
};
