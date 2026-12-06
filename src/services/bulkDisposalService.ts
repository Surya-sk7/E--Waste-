import { BulkDisposalRequest } from '../types';
import { storageService } from './storageService';

const BULK_KEY = 'bulk_disposal_requests_v1';

const INITIAL_BULK_REQUESTS: BulkDisposalRequest[] = [
  {
    id: 'BLK-201',
    organizationName: 'Northstar Logistics Inc.',
    organizationType: 'Enterprise / Corporate',
    contactPerson: 'Marcus Vance',
    email: 'it-assets@northstarops.com',
    phone: '+1 (312) 555-0148',
    deviceCount: 45,
    wasteCategories: ['Laptop', 'Desktop', 'Printer'],
    estimatedWeightKg: 215,
    pickupAddress: '400 N Michigan Ave, Chicago, IL 60611',
    preferredDate: '2026-12-12',
    additionalDetails: 'Loading dock available 8 AM – 4 PM; NIST wipe log requested.',
    status: 'Reviewing',
    createdAt: '2026-12-04',
  },
];

export const bulkDisposalService = {
  getAll(): BulkDisposalRequest[] {
    return storageService.get<BulkDisposalRequest[]>(BULK_KEY, INITIAL_BULK_REQUESTS);
  },

  add(
    input: Omit<BulkDisposalRequest, 'id' | 'status' | 'createdAt'>
  ): BulkDisposalRequest {
    const existing = this.getAll();
    const created: BulkDisposalRequest = {
      ...input,
      id: `BLK-${Math.floor(210 + Math.random() * 700)}`,
      status: 'Submitted',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    storageService.set(BULK_KEY, [created, ...existing]);
    return created;
  },
};
