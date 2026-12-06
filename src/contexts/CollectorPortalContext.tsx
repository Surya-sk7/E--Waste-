import React, { createContext, useCallback, useContext, useState } from 'react';
import {
  collectorPortalService,
  CollectorPortalStore,
} from '../services/collectorPortalService';
import {
  CollectorAssignmentStatus,
  CollectorPartnerProfile,
  CollectorPartnerSettings,
  CollectorVerificationRecord,
} from '../types';

interface SubmitVerificationInput {
  assignmentId: string;
  orderIdConfirmed: boolean;
  capturedImageUrl?: string;
  confirmedQuantity: number;
  pickupCondition: CollectorVerificationRecord['pickupCondition'];
  collectionNotes: string;
  customerConfirmationName: string;
  outcome: CollectorVerificationRecord['outcome'];
  failureReason?: string;
}

interface CollectorPortalContextValue extends CollectorPortalStore {
  acceptAssignment: (id: string) => void;
  rejectAssignment: (id: string, reason: string) => void;
  submitPickupVerification: (input: SubmitVerificationInput) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  updateProfile: (updates: Partial<CollectorPartnerProfile>) => void;
  updateSettings: (updates: Partial<CollectorPartnerSettings>) => void;
}

const CollectorPortalContext = createContext<CollectorPortalContextValue | undefined>(undefined);

export const CollectorPortalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [store, setStore] = useState<CollectorPortalStore>(() =>
    collectorPortalService.loadStore()
  );

  const commit = useCallback((updater: (prev: CollectorPortalStore) => CollectorPortalStore) => {
    setStore((prev) => {
      const next = updater(prev);
      collectorPortalService.saveStore(next);
      return next;
    });
  }, []);

  const acceptAssignment = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        assignments: prev.assignments.map((a) =>
          a.id === id ? { ...a, status: 'Accepted' } : a
        ),
        notifications: [
          {
            id: `CNOT-${Date.now()}`,
            title: `Assignment ${id} Accepted`,
            message: 'Route added to your active pickup schedule.',
            category: 'Assignment',
            timestamp: 'Just now',
            read: false,
          },
          ...prev.notifications,
        ],
      }));
    },
    [commit]
  );

  const rejectAssignment = useCallback(
    (id: string, reason: string) => {
      commit((prev) => ({
        ...prev,
        assignments: prev.assignments.map((a) =>
          a.id === id ? { ...a, status: 'Rejected', rejectionReason: reason } : a
        ),
      }));
    },
    [commit]
  );

  const submitPickupVerification = useCallback(
    (input: SubmitVerificationInput) => {
      const outcomeToStatus: Record<
        CollectorVerificationRecord['outcome'],
        CollectorAssignmentStatus
      > = {
        'Pickup completed': 'Completed',
        'Customer unavailable': 'Customer Unavailable',
        'Product unavailable': 'Product Unavailable',
        'Pickup failed': 'Pickup Failed',
      };

      const nowStr = new Date().toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      });

      commit((prev) => {
        const target = prev.assignments.find((a) => a.id === input.assignmentId);
        const nextStatus = outcomeToStatus[input.outcome];

        const newPayout =
          target && input.outcome === 'Pickup completed'
            ? {
                id: `PAY-${Math.floor(410 + Math.random() * 500)}`,
                assignmentId: target.id,
                orderId: target.orderId,
                productName: target.productName,
                completedDate: new Date().toISOString().slice(0, 10),
                amountUsd: target.payoutUsd,
                status: 'Pending (Demo)' as const,
              }
            : null;

        return {
          ...prev,
          assignments: prev.assignments.map((a) =>
            a.id === input.assignmentId
              ? {
                  ...a,
                  status: nextStatus,
                  verification: {
                    orderIdConfirmed: input.orderIdConfirmed,
                    capturedImageUrl: input.capturedImageUrl,
                    confirmedQuantity: input.confirmedQuantity,
                    pickupCondition: input.pickupCondition,
                    collectionNotes: input.collectionNotes,
                    customerConfirmationName: input.customerConfirmationName,
                    outcome: input.outcome,
                    failureReason: input.failureReason,
                    verifiedAt: nowStr,
                  },
                }
              : a
          ),
          payouts: newPayout ? [newPayout, ...prev.payouts] : prev.payouts,
          notifications: [
            {
              id: `CNOT-${Date.now()}`,
              title: `${input.outcome} (${input.assignmentId})`,
              message:
                input.outcome === 'Pickup completed'
                  ? `Collection verified and logged for ${target?.orderId ?? input.assignmentId}.`
                  : `Recorded status "${input.outcome}": ${input.failureReason ?? 'See notes.'}`,
              category: 'Pickup',
              timestamp: 'Just now',
              read: false,
            },
            ...prev.notifications,
          ],
        };
      });
    },
    [commit]
  );

  const markNotificationRead = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
      }));
    },
    [commit]
  );

  const markAllNotificationsRead = useCallback(() => {
    commit((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, [commit]);

  const updateProfile = useCallback(
    (updates: Partial<CollectorPartnerProfile>) => {
      commit((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...updates },
      }));
    },
    [commit]
  );

  const updateSettings = useCallback(
    (updates: Partial<CollectorPartnerSettings>) => {
      commit((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...updates },
      }));
    },
    [commit]
  );

  return (
    <CollectorPortalContext.Provider
      value={{
        ...store,
        acceptAssignment,
        rejectAssignment,
        submitPickupVerification,
        markNotificationRead,
        markAllNotificationsRead,
        updateProfile,
        updateSettings,
      }}
    >
      {children}
    </CollectorPortalContext.Provider>
  );
};

export function useCollectorPortal() {
  const ctx = useContext(CollectorPortalContext);
  if (!ctx) {
    throw new Error('useCollectorPortal must be used within CollectorPortalProvider');
  }
  return ctx;
}
