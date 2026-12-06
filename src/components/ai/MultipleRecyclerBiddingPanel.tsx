import React, { useState } from 'react';
import { CheckCircle2, Info, PlusCircle, Star } from 'lucide-react';
import { ConfirmationDialog } from '../common/ConfirmationDialog';
import { StatusBadge } from '../common/StatusBadge';
import { useNotifications } from '../../hooks/useNotifications';
import { useToast } from '../../hooks/useToast';
import { formatCurrency } from '../../utils/formatters';

interface BidOffer {
  id: string;
  recyclerName: string;
  isVerified: boolean;
  offerAmountUsd: number;
  distanceKm: number;
  pickupTime: string;
  rating: number;
  status: 'Open' | 'Accepted' | 'Declined';
}

const INITIAL_BIDS: BidOffer[] = [
  {
    id: 'BID-101',
    recyclerName: 'GreenCore Circular Refineries (Demo)',
    isVerified: false,
    offerAmountUsd: 615,
    distanceKm: 42,
    pickupTime: 'Tomorrow 10:00 AM',
    rating: 4.9,
    status: 'Open',
  },
  {
    id: 'BID-102',
    recyclerName: 'Pacific Volt Battery & PCB Lab (Demo)',
    isVerified: false,
    offerAmountUsd: 585,
    distanceKm: 19,
    pickupTime: 'Today 04:00 PM',
    rating: 4.8,
    status: 'Open',
  },
  {
    id: 'BID-103',
    recyclerName: 'Midwest ReCompute & ITAD (Demo)',
    isVerified: false,
    offerAmountUsd: 640,
    distanceKm: 118,
    pickupTime: 'In 2 Days 09:00 AM',
    rating: 4.7,
    status: 'Open',
  },
];

export const MultipleRecyclerBiddingPanel: React.FC = () => {
  const { showToast } = useToast();
  const { addNotification } = useNotifications();
  const [bids, setBids] = useState<BidOffer[]>(INITIAL_BIDS);
  const [confirmBid, setConfirmBid] = useState<BidOffer | null>(null);

  const hasAccepted = bids.some((b) => b.status === 'Accepted');

  const handleSimulateNewBid = () => {
    const newBid: BidOffer = {
      id: `BID-${Math.floor(110 + Math.random() * 80)}`,
      recyclerName: 'Cascadia EcoSmelt Partners (Demo)',
      isVerified: false,
      offerAmountUsd: 625 + Math.floor(Math.random() * 45),
      distanceKm: 54,
      pickupTime: 'Tomorrow 02:00 PM',
      rating: 4.6,
      status: 'Open',
    };
    setBids((prev) => [newBid, ...prev]);
    addNotification({
      title: 'New Recycler Offer Received',
      message: `${newBid.recyclerName} placed a $${newBid.offerAmountUsd} bid on your listing.`,
      category: 'New Offer',
      type: 'success',
    });
    showToast({
      title: 'Simulated recycler bid added',
      description: `${newBid.recyclerName} offered $${newBid.offerAmountUsd}.`,
      variant: 'info',
    });
  };

  const handleAcceptBid = () => {
    if (!confirmBid) return;
    setBids((prev) =>
      prev.map((b) =>
        b.id === confirmBid.id ? { ...b, status: 'Accepted' } : { ...b, status: 'Declined' }
      )
    );
    addNotification({
      title: 'Offer Accepted',
      message: `Accepted $${confirmBid.offerAmountUsd} from ${confirmBid.recyclerName}.`,
      category: 'Offer Accepted',
      type: 'success',
    });
    showToast({
      title: 'Offer accepted',
      description: `Selected ${confirmBid.recyclerName} (${formatCurrency(confirmBid.offerAmountUsd)}).`,
      variant: 'success',
    });
    setConfirmBid(null);
  };

  return (
    <div className="eco-card space-y-5 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-[#1E293B]">
            Multiple Recycler Bidding Comparison
          </h3>
          <p className="text-xs text-[#64748B]">
            Sample listing: MacBook Pro 16&quot; M1 Max — compare competing offers and accept one.
          </p>
        </div>
        {!hasAccepted && (
          <button type="button" onClick={handleSimulateNewBid} className="eco-btn-outline text-xs">
            <PlusCircle className="h-3.5 w-3.5" />
            Simulate New Recycler Bid
          </button>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {bids.map((bid) => (
          <div key={bid.id} className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <div>
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-bold text-[#1E293B]">{bid.recyclerName}</p>
                <StatusBadge status={bid.status} />
              </div>

              <div className="mt-2 flex items-center gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-0.5 font-semibold text-amber-800">
                  <Info className="h-3 w-3" />
                  {bid.isVerified ? 'Verified' : 'Demo Partner'}
                </span>
                <span className="inline-flex items-center gap-0.5 font-semibold text-[#14532D]">
                  <Star className="h-3 w-3 fill-[#22C55E] text-[#22C55E]" />
                  {bid.rating.toFixed(1)}
                </span>
              </div>

              <p className="mt-3 text-2xl font-extrabold text-[#14532D]">
                {formatCurrency(bid.offerAmountUsd)}
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                Distance: <strong>{bid.distanceKm} km</strong>
              </p>
              <p className="text-xs text-[#64748B]">
                Pickup: <strong>{bid.pickupTime}</strong>
              </p>
            </div>

            {bid.status === 'Open' && !hasAccepted && (
              <button
                type="button"
                onClick={() => setConfirmBid(bid)}
                className="eco-btn-primary mt-4 w-full py-2 text-xs"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Accept Offer
              </button>
            )}
          </div>
        ))}
      </div>

      <ConfirmationDialog
        isOpen={Boolean(confirmBid)}
        onClose={() => setConfirmBid(null)}
        onConfirm={handleAcceptBid}
        title="Confirm Accepting Recycler Bid"
        message={
          confirmBid
            ? `Accept ${formatCurrency(confirmBid.offerAmountUsd)} from ${confirmBid.recyclerName}? Competing bids will be declined.`
            : ''
        }
        confirmLabel="Accept Offer"
      />
    </div>
  );
};
