import React, { createContext, useCallback, useContext, useState } from 'react';
import {
  buildInitialTimeline,
  userPortalService,
  UserPortalStore,
} from '../services/userPortalService';
import {
  UserAccountSettings,
  UserAddress,
  UserListing,
  UserOrder,
  UserPickup,
  UserSupportComplaint,
} from '../types';

interface UserPortalContextValue extends UserPortalStore {
  addListing: (listing: Omit<UserListing, 'id' | 'createdAt' | 'status'>) => UserListing;
  updateListing: (id: string, updates: Partial<UserListing>) => void;
  deleteListing: (id: string) => void;
  acceptOffer: (offerId: string) => UserOrder | null;
  rejectOffer: (offerId: string) => void;
  schedulePickup: (pickup: Omit<UserPickup, 'id' | 'status'>) => UserPickup;
  reschedulePickup: (pickupId: string, date: string, timeSlot: string) => void;
  cancelPickup: (pickupId: string) => void;
  simulateRecyclerConfirmProcessing: (orderId: string) => void;
  redeemReward: (title: string, cost: number) => boolean;
  addAddress: (addr: Omit<UserAddress, 'id'>) => void;
  removeAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;
  createComplaint: (
    complaint: Omit<UserSupportComplaint, 'id' | 'status' | 'createdAt'>
  ) => void;
  updateSettings: (updates: Partial<UserAccountSettings>) => void;
}

const UserPortalContext = createContext<UserPortalContextValue | undefined>(undefined);

export const UserPortalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [store, setStore] = useState<UserPortalStore>(() => userPortalService.loadStore());

  const commit = useCallback((updater: (prev: UserPortalStore) => UserPortalStore) => {
    setStore((prev) => {
      const next = updater(prev);
      userPortalService.saveStore(next);
      return next;
    });
  }, []);

  const addListing = useCallback(
    (input: Omit<UserListing, 'id' | 'createdAt' | 'status'>): UserListing => {
      const created: UserListing = {
        ...input,
        id: `LST-${Math.floor(2050 + Math.random() * 900)}`,
        createdAt: new Date().toISOString().slice(0, 10),
        status: 'Active',
      };
      commit((prev) => ({
        ...prev,
        listings: [created, ...prev.listings],
        activities: [
          {
            id: `ACT-${Date.now()}`,
            title: `Submitted listing ${created.productName} (${created.id})`,
            timestamp: 'Just now',
            category: 'listing',
          },
          ...prev.activities,
        ],
      }));
      return created;
    },
    [commit]
  );

  const updateListing = useCallback(
    (id: string, updates: Partial<UserListing>) => {
      commit((prev) => ({
        ...prev,
        listings: prev.listings.map((item) => (item.id === id ? { ...item, ...updates } : item)),
      }));
    },
    [commit]
  );

  const deleteListing = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        listings: prev.listings.filter((item) => item.id !== id),
        offers: prev.offers.filter((offer) => offer.listingId !== id),
      }));
    },
    [commit]
  );

  const acceptOffer = useCallback(
    (offerId: string): UserOrder | null => {
      let createdOrder: UserOrder | null = null;
      commit((prev) => {
        const target = prev.offers.find((o) => o.id === offerId);
        if (!target) return prev;
        const alreadyAcceptedForListing = prev.offers.some(
          (o) => o.listingId === target.listingId && o.status === 'Accepted'
        );
        if (alreadyAcceptedForListing) return prev;

        const matchingListing = prev.listings.find((l) => l.id === target.listingId);
        const nowStr = new Date().toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        });

        const timeline = buildInitialTimeline(3).map((step, idx) =>
          idx === 2 ? { ...step, confirmed: true, confirmedAt: nowStr } : step
        );

        createdOrder = {
          id: `ORD-${Math.floor(8810 + Math.random() * 900)}`,
          listingId: target.listingId,
          productName: target.listingName,
          category: matchingListing?.category ?? 'Other electronics',
          recyclerId: target.recyclerId,
          recyclerName: target.recyclerName,
          acceptedPriceUsd: target.offeredPriceUsd,
          pickupDate: 'Pending Scheduling',
          weightKg: matchingListing?.estimatedWeightKg ?? 2.0,
          disposalOutcome:
            matchingListing?.disposalPreference === 'Recycle' ? 'Recycled' : 'Refurbished',
          status: 'Offer Accepted',
          recyclerConfirmedProcessing: false,
          createdAt: new Date().toISOString().slice(0, 10),
          timeline,
        };

        return {
          ...prev,
          offers: prev.offers.map((o) => {
            if (o.listingId !== target.listingId) return o;
            return o.id === offerId
              ? { ...o, status: 'Accepted' as const }
              : { ...o, status: 'Rejected' as const };
          }),
          listings: prev.listings.map((l) =>
            l.id === target.listingId ? { ...l, status: 'Accepted' } : l
          ),
          orders: createdOrder ? [createdOrder, ...prev.orders] : prev.orders,
          activities: [
            {
              id: `ACT-${Date.now()}`,
              title: `Accepted $${target.offeredPriceUsd} offer from ${target.recyclerName}`,
              timestamp: 'Just now',
              category: 'offer',
            },
            ...prev.activities,
          ],
        };
      });
      return createdOrder;
    },
    [commit]
  );

  const rejectOffer = useCallback(
    (offerId: string) => {
      commit((prev) => ({
        ...prev,
        offers: prev.offers.map((o) =>
          o.id === offerId ? { ...o, status: 'Rejected' as const } : o
        ),
      }));
    },
    [commit]
  );

  const schedulePickup = useCallback(
    (input: Omit<UserPickup, 'id' | 'status'>): UserPickup => {
      const created: UserPickup = {
        ...input,
        id: `PKP-${Math.floor(510 + Math.random() * 450)}`,
        status: 'Scheduled',
      };
      const nowStr = new Date().toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      });

      commit((prev) => ({
        ...prev,
        pickups: [created, ...prev.pickups],
        orders: prev.orders.map((ord) => {
          if (ord.id !== input.orderId) return ord;
          return {
            ...ord,
            pickupDate: input.date,
            status: 'Pickup Scheduled',
            timeline: ord.timeline.map((step) =>
              step.key === 'pickup_scheduled'
                ? { ...step, confirmed: true, confirmedAt: nowStr }
                : step
            ),
          };
        }),
        activities: [
          {
            id: `ACT-${Date.now()}`,
            title: `Scheduled pickup ${created.id} for ${created.date}`,
            timestamp: 'Just now',
            category: 'pickup',
          },
          ...prev.activities,
        ],
      }));
      return created;
    },
    [commit]
  );

  const reschedulePickup = useCallback(
    (pickupId: string, date: string, timeSlot: string) => {
      commit((prev) => {
        const target = prev.pickups.find((p) => p.id === pickupId);
        return {
          ...prev,
          pickups: prev.pickups.map((p) =>
            p.id === pickupId ? { ...p, date, timeSlot, status: 'Rescheduled' } : p
          ),
          orders: target
            ? prev.orders.map((ord) =>
                ord.id === target.orderId ? { ...ord, pickupDate: date } : ord
              )
            : prev.orders,
        };
      });
    },
    [commit]
  );

  const cancelPickup = useCallback(
    (pickupId: string) => {
      commit((prev) => ({
        ...prev,
        pickups: prev.pickups.map((p) =>
          p.id === pickupId ? { ...p, status: 'Cancelled' } : p
        ),
      }));
    },
    [commit]
  );

  const simulateRecyclerConfirmProcessing = useCallback(
    (orderId: string) => {
      const nowStr = new Date().toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      });
      commit((prev) => ({
        ...prev,
        orders: prev.orders.map((ord) => {
          if (ord.id !== orderId) return ord;
          const certId = ord.certificateId ?? `ACK-${Math.floor(9930 + Math.random() * 900)}`;
          return {
            ...ord,
            status: 'Completed',
            recyclerConfirmedProcessing: true,
            certificateId: certId,
            timeline: ord.timeline.map((step) =>
              step.confirmed ? step : { ...step, confirmed: true, confirmedAt: nowStr }
            ),
          };
        }),
        rewardPoints: prev.rewardPoints + 250,
        rewardHistory: [
          {
            id: `RWD-${Date.now()}`,
            title: `Confirmed Processing Bonus — ${orderId}`,
            pointsDelta: 250,
            type: 'Earned',
            date: new Date().toISOString().slice(0, 10),
            note: 'Sample EcoPoints awarded after recycler processing confirmation',
          },
          ...prev.rewardHistory,
        ],
        activities: [
          {
            id: `ACT-${Date.now()}`,
            title: `Recycler confirmed processing on ${orderId}; acknowledgement generated`,
            timestamp: 'Just now',
            category: 'order',
          },
          ...prev.activities,
        ],
      }));
    },
    [commit]
  );

  const redeemReward = useCallback(
    (title: string, cost: number): boolean => {
      let success = false;
      commit((prev) => {
        if (prev.rewardPoints < cost) return prev;
        success = true;
        return {
          ...prev,
          rewardPoints: prev.rewardPoints - cost,
          rewardHistory: [
            {
              id: `RWD-${Date.now()}`,
              title: `Redeemed: ${title}`,
              pointsDelta: -cost,
              type: 'Redeemed',
              date: new Date().toISOString().slice(0, 10),
              note: 'Sample reward redemption (illustrative)',
            },
            ...prev.rewardHistory,
          ],
          activities: [
            {
              id: `ACT-${Date.now()}`,
              title: `Redeemed ${cost} sample EcoPoints for ${title}`,
              timestamp: 'Just now',
              category: 'reward',
            },
            ...prev.activities,
          ],
        };
      });
      return success;
    },
    [commit]
  );

  const addAddress = useCallback(
    (addr: Omit<UserAddress, 'id'>) => {
      commit((prev) => {
        const created: UserAddress = { ...addr, id: `ADDR-${Date.now()}` };
        const existing = addr.isDefault
          ? prev.addresses.map((a) => ({ ...a, isDefault: false }))
          : prev.addresses;
        return { ...prev, addresses: [...existing, created] };
      });
    },
    [commit]
  );

  const removeAddress = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        addresses: prev.addresses.filter((a) => a.id !== id),
      }));
    },
    [commit]
  );

  const setDefaultAddress = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        addresses: prev.addresses.map((a) => ({ ...a, isDefault: a.id === id })),
      }));
    },
    [commit]
  );

  const createComplaint = useCallback(
    (input: Omit<UserSupportComplaint, 'id' | 'status' | 'createdAt'>) => {
      const created: UserSupportComplaint = {
        ...input,
        id: `CMP-${Math.floor(310 + Math.random() * 600)}`,
        status: 'Open',
        createdAt: new Date().toISOString().slice(0, 10),
      };
      commit((prev) => ({
        ...prev,
        complaints: [created, ...prev.complaints],
      }));
    },
    [commit]
  );

  const updateSettings = useCallback(
    (updates: Partial<UserAccountSettings>) => {
      commit((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...updates },
      }));
    },
    [commit]
  );

  return (
    <UserPortalContext.Provider
      value={{
        ...store,
        addListing,
        updateListing,
        deleteListing,
        acceptOffer,
        rejectOffer,
        schedulePickup,
        reschedulePickup,
        cancelPickup,
        simulateRecyclerConfirmProcessing,
        redeemReward,
        addAddress,
        removeAddress,
        setDefaultAddress,
        createComplaint,
        updateSettings,
      }}
    >
      {children}
    </UserPortalContext.Provider>
  );
};

export function useUserPortal() {
  const ctx = useContext(UserPortalContext);
  if (!ctx) {
    throw new Error('useUserPortal must be used within UserPortalProvider');
  }
  return ctx;
}
