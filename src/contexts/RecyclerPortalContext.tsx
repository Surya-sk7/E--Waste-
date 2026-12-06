import React, { createContext, useCallback, useContext, useState } from 'react';
import {
  recyclerPortalService,
  RecyclerPortalStore,
} from '../services/recyclerPortalService';
import {
  ProcessingStream,
  ProcessingSubStage,
  RecyclerAccountSettings,
  RecyclerBusinessProfile,
  RecyclerSentOffer,
} from '../types';

interface SubmitOfferInput {
  listingId: string;
  offeredAmountUsd: number;
  acceptedQuantity: number;
  pickupAvailability: string;
  expectedPickupDate: string;
  expiryDate: string;
  additionalConditions: string;
  messageToUser: string;
}

interface RecyclerPortalContextValue extends RecyclerPortalStore {
  submitOffer: (input: SubmitOfferInput) => RecyclerSentOffer | null;
  withdrawOffer: (offerId: string) => void;
  confirmPickup: (pickupId: string) => void;
  assignCollector: (pickupId: string, collectorName: string) => void;
  reschedulePickup: (pickupId: string, newDate: string, newSlot: string) => void;
  cancelPickupWithReason: (pickupId: string, reason: string) => void;
  markPickupCollected: (pickupId: string) => void;
  updateProcessingItem: (
    id: string,
    updates: {
      stream: ProcessingStream;
      subStage: ProcessingSubStage;
      processingNotes: string;
      measuredWeightKg: number;
      evidenceFiles: string[];
    }
  ) => void;
  confirmProcessingComplete: (id: string) => void;
  updateBusinessProfile: (updates: Partial<RecyclerBusinessProfile>) => void;
  uploadVerificationDocument: (docType: string, fileName: string) => void;
  updateSettings: (updates: Partial<RecyclerAccountSettings>) => void;
}

const RecyclerPortalContext = createContext<RecyclerPortalContextValue | undefined>(undefined);

export const RecyclerPortalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [store, setStore] = useState<RecyclerPortalStore>(() => recyclerPortalService.loadStore());

  const commit = useCallback((updater: (prev: RecyclerPortalStore) => RecyclerPortalStore) => {
    setStore((prev) => {
      const next = updater(prev);
      recyclerPortalService.saveStore(next);
      return next;
    });
  }, []);

  const submitOffer = useCallback(
    (input: SubmitOfferInput): RecyclerSentOffer | null => {
      let created: RecyclerSentOffer | null = null;
      commit((prev) => {
        const listing = prev.availableListings.find((l) => l.id === input.listingId);
        if (!listing) return prev;
        created = {
          id: `ROF-${Math.floor(410 + Math.random() * 500)}`,
          listingId: listing.id,
          productName: listing.productName,
          userName: listing.userName,
          offeredAmountUsd: input.offeredAmountUsd,
          acceptedQuantity: input.acceptedQuantity,
          pickupAvailability: input.pickupAvailability,
          expectedPickupDate: input.expectedPickupDate,
          submittedDate: new Date().toISOString().slice(0, 10),
          offerStatus: 'Pending',
          expiryDate: input.expiryDate,
          additionalConditions: input.additionalConditions,
          messageToUser: input.messageToUser,
        };
        return {
          ...prev,
          sentOffers: [created, ...prev.sentOffers],
        };
      });
      return created;
    },
    [commit]
  );

  const withdrawOffer = useCallback(
    (offerId: string) => {
      commit((prev) => ({
        ...prev,
        sentOffers: prev.sentOffers.map((o) =>
          o.id === offerId ? { ...o, offerStatus: 'Withdrawn' } : o
        ),
      }));
    },
    [commit]
  );

  const confirmPickup = useCallback(
    (pickupId: string) => {
      commit((prev) => ({
        ...prev,
        pickups: prev.pickups.map((p) =>
          p.id === pickupId ? { ...p, status: 'Confirmed' } : p
        ),
      }));
    },
    [commit]
  );

  const assignCollector = useCallback(
    (pickupId: string, collectorName: string) => {
      commit((prev) => ({
        ...prev,
        pickups: prev.pickups.map((p) =>
          p.id === pickupId
            ? { ...p, assignedCollector: collectorName, status: 'Assigned' }
            : p
        ),
      }));
    },
    [commit]
  );

  const reschedulePickup = useCallback(
    (pickupId: string, newDate: string, newSlot: string) => {
      commit((prev) => {
        const target = prev.pickups.find((p) => p.id === pickupId);
        return {
          ...prev,
          pickups: prev.pickups.map((p) =>
            p.id === pickupId
              ? { ...p, scheduledDate: newDate, timeSlot: newSlot, status: 'Rescheduled' }
              : p
          ),
          acceptedOrders: target
            ? prev.acceptedOrders.map((ord) =>
                ord.id === target.orderId
                  ? { ...ord, pickupSchedule: `${newDate} • ${newSlot}` }
                  : ord
              )
            : prev.acceptedOrders,
        };
      });
    },
    [commit]
  );

  const cancelPickupWithReason = useCallback(
    (pickupId: string, reason: string) => {
      commit((prev) => ({
        ...prev,
        pickups: prev.pickups.map((p) =>
          p.id === pickupId ? { ...p, status: 'Cancelled', cancelReason: reason } : p
        ),
      }));
    },
    [commit]
  );

  // IMPORTANT: Marking collected moves item to Inspection Queue with confirmedCompleted = false.
  // Never automatically declare a product recycled simply because it has been collected.
  const markPickupCollected = useCallback(
    (pickupId: string) => {
      commit((prev) => {
        const pickup = prev.pickups.find((p) => p.id === pickupId);
        if (!pickup) return prev;
        const order = prev.acceptedOrders.find((o) => o.id === pickup.orderId);
        const alreadyInQueue = prev.processingItems.some((item) => item.orderId === pickup.orderId);

        const newProcessingItem =
          !alreadyInQueue && order
            ? {
                id: `PROC-${Math.floor(110 + Math.random() * 800)}`,
                orderId: order.id,
                productName: order.productName,
                category: order.category,
                quantity: order.quantity,
                measuredWeightKg: order.weightKg,
                stream: 'Refurbishable' as const,
                subStage: 'Repairable electronics' as const,
                processingNotes: 'Collected and awaiting physical facility inspection.',
                evidenceFiles: [],
                confirmedCompleted: false,
              }
            : null;

        return {
          ...prev,
          pickups: prev.pickups.map((p) =>
            p.id === pickupId ? { ...p, status: 'Collected' } : p
          ),
          acceptedOrders: prev.acceptedOrders.map((o) =>
            o.id === pickup.orderId ? { ...o, orderStatus: 'In Inspection' } : o
          ),
          processingItems: newProcessingItem
            ? [newProcessingItem, ...prev.processingItems]
            : prev.processingItems,
        };
      });
    },
    [commit]
  );

  const updateProcessingItem = useCallback(
    (
      id: string,
      updates: {
        stream: ProcessingStream;
        subStage: ProcessingSubStage;
        processingNotes: string;
        measuredWeightKg: number;
        evidenceFiles: string[];
      }
    ) => {
      commit((prev) => {
        const target = prev.processingItems.find((item) => item.id === id);
        return {
          ...prev,
          processingItems: prev.processingItems.map((item) =>
            item.id === id ? { ...item, ...updates } : item
          ),
          acceptedOrders: target
            ? prev.acceptedOrders.map((ord) =>
                ord.id === target.orderId && !target.confirmedCompleted
                  ? { ...ord, orderStatus: 'Processing' }
                  : ord
              )
            : prev.acceptedOrders,
        };
      });
    },
    [commit]
  );

  const confirmProcessingComplete = useCallback(
    (id: string) => {
      const today = new Date().toISOString().slice(0, 10);
      commit((prev) => {
        const target = prev.processingItems.find((item) => item.id === id);
        if (!target || target.confirmedCompleted) return prev;

        const finalSubStage: ProcessingSubStage =
          target.stream === 'Reusable'
            ? 'Ready for resale'
            : target.stream === 'Refurbishable'
            ? 'Refurbishment completed'
            : 'Processing confirmed';

        const certExists = prev.certificates.some((c) => c.orderNumber === target.orderId);
        const newCert = !certExists
          ? {
              certificateNumber: `ACK-${target.orderId}-${Math.floor(100 + Math.random() * 900)}`,
              orderNumber: target.orderId,
              productName: target.productName,
              productCategory: target.category,
              quantityOrWeight: `${target.quantity} units / ${target.measuredWeightKg} kg`,
              processingType: target.stream,
              completionDate: today,
              recyclerName: prev.businessProfile.businessName,
              recyclerAddress: prev.businessProfile.address,
              recyclerRegNo: prev.businessProfile.registrationNumber,
            }
          : null;

        return {
          ...prev,
          processingItems: prev.processingItems.map((item) =>
            item.id === id
              ? {
                  ...item,
                  subStage: finalSubStage,
                  confirmedCompleted: true,
                  completedAt: today,
                }
              : item
          ),
          acceptedOrders: prev.acceptedOrders.map((ord) =>
            ord.id === target.orderId ? { ...ord, orderStatus: 'Completed' } : ord
          ),
          certificates: newCert ? [newCert, ...prev.certificates] : prev.certificates,
        };
      });
    },
    [commit]
  );

  const updateBusinessProfile = useCallback(
    (updates: Partial<RecyclerBusinessProfile>) => {
      commit((prev) => ({
        ...prev,
        businessProfile: { ...prev.businessProfile, ...updates },
      }));
    },
    [commit]
  );

  const uploadVerificationDocument = useCallback(
    (docType: string, fileName: string) => {
      commit((prev) => ({
        ...prev,
        verification: {
          ...prev.verification,
          status: prev.verification.adminVerified ? 'Verified' : 'Under review',
          documents: [
            {
              id: `DOC-${Date.now()}`,
              docType,
              fileName,
              uploadedAt: new Date().toISOString().slice(0, 10),
            },
            ...prev.verification.documents,
          ],
        },
      }));
    },
    [commit]
  );

  const updateSettings = useCallback(
    (updates: Partial<RecyclerAccountSettings>) => {
      commit((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...updates },
      }));
    },
    [commit]
  );

  return (
    <RecyclerPortalContext.Provider
      value={{
        ...store,
        submitOffer,
        withdrawOffer,
        confirmPickup,
        assignCollector,
        reschedulePickup,
        cancelPickupWithReason,
        markPickupCollected,
        updateProcessingItem,
        confirmProcessingComplete,
        updateBusinessProfile,
        uploadVerificationDocument,
        updateSettings,
      }}
    >
      {children}
    </RecyclerPortalContext.Provider>
  );
};

export function useRecyclerPortal() {
  const ctx = useContext(RecyclerPortalContext);
  if (!ctx) {
    throw new Error('useRecyclerPortal must be used within RecyclerPortalProvider');
  }
  return ctx;
}
