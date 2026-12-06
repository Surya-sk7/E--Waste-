import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Info,
  MapPin,
  ShieldCheck,
  Star,
  Truck,
  XCircle,
} from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ConfirmationDialog } from '../../components/common/ConfirmationDialog';
import { DashboardSectionShell } from '../../components/common/DashboardSectionShell';
import { EmptyState } from '../../components/common/EmptyState';
import { FilterDropdown } from '../../components/common/FilterDropdown';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useUserPortal } from '../../contexts/UserPortalContext';
import { useToast } from '../../hooks/useToast';
import { UserOffer } from '../../types';
import { formatCurrency, formatDate } from '../../utils/formatters';

export const UserOffersPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { offers, listings, acceptOffer, rejectOffer } = useUserPortal();
  const { showToast } = useToast();

  const [listingFilter, setListingFilter] = useState(searchParams.get('listing') ?? 'ALL');
  const [confirmAccept, setConfirmAccept] = useState<UserOffer | null>(null);

  const listingOptions = useMemo(() => {
    const ids = Array.from(new Set(offers.map((o) => o.listingId)));
    return [
      { label: 'All Listings', value: 'ALL' },
      ...ids.map((id) => {
        const match = listings.find((l) => l.id === id);
        return { label: `${id} — ${match?.productName ?? 'Listing'}`, value: id };
      }),
    ];
  }, [offers, listings]);

  const groupedByListing = useMemo(() => {
    const visible =
      listingFilter === 'ALL' ? offers : offers.filter((o) => o.listingId === listingFilter);
    const groups: Record<string, UserOffer[]> = {};
    visible.forEach((offer) => {
      if (!groups[offer.listingId]) groups[offer.listingId] = [];
      groups[offer.listingId].push(offer);
    });
    return Object.entries(groups);
  }, [offers, listingFilter]);

  const handleConfirmAccept = () => {
    if (!confirmAccept) return;
    const createdOrder = acceptOffer(confirmAccept.id);
    if (createdOrder) {
      showToast({
        title: 'Offer accepted & order created',
        description: `Order ${createdOrder.id} created with ${confirmAccept.recyclerName}.`,
        variant: 'success',
      });
      navigate(`/user/orders/${createdOrder.id}`);
    }
  };

  return (
    <DashboardSectionShell
      title="Recycler Offers"
      description="Compare competing offers side-by-side and accept one offer per listing."
      breadcrumbs={[
        { label: 'Overview', href: '/user/dashboard' },
        { label: 'Recycler Offers' },
      ]}
      actions={
        <FilterDropdown
          label="Filter by listing"
          value={listingFilter}
          onChange={setListingFilter}
          options={listingOptions}
        />
      }
    >
      {groupedByListing.length === 0 ? (
        <EmptyState
          title="No recycler offers found"
          description="Submit an e-waste listing to start receiving offers from recyclers."
          action={
            <Link to="/user/listings/create" className="eco-btn-primary">
              Add E-Waste Listing
            </Link>
          }
        />
      ) : (
        <div className="space-y-8">
          {groupedByListing.map(([listingId, groupOffers]) => {
            const hasAccepted = groupOffers.some((o) => o.status === 'Accepted');
            return (
              <div key={listingId} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-[#16A34A]">{listingId}</span>
                    <h3 className="text-lg font-bold text-[#1E293B]">
                      {groupOffers[0].listingName}
                    </h3>
                  </div>
                  <span className="rounded-full bg-[#F0FDF4] px-3 py-1 text-xs font-semibold text-[#14532D]">
                    {hasAccepted
                      ? 'Offer Accepted (Locked)'
                      : `${groupOffers.length} competing offers`}
                  </span>
                </div>

                <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {groupOffers.map((offer) => {
                    const isPending = offer.status === 'Pending';
                    return (
                      <div key={offer.id} className="eco-card flex flex-col justify-between p-5">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h4 className="text-sm font-bold text-[#1E293B]">
                                {offer.recyclerName}
                              </h4>
                              <div className="mt-1 flex items-center gap-2">
                                {offer.isVerifiedBusiness ? (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#14532D]">
                                    <ShieldCheck className="h-3.5 w-3.5 text-[#16A34A]" />
                                    Verified Business
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700">
                                    <Info className="h-3.5 w-3.5" />
                                    Demo Partner
                                  </span>
                                )}
                                <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#1E293B]">
                                  <Star className="h-3 w-3 fill-[#22C55E] text-[#22C55E]" />
                                  {offer.rating.toFixed(1)}
                                </span>
                              </div>
                            </div>
                            <StatusBadge status={offer.status} />
                          </div>

                          <div className="mt-4 rounded-xl bg-[#F0FDF4] p-3.5">
                            <p className="text-[11px] font-medium text-[#64748B]">Offered Price</p>
                            <p className="text-2xl font-extrabold text-[#14532D]">
                              {formatCurrency(offer.offeredPriceUsd)}
                            </p>
                          </div>

                          <dl className="mt-4 space-y-2 text-xs">
                            <div className="flex justify-between">
                              <dt className="text-[#64748B]">Accepted Category</dt>
                              <dd className="font-semibold text-[#1E293B]">
                                {offer.acceptedCategory}
                              </dd>
                            </div>
                            <div className="flex justify-between">
                              <dt className="flex items-center gap-1 text-[#64748B]">
                                <MapPin className="h-3.5 w-3.5 text-[#16A34A]" />
                                Distance
                              </dt>
                              <dd className="font-semibold text-[#1E293B]">{offer.distanceKm} km</dd>
                            </div>
                            <div className="flex justify-between">
                              <dt className="flex items-center gap-1 text-[#64748B]">
                                <Truck className="h-3.5 w-3.5 text-[#16A34A]" />
                                Est. Pickup
                              </dt>
                              <dd className="font-semibold text-[#1E293B]">
                                {offer.estimatedPickupTime}
                              </dd>
                            </div>
                            <div className="flex justify-between">
                              <dt className="flex items-center gap-1 text-[#64748B]">
                                <Clock className="h-3.5 w-3.5 text-[#16A34A]" />
                                Expires
                              </dt>
                              <dd className="font-semibold text-[#1E293B]">
                                {formatDate(offer.expiresAt)}
                              </dd>
                            </div>
                          </dl>
                        </div>

                        <div className="mt-5 space-y-2 border-t border-[#E2E8F0] pt-4">
                          <Link
                            to={`/recyclers/${offer.recyclerId}`}
                            className="eco-btn-outline w-full py-2 text-xs"
                          >
                            View Recycler Profile
                          </Link>

                          {isPending && !hasAccepted && (
                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() => setConfirmAccept(offer)}
                                className="eco-btn-primary py-2 text-xs"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Accept Offer
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  rejectOffer(offer.id);
                                  showToast({
                                    title: 'Offer rejected',
                                    description: `Declined offer from ${offer.recyclerName}.`,
                                    variant: 'info',
                                  });
                                }}
                                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                Reject
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmationDialog
        isOpen={Boolean(confirmAccept)}
        onClose={() => setConfirmAccept(null)}
        onConfirm={handleConfirmAccept}
        title="Confirm Accepting Recycler Offer"
        message={
          confirmAccept
            ? `Accept ${formatCurrency(confirmAccept.offeredPriceUsd)} from ${confirmAccept.recyclerName} for "${confirmAccept.listingName}"? Only one offer can be accepted per listing; competing offers will automatically be declined.`
            : ''
        }
        confirmLabel="Accept Offer & Create Order"
      />
    </DashboardSectionShell>
  );
};
