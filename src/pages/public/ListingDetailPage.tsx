import React, { useState } from 'react';
import { ArrowLeft, Leaf, MapPin, Package, Scale, ShieldAlert, Sparkles, Tag } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { EmptyState } from '../../components/common/EmptyState';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FormInput } from '../../components/forms/FormInput';
import { MOCK_LISTINGS } from '../../data/mockData';
import { useToast } from '../../hooks/useToast';
import { formatCurrency, formatDate, formatWeight } from '../../utils/formatters';

export const ListingDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { showToast } = useToast();
  const [offerModalOpen, setOfferModalOpen] = useState(false);
  const [bidAmount, setBidAmount] = useState('');

  const listing = MOCK_LISTINGS.find((item) => item.id === id);

  if (!listing) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <EmptyState
          title="Listing not found"
          description="This e-waste listing may have been completed or removed."
          action={
            <Link to="/marketplace" className="eco-btn-primary">
              Back to Marketplace
            </Link>
          }
        />
      </div>
    );
  }

  const handleOfferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setOfferModalOpen(false);
    showToast({
      title: 'Offer submitted',
      description: `Your offer of ${formatCurrency(Number(bidAmount || listing.estimatedValueUsd))} has been sent to ${listing.sellerName}.`,
      variant: 'success',
    });
    setBidAmount('');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: 'Marketplace', href: '/marketplace' },
          { label: listing.id },
        ]}
      />

      <Link
        to="/marketplace"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#14532D]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Marketplace
      </Link>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="eco-card overflow-hidden">
            <img
              src={listing.imageUrl}
              alt={listing.title}
              className="h-80 w-full bg-[#F0FDF4] object-cover"
            />
          </div>

          <div className="eco-card p-6">
            <h2 className="text-lg font-bold text-[#1E293B]">Asset Description &amp; Notes</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#64748B]">{listing.description}</p>

            <div className="mt-6 border-t border-[#E2E8F0] pt-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-[#1E293B]">
                <ShieldAlert className="h-4 w-4 text-amber-600" />
                Hazardous Components Flagged
              </h3>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {listing.hazardousComponents.map((comp) => (
                  <span
                    key={comp}
                    className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800"
                  >
                    {comp}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-5 lg:col-span-5">
          <div className="eco-card p-6">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={listing.status} />
              <StatusBadge status={listing.condition} />
              <span className="inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-xs font-semibold text-[#1E293B]">
                <Tag className="h-3 w-3 text-[#16A34A]" />
                {listing.brand}
              </span>
            </div>
            <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-[#16A34A]">
              {listing.category}
            </p>
            <h1 className="mt-1 text-2xl font-bold text-[#1E293B]">{listing.title}</h1>

            <div className="mt-5 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-[#14532D]">
                <Sparkles className="h-4 w-4 text-[#16A34A]" />
                AI Valuation Estimate
              </p>
              <p className="mt-1 text-3xl font-extrabold text-[#14532D]">
                {formatCurrency(listing.estimatedValueUsd)}
              </p>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Expected market range: {listing.aiValuationRange}
              </p>
            </div>

            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2.5">
                <dt className="flex items-center gap-2 text-[#64748B]">
                  <Package className="h-4 w-4 text-[#16A34A]" />
                  Quantity
                </dt>
                <dd className="font-semibold text-[#1E293B]">{listing.quantity} units</dd>
              </div>
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2.5">
                <dt className="flex items-center gap-2 text-[#64748B]">
                  <Scale className="h-4 w-4 text-[#16A34A]" />
                  Estimated Weight
                </dt>
                <dd className="font-semibold text-[#1E293B]">
                  {formatWeight(listing.estimatedWeightKg)}
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2.5">
                <dt className="flex items-center gap-2 text-[#64748B]">
                  <Leaf className="h-4 w-4 text-[#16A34A]" />
                  CO₂e Avoided
                </dt>
                <dd className="font-semibold text-[#14532D]">{listing.co2SavedKg} kg</dd>
              </div>
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2.5">
                <dt className="flex items-center gap-2 text-[#64748B]">
                  <MapPin className="h-4 w-4 text-[#16A34A]" />
                  Pickup Location
                </dt>
                <dd className="font-semibold text-[#1E293B]">{listing.location}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#64748B]">Listed By</dt>
                <dd className="font-semibold text-[#1E293B]">
                  {listing.sellerName} ({formatDate(listing.createdAt)})
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setBidAmount(String(listing.estimatedValueUsd));
                  setOfferModalOpen(true);
                }}
                className="eco-btn-primary w-full"
              >
                Submit Recycler Offer
              </button>
              <Link to="/recyclers" className="eco-btn-outline w-full">
                Find Nearby Recyclers
              </Link>
            </div>
          </div>
        </div>
      </div>

      <Modal
        isOpen={offerModalOpen}
        onClose={() => setOfferModalOpen(false)}
        title="Submit Recovery Offer"
        description={`Propose a pickup & recovery quote for ${listing.title}`}
        footer={
          <>
            <button
              type="button"
              onClick={() => setOfferModalOpen(false)}
              className="eco-btn-outline"
            >
              Cancel
            </button>
            <button type="submit" form="offer-form" className="eco-btn-primary">
              Send Offer
            </button>
          </>
        }
      >
        <form id="offer-form" onSubmit={handleOfferSubmit} className="space-y-4">
          <FormInput
            label="Offer Amount (USD)"
            type="number"
            required
            value={bidAmount}
            onChange={(e) => setBidAmount(e.target.value)}
            helperText={`AI Suggested Range: ${listing.aiValuationRange}`}
          />
        </form>
      </Modal>
    </div>
  );
};
