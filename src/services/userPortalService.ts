import laptopImg from '../assets/device-laptop.svg';
import phoneImg from '../assets/device-phone.svg';
import tabletImg from '../assets/cat-tablet.svg';
import desktopImg from '../assets/cat-desktop.svg';
import printerImg from '../assets/cat-printer.svg';
import {
  OrderTimelineStep,
  RewardHistoryEntry,
  UserAccountSettings,
  UserActivityItem,
  UserAddress,
  UserListing,
  UserListingCategory,
  UserOffer,
  UserOrder,
  UserPickup,
  UserSupportComplaint,
} from '../types';
import { storageService } from './storageService';

export interface UserPortalStore {
  listings: UserListing[];
  offers: UserOffer[];
  orders: UserOrder[];
  pickups: UserPickup[];
  addresses: UserAddress[];
  rewardPoints: number;
  rewardHistory: RewardHistoryEntry[];
  complaints: UserSupportComplaint[];
  settings: UserAccountSettings;
  activities: UserActivityItem[];
}

const PORTAL_STORAGE_KEY = 'user_portal_state_v1';

export function buildInitialTimeline(confirmedCount: number): OrderTimelineStep[] {
  const baseSteps: Array<{ key: OrderTimelineStep['key']; label: string; description: string; defaultTime: string }> = [
    {
      key: 'listing_submitted',
      label: 'Listing submitted',
      description: 'Device details and AI indicative estimate recorded.',
      defaultTime: '2026-12-01 09:15 AM',
    },
    {
      key: 'offer_received',
      label: 'Offer received',
      description: 'Recycler submitted a verified recovery offer.',
      defaultTime: '2026-12-01 02:40 PM',
    },
    {
      key: 'offer_accepted',
      label: 'Offer accepted',
      description: 'Seller accepted recycler bid and locked terms.',
      defaultTime: '2026-12-02 10:05 AM',
    },
    {
      key: 'pickup_scheduled',
      label: 'Pickup scheduled',
      description: 'Collection window confirmed with logistics partner.',
      defaultTime: '2026-12-02 11:20 AM',
    },
    {
      key: 'product_collected',
      label: 'Product collected',
      description: 'Handed over to collector with chain-of-custody scan.',
      defaultTime: '2026-12-03 10:30 AM',
    },
    {
      key: 'product_inspected',
      label: 'Product inspected',
      description: 'Facility intake grading and data-wipe verification.',
      defaultTime: '2026-12-04 03:10 PM',
    },
    {
      key: 'processing',
      label: 'Refurbishment or recycling',
      description: 'Active refurbishment or closed-loop material recovery.',
      defaultTime: '2026-12-05 01:45 PM',
    },
    {
      key: 'completed',
      label: 'Process completed',
      description: 'Recycler confirmed completion; acknowledgement issued.',
      defaultTime: '2026-12-05 05:30 PM',
    },
  ];

  return baseSteps.map((step, idx) => ({
    key: step.key,
    label: step.label,
    description: step.description,
    confirmed: idx < confirmedCount,
    confirmedAt: idx < confirmedCount ? step.defaultTime : undefined,
  }));
}

export function estimateIndicativePrice(
  category: UserListingCategory,
  ageYears: number,
  condition: UserListing['workingCondition'],
  quantity: number
): { minUsd: number; maxUsd: number; estWeightKg: number } {
  const baseByCategory: Record<UserListingCategory, { val: number; weight: number }> = {
    Smartphone: { val: 210, weight: 0.22 },
    Laptop: { val: 340, weight: 1.8 },
    Desktop: { val: 280, weight: 7.5 },
    Tablet: { val: 165, weight: 0.55 },
    TV: { val: 190, weight: 14.0 },
    Printer: { val: 95, weight: 11.0 },
    'Home appliances': { val: 85, weight: 12.5 },
    Accessories: { val: 38, weight: 0.45 },
    'Other electronics': { val: 60, weight: 2.0 },
  };

  const conditionMult: Record<UserListing['workingCondition'], number> = {
    Working: 1.0,
    'Minor Issues': 0.72,
    'Non-Working': 0.38,
    'Damaged / Parts Only': 0.22,
  };

  const ageFactor = Math.max(0.28, 1 - ageYears * 0.11);
  const unitEstimate = baseByCategory[category].val * conditionMult[condition] * ageFactor;
  const totalMid = Math.max(15, Math.round(unitEstimate * Math.max(1, quantity)));
  return {
    minUsd: Math.max(10, Math.round(totalMid * 0.85)),
    maxUsd: Math.round(totalMid * 1.15),
    estWeightKg: Number((baseByCategory[category].weight * Math.max(1, quantity)).toFixed(1)),
  };
}

const INITIAL_STORE: UserPortalStore = {
  listings: [
    {
      id: 'LST-2041',
      productName: 'MacBook Pro 16" M1 Max',
      category: 'Laptop',
      brand: 'Apple',
      model: 'A2485',
      purchaseYear: 2022,
      productAgeYears: 4,
      quantity: 1,
      workingCondition: 'Minor Issues',
      damageDescription: 'Hairline crack on bottom bezel; logic board and battery healthy.',
      images: [laptopImg],
      disposalPreference: 'Sell',
      address: '742 Mission St, Apt 4B',
      city: 'San Francisco',
      state: 'CA',
      pinCode: '94103',
      pickupPreference: 'Doorstep Pickup',
      estimatedMinUsd: 490,
      estimatedMaxUsd: 640,
      estimatedWeightKg: 2.1,
      status: 'Active',
      createdAt: '2026-12-04',
    },
    {
      id: 'LST-2042',
      productName: 'iPhone 13 Pro Corporate Batch (4 Units)',
      category: 'Smartphone',
      brand: 'Apple',
      model: 'A2483',
      purchaseYear: 2022,
      productAgeYears: 4,
      quantity: 4,
      workingCondition: 'Working',
      damageDescription: 'Light micro-scratches from normal office use. Battery health 85%.',
      images: [phoneImg],
      disposalPreference: 'Sell',
      address: '742 Mission St, Apt 4B',
      city: 'San Francisco',
      state: 'CA',
      pinCode: '94103',
      pickupPreference: 'Doorstep Pickup',
      estimatedMinUsd: 880,
      estimatedMaxUsd: 1080,
      estimatedWeightKg: 0.9,
      status: 'Accepted',
      createdAt: '2026-12-01',
    },
    {
      id: 'LST-2043',
      productName: 'Dell OptiPlex 7090 Tower Workstation',
      category: 'Desktop',
      brand: 'Dell',
      model: 'OptiPlex 7090',
      purchaseYear: 2021,
      productAgeYears: 5,
      quantity: 2,
      workingCondition: 'Working',
      damageDescription: 'No physical damage; SSDs removed and wiped.',
      images: [desktopImg],
      disposalPreference: 'Repair/Refurbish',
      address: '742 Mission St, Apt 4B',
      city: 'San Francisco',
      state: 'CA',
      pinCode: '94103',
      pickupPreference: 'Doorstep Pickup',
      estimatedMinUsd: 340,
      estimatedMaxUsd: 440,
      estimatedWeightKg: 15.0,
      status: 'Pending',
      createdAt: '2026-12-03',
    },
    {
      id: 'LST-2044',
      productName: 'HP LaserJet Pro M404dn',
      category: 'Printer',
      brand: 'HP',
      model: 'M404dn',
      purchaseYear: 2020,
      productAgeYears: 6,
      quantity: 1,
      workingCondition: 'Non-Working',
      damageDescription: 'Paper feed roller jam error; toner cartridge removed.',
      images: [printerImg],
      disposalPreference: 'Recycle',
      address: '742 Mission St, Apt 4B',
      city: 'San Francisco',
      state: 'CA',
      pinCode: '94103',
      pickupPreference: 'Drop-off at Center',
      estimatedMinUsd: 25,
      estimatedMaxUsd: 45,
      estimatedWeightKg: 11.0,
      status: 'Rejected',
      createdAt: '2026-11-24',
    },
    {
      id: 'LST-2045',
      productName: 'Samsung Galaxy Tab S8 Lot (3 Units)',
      category: 'Tablet',
      brand: 'Samsung',
      model: 'SM-X700',
      purchaseYear: 2023,
      productAgeYears: 3,
      quantity: 3,
      workingCondition: 'Working',
      damageDescription: 'Clean screens with protective cases included.',
      images: [tabletImg],
      disposalPreference: 'Exchange',
      address: '742 Mission St, Apt 4B',
      city: 'San Francisco',
      state: 'CA',
      pinCode: '94103',
      pickupPreference: 'Doorstep Pickup',
      estimatedMinUsd: 480,
      estimatedMaxUsd: 590,
      estimatedWeightKg: 1.6,
      status: 'Completed',
      createdAt: '2026-11-18',
    },
  ],
  offers: [
    {
      id: 'OFR-701',
      listingId: 'LST-2041',
      listingName: 'MacBook Pro 16" M1 Max',
      recyclerId: 'REC-202',
      recyclerName: 'Pacific Volt Battery & PCB Lab (Demo)',
      isVerifiedBusiness: false,
      offeredPriceUsd: 585,
      acceptedCategory: 'Laptop',
      distanceKm: 68,
      estimatedPickupTime: 'Within 24 hours',
      rating: 4.8,
      expiresAt: '2026-12-10',
      status: 'Pending',
    },
    {
      id: 'OFR-702',
      listingId: 'LST-2041',
      listingName: 'MacBook Pro 16" M1 Max',
      recyclerId: 'REC-201',
      recyclerName: 'GreenCore Circular Refineries (Demo)',
      isVerifiedBusiness: false,
      offeredPriceUsd: 615,
      acceptedCategory: 'Laptop',
      distanceKm: 112,
      estimatedPickupTime: '1–2 business days',
      rating: 4.9,
      expiresAt: '2026-12-11',
      status: 'Pending',
    },
    {
      id: 'OFR-703',
      listingId: 'LST-2041',
      listingName: 'MacBook Pro 16" M1 Max',
      recyclerId: 'REC-203',
      recyclerName: 'Midwest ReCompute & ITAD (Demo)',
      isVerifiedBusiness: false,
      offeredPriceUsd: 540,
      acceptedCategory: 'Laptop',
      distanceKm: 145,
      estimatedPickupTime: '2–3 business days',
      rating: 4.7,
      expiresAt: '2026-12-09',
      status: 'Pending',
    },
    {
      id: 'OFR-704',
      listingId: 'LST-2043',
      listingName: 'Dell OptiPlex 7090 Tower Workstation',
      recyclerId: 'REC-201',
      recyclerName: 'GreenCore Circular Refineries (Demo)',
      isVerifiedBusiness: false,
      offeredPriceUsd: 395,
      acceptedCategory: 'Desktop',
      distanceKm: 95,
      estimatedPickupTime: '1–2 business days',
      rating: 4.9,
      expiresAt: '2026-12-12',
      status: 'Pending',
    },
  ],
  orders: [
    {
      id: 'ORD-8801',
      listingId: 'LST-2042',
      productName: 'iPhone 13 Pro Corporate Batch (4 Units)',
      category: 'Smartphone',
      recyclerId: 'REC-202',
      recyclerName: 'Pacific Volt Battery & PCB Lab (Demo)',
      acceptedPriceUsd: 980,
      pickupDate: '2026-12-08',
      weightKg: 0.9,
      disposalOutcome: 'Refurbished',
      status: 'Pickup Scheduled',
      recyclerConfirmedProcessing: false,
      createdAt: '2026-12-02',
      timeline: buildInitialTimeline(4),
    },
    {
      id: 'ORD-8799',
      listingId: 'LST-2038',
      productName: 'Lenovo ThinkPad T14 (2 Units)',
      category: 'Laptop',
      recyclerId: 'REC-203',
      recyclerName: 'Midwest ReCompute & ITAD (Demo)',
      acceptedPriceUsd: 640,
      pickupDate: '2026-12-03',
      weightKg: 3.6,
      disposalOutcome: 'Reused',
      status: 'In Processing',
      recyclerConfirmedProcessing: false,
      createdAt: '2026-11-29',
      timeline: buildInitialTimeline(6),
    },
    {
      id: 'ORD-8794',
      listingId: 'LST-2045',
      productName: 'Samsung Galaxy Tab S8 Lot (3 Units)',
      category: 'Tablet',
      recyclerId: 'REC-201',
      recyclerName: 'GreenCore Circular Refineries (Demo)',
      acceptedPriceUsd: 550,
      pickupDate: '2026-11-21',
      weightKg: 1.6,
      disposalOutcome: 'Recycled',
      status: 'Completed',
      recyclerConfirmedProcessing: true,
      createdAt: '2026-11-18',
      timeline: buildInitialTimeline(8),
      certificateId: 'ACK-9921',
    },
  ],
  pickups: [
    {
      id: 'PKP-501',
      orderId: 'ORD-8801',
      productName: 'iPhone 13 Pro Corporate Batch (4 Units)',
      recyclerName: 'Pacific Volt Battery & PCB Lab (Demo)',
      date: '2026-12-08',
      timeSlot: '10:00 AM – 12:00 PM',
      pickupAddress: '742 Mission St, Apt 4B, San Francisco, CA 94103',
      contactName: 'Maya Lin',
      contactPhone: '+1 (415) 555-0194',
      specialInstructions: 'Call reception desk 10 minutes before arrival.',
      status: 'Scheduled',
    },
  ],
  addresses: [
    {
      id: 'ADDR-1',
      label: 'Primary Residence',
      street: '742 Mission St, Apt 4B',
      city: 'San Francisco',
      state: 'CA',
      pinCode: '94103',
      isDefault: true,
    },
    {
      id: 'ADDR-2',
      label: 'Studio Office',
      street: '180 Howard St, Suite 320',
      city: 'San Francisco',
      state: 'CA',
      pinCode: '94105',
      isDefault: false,
    },
  ],
  rewardPoints: 2480,
  rewardHistory: [
    {
      id: 'RWD-1',
      title: 'Confirmed Processing Bonus — Galaxy Tab S8 Lot',
      pointsDelta: 450,
      type: 'Earned',
      date: '2026-11-25',
      note: 'Sample EcoPoints credited upon completion of ORD-8794',
    },
    {
      id: 'RWD-2',
      title: 'Referral Bonus — Jordan Rivera',
      pointsDelta: 300,
      type: 'Referral',
      date: '2026-11-19',
      note: 'Friend completed their first device listing',
    },
    {
      id: 'RWD-3',
      title: 'Redeemed: Plant 10 Native Canopy Trees',
      pointsDelta: -800,
      type: 'Redeemed',
      date: '2026-11-10',
      note: 'Illustrative environmental reward redemption',
    },
  ],
  complaints: [
    {
      id: 'CMP-301',
      subject: 'Requesting pickup time adjustment on ORD-8801',
      orderOrListingRef: 'ORD-8801',
      category: 'Pickup Delay',
      description: 'Need morning slot confirmed before 11 AM due to building access hours.',
      status: 'In Review',
      createdAt: '2026-12-04',
    },
  ],
  settings: {
    businessName: 'Maya Lin Studio',
    businessTaxId: 'US-94-3829104',
    notifyOffersEmail: true,
    notifyPickupSms: true,
    notifyImpactDigest: true,
    language: 'English (US)',
    twoFactorEnabled: true,
  },
  activities: [
    {
      id: 'ACT-1',
      title: 'Received 3 offers on MacBook Pro 16" M1 Max (up to $615)',
      timestamp: '2 hours ago',
      category: 'offer',
    },
    {
      id: 'ACT-2',
      title: 'Pickup PKP-501 scheduled for Dec 8 (10:00 AM – 12:00 PM)',
      timestamp: '1 day ago',
      category: 'pickup',
    },
    {
      id: 'ACT-3',
      title: 'Order ORD-8794 completed; Acknowledgement ACK-9921 issued',
      timestamp: '1 week ago',
      category: 'order',
    },
  ],
};

export const userPortalService = {
  loadStore(): UserPortalStore {
    return storageService.get<UserPortalStore>(PORTAL_STORAGE_KEY, INITIAL_STORE);
  },

  saveStore(store: UserPortalStore): void {
    storageService.set(PORTAL_STORAGE_KEY, store);
  },
};
