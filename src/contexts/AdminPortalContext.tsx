import React, { createContext, useCallback, useContext, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { adminPortalService, AdminPortalStore } from '../services/adminPortalService';
import {
  AdminAuditLog,
  AdminManagedRecycler,
  AdminManagedUser,
  AdminPlatformSettings,
  AdminProcessingStage,
} from '../types';

interface AdminPortalContextValue extends AdminPortalStore {
  updateUser: (id: string, updates: Partial<AdminManagedUser>) => void;
  toggleUserSuspension: (id: string) => void;
  updateRecyclerStatus: (
    id: string,
    nextStatus: AdminManagedRecycler['verificationStatus'],
    reason?: string,
    expiryDate?: string
  ) => void;
  approveCollector: (id: string) => void;
  suspendCollector: (id: string) => void;
  assignCollectorRecycler: (id: string, recyclerName: string) => void;
  moderateListing: (
    id: string,
    status: 'Approved' | 'Rejected' | 'Removed',
    reason: string
  ) => void;
  flagOfferSuspicious: (id: string, note: string) => void;
  adjustOrderPriceAudited: (orderId: string, newPriceUsd: number, reason: string) => void;
  resolveOrderDispute: (orderId: string, note: string) => void;
  assignPickupCollector: (pickupId: string, collectorName: string) => void;
  rescheduleAdminPickup: (pickupId: string, date: string, slot: string) => void;
  cancelAdminPickup: (pickupId: string, reason: string) => void;
  updateProcessingClassification: (
    id: string,
    classification: AdminProcessingStage,
    auditNotes: string
  ) => void;
  verifyCertificateOrder: (certId: string) => void;
  revokeCertificate: (certId: string, reason: string) => void;
  addRewardRule: (name: string, category: string, pointsAwarded: number) => void;
  toggleRewardRule: (id: string) => void;
  addBadge: (name: string, thresholdPoints: number, description: string) => void;
  clearFlaggedRewardTx: (id: string) => void;
  updateComplaint: (
    id: string,
    updates: {
      status?: 'Open' | 'Assigned' | 'Escalated' | 'Resolved';
      assignedTo?: string;
      adminResponse?: string;
    }
  ) => void;
  updatePlatformSettings: (updates: Partial<AdminPlatformSettings>) => void;
}

const AdminPortalContext = createContext<AdminPortalContextValue | undefined>(undefined);

function nowFormatted(): string {
  return new Date().toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export const AdminPortalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [store, setStore] = useState<AdminPortalStore>(() => adminPortalService.loadStore());

  const adminIdentity = user
    ? `${user.name} (${user.email})`
    : 'Arjun Patel (admin@ecoexchange.ai)';

  const commit = useCallback(
    (
      updater: (prev: AdminPortalStore) => {
        next: AdminPortalStore;
        audit?: Omit<AdminAuditLog, 'id' | 'adminIdentity' | 'timestamp'>;
      }
    ) => {
      setStore((prev) => {
        const { next, audit } = updater(prev);
        const withLog: AdminPortalStore = audit
          ? {
              ...next,
              auditLogs: [
                {
                  ...audit,
                  id: `AUD-${Date.now().toString().slice(-5)}`,
                  adminIdentity,
                  timestamp: nowFormatted(),
                },
                ...next.auditLogs,
              ],
            }
          : next;
        adminPortalService.saveStore(withLog);
        return withLog;
      });
    },
    [adminIdentity]
  );

  const updateUser = useCallback(
    (id: string, updates: Partial<AdminManagedUser>) => {
      commit((prev) => {
        const target = prev.users.find((u) => u.id === id);
        return {
          next: {
            ...prev,
            users: prev.users.map((u) => (u.id === id ? { ...u, ...updates } : u)),
          },
          audit: {
            actionPerformed: 'Edited User Profile',
            relatedRecord: `${id} (${target?.name ?? ''})`,
          },
        };
      });
    },
    [commit]
  );

  const toggleUserSuspension = useCallback(
    (id: string) => {
      commit((prev) => {
        const target = prev.users.find((u) => u.id === id);
        if (!target) return { next: prev };
        const updatedStatus = target.status === 'Active' ? 'Suspended' : 'Active';
        return {
          next: {
            ...prev,
            users: prev.users.map((u) => (u.id === id ? { ...u, status: updatedStatus } : u)),
          },
          audit: {
            actionPerformed:
              updatedStatus === 'Suspended' ? 'Suspended User Account' : 'Reactivated User Account',
            relatedRecord: `${id} (${target.name})`,
            previousStatus: target.status,
            updatedStatus,
          },
        };
      });
    },
    [commit]
  );

  const updateRecyclerStatus = useCallback(
    (
      id: string,
      nextStatus: AdminManagedRecycler['verificationStatus'],
      reason?: string,
      expiryDate?: string
    ) => {
      commit((prev) => {
        const target = prev.recyclers.find((r) => r.id === id);
        if (!target) return { next: prev };
        return {
          next: {
            ...prev,
            recyclers: prev.recyclers.map((r) =>
              r.id === id
                ? {
                    ...r,
                    verificationStatus: nextStatus,
                    rejectionReason: reason ?? r.rejectionReason,
                    expiryDate: expiryDate ?? r.expiryDate,
                  }
                : r
            ),
          },
          audit: {
            actionPerformed: `Recycler Verification → ${nextStatus}${reason ? ` (${reason})` : ''}`,
            relatedRecord: `${id} (${target.businessName})`,
            previousStatus: target.verificationStatus,
            updatedStatus: nextStatus,
          },
        };
      });
    },
    [commit]
  );

  const approveCollector = useCallback(
    (id: string) => {
      commit((prev) => {
        const target = prev.collectors.find((c) => c.id === id);
        return {
          next: {
            ...prev,
            collectors: prev.collectors.map((c) =>
              c.id === id ? { ...c, verificationStatus: 'Verified' } : c
            ),
          },
          audit: {
            actionPerformed: 'Approved Collection Partner',
            relatedRecord: `${id} (${target?.name ?? ''})`,
            previousStatus: target?.verificationStatus,
            updatedStatus: 'Verified',
          },
        };
      });
    },
    [commit]
  );

  const suspendCollector = useCallback(
    (id: string) => {
      commit((prev) => {
        const target = prev.collectors.find((c) => c.id === id);
        return {
          next: {
            ...prev,
            collectors: prev.collectors.map((c) =>
              c.id === id ? { ...c, verificationStatus: 'Suspended' } : c
            ),
          },
          audit: {
            actionPerformed: 'Suspended Collection Partner',
            relatedRecord: `${id} (${target?.name ?? ''})`,
            previousStatus: target?.verificationStatus,
            updatedStatus: 'Suspended',
          },
        };
      });
    },
    [commit]
  );

  const assignCollectorRecycler = useCallback(
    (id: string, recyclerName: string) => {
      commit((prev) => {
        const target = prev.collectors.find((c) => c.id === id);
        return {
          next: {
            ...prev,
            collectors: prev.collectors.map((c) =>
              c.id === id ? { ...c, assignedRecycler: recyclerName } : c
            ),
          },
          audit: {
            actionPerformed: `Assigned Collector to ${recyclerName}`,
            relatedRecord: `${id} (${target?.name ?? ''})`,
            previousStatus: target?.assignedRecycler,
            updatedStatus: recyclerName,
          },
        };
      });
    },
    [commit]
  );

  const moderateListing = useCallback(
    (id: string, status: 'Approved' | 'Rejected' | 'Removed', reason: string) => {
      commit((prev) => {
        const target = prev.listings.find((l) => l.id === id);
        return {
          next: {
            ...prev,
            listings: prev.listings.map((l) =>
              l.id === id ? { ...l, status, moderationReason: reason } : l
            ),
          },
          audit: {
            actionPerformed: `Moderated Listing (${reason})`,
            relatedRecord: `${id} (${target?.title ?? ''})`,
            previousStatus: target?.status,
            updatedStatus: status,
          },
        };
      });
    },
    [commit]
  );

  const flagOfferSuspicious = useCallback(
    (id: string, note: string) => {
      commit((prev) => {
        const target = prev.offers.find((o) => o.id === id);
        return {
          next: {
            ...prev,
            offers: prev.offers.map((o) =>
              o.id === id ? { ...o, status: 'Flagged', suspiciousNote: note } : o
            ),
          },
          audit: {
            actionPerformed: `Flagged Suspicious Offer (${note})`,
            relatedRecord: `${id} (${target?.recyclerName ?? ''})`,
            previousStatus: target?.status,
            updatedStatus: 'Flagged',
          },
        };
      });
    },
    [commit]
  );

  const adjustOrderPriceAudited = useCallback(
    (orderId: string, newPriceUsd: number, reason: string) => {
      commit((prev) => {
        const target = prev.orders.find((o) => o.id === orderId);
        if (!target) return { next: prev };
        return {
          next: {
            ...prev,
            orders: prev.orders.map((o) =>
              o.id === orderId ? { ...o, transactionValueUsd: newPriceUsd } : o
            ),
          },
          audit: {
            actionPerformed: `Audited Price Adjustment: ${reason}`,
            relatedRecord: `${orderId} (${target.productName})`,
            previousStatus: `$${target.transactionValueUsd}`,
            updatedStatus: `$${newPriceUsd}`,
          },
        };
      });
    },
    [commit]
  );

  const resolveOrderDispute = useCallback(
    (orderId: string, note: string) => {
      commit((prev) => {
        const target = prev.orders.find((o) => o.id === orderId);
        return {
          next: {
            ...prev,
            orders: prev.orders.map((o) =>
              o.id === orderId
                ? { ...o, disputeStatus: 'Resolved', disputeNote: note }
                : o
            ),
          },
          audit: {
            actionPerformed: `Resolved Order Dispute (${note})`,
            relatedRecord: orderId,
            previousStatus: target?.disputeStatus,
            updatedStatus: 'Resolved',
          },
        };
      });
    },
    [commit]
  );

  const assignPickupCollector = useCallback(
    (pickupId: string, collectorName: string) => {
      commit((prev) => {
        const target = prev.pickups.find((p) => p.id === pickupId);
        return {
          next: {
            ...prev,
            pickups: prev.pickups.map((p) =>
              p.id === pickupId ? { ...p, assignedCollector: collectorName } : p
            ),
          },
          audit: {
            actionPerformed: `Assigned Collector (${collectorName})`,
            relatedRecord: pickupId,
            previousStatus: target?.assignedCollector,
            updatedStatus: collectorName,
          },
        };
      });
    },
    [commit]
  );

  const rescheduleAdminPickup = useCallback(
    (pickupId: string, date: string, slot: string) => {
      commit((prev) => {
        const target = prev.pickups.find((p) => p.id === pickupId);
        return {
          next: {
            ...prev,
            pickups: prev.pickups.map((p) =>
              p.id === pickupId
                ? { ...p, scheduledDate: date, timeSlot: slot, status: 'Rescheduled' }
                : p
            ),
          },
          audit: {
            actionPerformed: `Rescheduled Pickup to ${date} (${slot})`,
            relatedRecord: pickupId,
            previousStatus: target?.status,
            updatedStatus: 'Rescheduled',
          },
        };
      });
    },
    [commit]
  );

  const cancelAdminPickup = useCallback(
    (pickupId: string, reason: string) => {
      commit((prev) => {
        const target = prev.pickups.find((p) => p.id === pickupId);
        return {
          next: {
            ...prev,
            pickups: prev.pickups.map((p) =>
              p.id === pickupId ? { ...p, status: 'Cancelled', evidenceSummary: reason } : p
            ),
          },
          audit: {
            actionPerformed: `Cancelled Pickup (${reason})`,
            relatedRecord: pickupId,
            previousStatus: target?.status,
            updatedStatus: 'Cancelled',
          },
        };
      });
    },
    [commit]
  );

  const updateProcessingClassification = useCallback(
    (id: string, classification: AdminProcessingStage, auditNotes: string) => {
      commit((prev) => {
        const target = prev.processingRecords.find((p) => p.id === id);
        return {
          next: {
            ...prev,
            processingRecords: prev.processingRecords.map((p) =>
              p.id === id
                ? {
                    ...p,
                    classification,
                    auditNotes,
                    updatedAt: new Date().toISOString().slice(0, 10),
                  }
                : p
            ),
          },
          audit: {
            actionPerformed: 'Updated Processing Record Audit',
            relatedRecord: `${id} (${target?.orderId ?? ''})`,
            previousStatus: target?.classification,
            updatedStatus: classification,
          },
        };
      });
    },
    [commit]
  );

  const verifyCertificateOrder = useCallback(
    (certId: string) => {
      commit((prev) => ({
        next: {
          ...prev,
          certificates: prev.certificates.map((c) =>
            c.id === certId ? { ...c, orderVerified: true } : c
          ),
        },
        audit: {
          actionPerformed: 'Verified Associated Order for Acknowledgement',
          relatedRecord: certId,
          previousStatus: 'Unverified',
          updatedStatus: 'Order Verified',
        },
      }));
    },
    [commit]
  );

  const revokeCertificate = useCallback(
    (certId: string, reason: string) => {
      commit((prev) => ({
        next: {
          ...prev,
          certificates: prev.certificates.map((c) =>
            c.id === certId ? { ...c, status: 'Revoked', revocationReason: reason } : c
          ),
        },
        audit: {
          actionPerformed: `Revoked Platform Acknowledgement (${reason})`,
          relatedRecord: certId,
          previousStatus: 'Active',
          updatedStatus: 'Revoked',
        },
      }));
    },
    [commit]
  );

  const addRewardRule = useCallback(
    (name: string, category: string, pointsAwarded: number) => {
      commit((prev) => ({
        next: {
          ...prev,
          rewardRules: [
            { id: `RR-${Date.now().toString().slice(-4)}`, name, category, pointsAwarded, active: true },
            ...prev.rewardRules,
          ],
        },
        audit: {
          actionPerformed: `Created Reward Rule (${name}: ${pointsAwarded} pts)`,
          relatedRecord: category,
        },
      }));
    },
    [commit]
  );

  const toggleRewardRule = useCallback(
    (id: string) => {
      commit((prev) => {
        const target = prev.rewardRules.find((r) => r.id === id);
        return {
          next: {
            ...prev,
            rewardRules: prev.rewardRules.map((r) =>
              r.id === id ? { ...r, active: !r.active } : r
            ),
          },
          audit: {
            actionPerformed: 'Toggled Reward Rule Status',
            relatedRecord: `${id} (${target?.name ?? ''})`,
            previousStatus: target?.active ? 'Active' : 'Paused',
            updatedStatus: target?.active ? 'Paused' : 'Active',
          },
        };
      });
    },
    [commit]
  );

  const addBadge = useCallback(
    (name: string, thresholdPoints: number, description: string) => {
      commit((prev) => ({
        next: {
          ...prev,
          badges: [
            ...prev.badges,
            { id: `BDG-${Date.now().toString().slice(-4)}`, name, thresholdPoints, description },
          ],
        },
        audit: {
          actionPerformed: `Added Reward Badge (${name})`,
          relatedRecord: `${thresholdPoints} pts`,
        },
      }));
    },
    [commit]
  );

  const clearFlaggedRewardTx = useCallback(
    (id: string) => {
      commit((prev) => ({
        next: {
          ...prev,
          rewardTransactions: prev.rewardTransactions.map((tx) =>
            tx.id === id ? { ...tx, flaggedAbuse: false } : tx
          ),
        },
        audit: {
          actionPerformed: 'Reviewed & Cleared Flagged Reward Transaction',
          relatedRecord: id,
          previousStatus: 'Flagged',
          updatedStatus: 'Cleared',
        },
      }));
    },
    [commit]
  );

  const updateComplaint = useCallback(
    (
      id: string,
      updates: {
        status?: 'Open' | 'Assigned' | 'Escalated' | 'Resolved';
        assignedTo?: string;
        adminResponse?: string;
      }
    ) => {
      commit((prev) => {
        const target = prev.complaints.find((c) => c.id === id);
        return {
          next: {
            ...prev,
            complaints: prev.complaints.map((c) => (c.id === id ? { ...c, ...updates } : c)),
          },
          audit: {
            actionPerformed: `Updated Complaint Ticket (${updates.status ?? 'Response Added'})`,
            relatedRecord: id,
            previousStatus: target?.status,
            updatedStatus: updates.status ?? target?.status,
          },
        };
      });
    },
    [commit]
  );

  const updatePlatformSettings = useCallback(
    (updates: Partial<AdminPlatformSettings>) => {
      commit((prev) => ({
        next: {
          ...prev,
          settings: { ...prev.settings, ...updates },
        },
        audit: {
          actionPerformed: 'Updated Platform Settings',
          relatedRecord: 'Global Configuration',
        },
      }));
    },
    [commit]
  );

  return (
    <AdminPortalContext.Provider
      value={{
        ...store,
        updateUser,
        toggleUserSuspension,
        updateRecyclerStatus,
        approveCollector,
        suspendCollector,
        assignCollectorRecycler,
        moderateListing,
        flagOfferSuspicious,
        adjustOrderPriceAudited,
        resolveOrderDispute,
        assignPickupCollector,
        rescheduleAdminPickup,
        cancelAdminPickup,
        updateProcessingClassification,
        verifyCertificateOrder,
        revokeCertificate,
        addRewardRule,
        toggleRewardRule,
        addBadge,
        clearFlaggedRewardTx,
        updateComplaint,
        updatePlatformSettings,
      }}
    >
      {children}
    </AdminPortalContext.Provider>
  );
};

export function useAdminPortal() {
  const ctx = useContext(AdminPortalContext);
  if (!ctx) {
    throw new Error('useAdminPortal must be used within AdminPortalProvider');
  }
  return ctx;
}
