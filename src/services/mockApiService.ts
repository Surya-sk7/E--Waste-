import { MOCK_LISTINGS, MOCK_RECYCLERS } from '../data/mockData';
import { Listing, RecyclerProfile } from '../types';
import { aiService } from './aiService';
import { adminPortalService } from './adminPortalService';
import { authService } from './authService';
import { bulkDisposalService } from './bulkDisposalService';
import { collectorPortalService } from './collectorPortalService';
import { recyclerPortalService } from './recyclerPortalService';
import { userPortalService } from './userPortalService';

/**
 * Centralized Mock API Service Layer.
 * Aggregates domain services backed by localStorage and static mock datasets
 * behind clean async/sync boundaries ready for backend REST/GraphQL replacement.
 */
export const mockApiService = {
  auth: authService,
  ai: aiService,
  bulkDisposal: bulkDisposalService,

  marketplace: {
    async listPublicListings(): Promise<Listing[]> {
      return MOCK_LISTINGS;
    },
    async getPublicListingById(id: string): Promise<Listing | undefined> {
      return MOCK_LISTINGS.find((item) => item.id === id);
    },
    async listRecyclers(): Promise<RecyclerProfile[]> {
      return MOCK_RECYCLERS;
    },
    async getRecyclerById(id: string): Promise<RecyclerProfile | undefined> {
      return MOCK_RECYCLERS.find((rec) => rec.id === id);
    },
  },

  portals: {
    user: userPortalService,
    recycler: recyclerPortalService,
    collector: collectorPortalService,
    admin: adminPortalService,
  },
};
