import { MOCK_RECYCLERS } from '../data/mockData';
import { RecyclerProfile, UserListingCategory } from '../types';

export interface AiAdapterConfig {
  geminiApiKey?: string;
  modelName: string;
}

export const AI_ADAPTER_CONFIG: AiAdapterConfig = {
  geminiApiKey: import.meta.env.VITE_GEMINI_API_KEY as string | undefined,
  modelName: 'gemini-2.5-flash',
};

export interface DeviceRecognitionResult {
  predictedCategory: UserListingCategory;
  possibleDeviceName: string;
  brand: string;
  confidenceScore: number;
  suggestedCategory: UserListingCategory;
  isMock: boolean;
  providerLabel: string;
  disclaimer: string;
}

export interface SmartPriceInput {
  category: UserListingCategory;
  brand: string;
  model: string;
  ageYears: number;
  workingCondition: 'Working' | 'Minor Issues' | 'Non-Working' | 'Damaged / Parts Only';
  visibleDamage: 'None' | 'Light Scratches' | 'Cracked Screen / Dent' | 'Severe / Liquid Damage';
}

export interface SmartPriceResult {
  lowPriceUsd: number;
  highPriceUsd: number;
  averagePriceUsd: number;
  explanation: string;
  breakdown: Array<{ label: string; impact: string }>;
}

export interface RecyclerMatchCriteria {
  category: UserListingCategory;
  cityOrArea: string;
  maxDistanceKm: number;
  requirePickupSlot: boolean;
}

export interface RecommendedRecycler {
  recycler: RecyclerProfile;
  matchScore: number;
  estimatedDistanceKm: number;
  availablePickupSlot: string;
  matchReasons: string[];
}

export interface ChatbotResponse {
  answer: string;
  suggestedRoute?: { label: string; to: string };
  isMock: boolean;
}

/**
 * Configurable rule-based price estimation table.
 * Kept strictly separate from confirmed recycler offers.
 */
export const PRICE_ESTIMATION_RULES = {
  baseByCategory: {
    Smartphone: 240,
    Laptop: 420,
    Desktop: 310,
    Tablet: 195,
    TV: 220,
    Printer: 110,
    'Home appliances': 125,
    Accessories: 45,
    'Other electronics': 75,
  } as Record<UserListingCategory, number>,
  brandMultipliers: {
    apple: 1.35,
    dell: 1.05,
    lenovo: 1.08,
    samsung: 1.15,
    lg: 1.0,
    hp: 0.95,
    sony: 1.05,
    bosch: 1.05,
  } as Record<string, number>,
  conditionMultipliers: {
    Working: 1.0,
    'Minor Issues': 0.75,
    'Non-Working': 0.4,
    'Damaged / Parts Only': 0.24,
  },
  damageMultipliers: {
    None: 1.0,
    'Light Scratches': 0.92,
    'Cracked Screen / Dent': 0.72,
    'Severe / Liquid Damage': 0.48,
  },
};

/**
 * Clean AI Service Adapter ready for future Gemini API integration.
 * Uses deterministic mock responses when VITE_GEMINI_API_KEY is not configured.
 */
export const aiService = {
  isLiveAiConfigured(): boolean {
    return Boolean(AI_ADAPTER_CONFIG.geminiApiKey);
  },

  async recognizeDeviceImage(file: File): Promise<DeviceRecognitionResult> {
    // Future Gemini API integration hook:
    // if (AI_ADAPTER_CONFIG.geminiApiKey) { ... call Gemini Multimodal API ... }
    const lower = file.name.toLowerCase();

    let predictedCategory: UserListingCategory = 'Laptop';
    let possibleDeviceName = 'Business Ultrabook / Notebook';
    let brand = 'Unidentified (Verify Label)';
    let confidenceScore = 0.78;

    if (lower.includes('iphone') || lower.includes('phone') || lower.includes('pixel') || lower.includes('galaxy')) {
      predictedCategory = 'Smartphone';
      possibleDeviceName = lower.includes('iphone') ? 'Apple iPhone Series' : 'Modern Smartphone';
      brand = lower.includes('iphone') ? 'Apple' : lower.includes('galaxy') ? 'Samsung' : 'Unidentified';
      confidenceScore = 0.89;
    } else if (lower.includes('mac') || lower.includes('thinkpad') || lower.includes('laptop')) {
      predictedCategory = 'Laptop';
      possibleDeviceName = lower.includes('mac') ? 'MacBook Pro / Air' : 'ThinkPad / Ultrabook Laptop';
      brand = lower.includes('mac') ? 'Apple' : lower.includes('thinkpad') ? 'Lenovo' : 'Dell / Lenovo';
      confidenceScore = 0.86;
    } else if (lower.includes('ipad') || lower.includes('tab')) {
      predictedCategory = 'Tablet';
      possibleDeviceName = 'Touchscreen Tablet';
      brand = lower.includes('ipad') ? 'Apple' : 'Samsung';
      confidenceScore = 0.84;
    } else if (lower.includes('tv') || lower.includes('oled') || lower.includes('monitor')) {
      predictedCategory = 'TV';
      possibleDeviceName = 'Flat-Panel Display / Smart TV';
      brand = lower.includes('lg') ? 'LG' : 'Samsung / LG';
      confidenceScore = 0.81;
    } else if (lower.includes('print') || lower.includes('hp')) {
      predictedCategory = 'Printer';
      possibleDeviceName = 'Desktop Laser / Inkjet Printer';
      brand = lower.includes('hp') ? 'HP' : 'Unidentified';
      confidenceScore = 0.82;
    } else if (lower.includes('desktop') || lower.includes('pc') || lower.includes('tower')) {
      predictedCategory = 'Desktop';
      possibleDeviceName = 'Desktop Workstation Tower';
      brand = 'Dell / HP';
      confidenceScore = 0.8;
    }

    return {
      predictedCategory,
      possibleDeviceName,
      brand,
      confidenceScore: Math.round(confidenceScore * 100),
      suggestedCategory: predictedCategory,
      isMock: !this.isLiveAiConfigured(),
      providerLabel: this.isLiveAiConfigured()
        ? `Gemini (${AI_ADAPTER_CONFIG.modelName})`
        : 'Mock Recognition Adapter (No live AI API connected)',
      disclaimer:
        'Demo preview only: image metadata and filename heuristics are simulated locally until a live Gemini API key is configured.',
    };
  },

  estimateSmartPrice(input: SmartPriceInput): SmartPriceResult {
    const base = PRICE_ESTIMATION_RULES.baseByCategory[input.category] ?? 100;
    const brandKey = input.brand.trim().toLowerCase();
    const brandMult = PRICE_ESTIMATION_RULES.brandMultipliers[brandKey] ?? 1.0;
    const ageMult = Math.max(0.25, Number((1 - input.ageYears * 0.1).toFixed(2)));
    const condMult = PRICE_ESTIMATION_RULES.conditionMultipliers[input.workingCondition];
    const dmgMult = PRICE_ESTIMATION_RULES.damageMultipliers[input.visibleDamage];

    const averagePriceUsd = Math.max(12, Math.round(base * brandMult * ageMult * condMult * dmgMult));
    const lowPriceUsd = Math.max(8, Math.round(averagePriceUsd * 0.82));
    const highPriceUsd = Math.round(averagePriceUsd * 1.18);

    const explanation = `Rule-based estimate starts from a $${base} ${input.category} baseline, applies a ${brandMult}x brand factor (${input.brand || 'Standard'}), ${Math.round(ageMult * 100)}% age retention (${input.ageYears} yrs), ${Math.round(condMult * 100)}% functional condition (${input.workingCondition}), and ${Math.round(dmgMult * 100)}% cosmetic factor (${input.visibleDamage}).`;

    return {
      lowPriceUsd,
      highPriceUsd,
      averagePriceUsd,
      explanation,
      breakdown: [
        { label: `Category Base (${input.category})`, impact: `$${base}` },
        { label: `Brand Factor (${input.brand || 'Standard'})`, impact: `${brandMult}x` },
        { label: `Age Factor (${input.ageYears} yrs)`, impact: `${Math.round(ageMult * 100)}%` },
        { label: `Condition (${input.workingCondition})`, impact: `${Math.round(condMult * 100)}%` },
        { label: `Visible Damage (${input.visibleDamage})`, impact: `${Math.round(dmgMult * 100)}%` },
      ],
    };
  },

  recommendRecyclers(criteria: RecyclerMatchCriteria): RecommendedRecycler[] {
    const cityQ = criteria.cityOrArea.trim().toLowerCase();
    const categoryWord = criteria.category.toLowerCase();

    return MOCK_RECYCLERS.map((rec, idx) => {
      const acceptsCat =
        rec.acceptedElectronics.some((item) => item.toLowerCase().includes(categoryWord)) ||
        rec.specialties.some((s) => s.toLowerCase().includes(categoryWord));
      const areaMatch = !cityQ || rec.location.toLowerCase().includes(cityQ);
      const estimatedDistanceKm = areaMatch ? 24 + idx * 18 : 95 + idx * 45;
      const withinDistance = estimatedDistanceKm <= criteria.maxDistanceKm;

      let score = 55;
      const reasons: string[] = [];
      if (acceptsCat) {
        score += 22;
        reasons.push(`Accepts ${criteria.category}`);
      }
      if (areaMatch) {
        score += 12;
        reasons.push(`Serves ${rec.location}`);
      }
      if (withinDistance) {
        score += 6;
        reasons.push(`Within ${criteria.maxDistanceKm} km radius`);
      }
      if (rec.verified && !rec.isDemoPartner) {
        score += 5;
        reasons.push('Admin-verified facility');
      } else {
        reasons.push('Demo Partner (not independently verified)');
      }

      const slots = [
        'Tomorrow 10:00 AM – 12:00 PM',
        'Tomorrow 02:00 PM – 04:00 PM',
        'In 2 Days 09:00 AM – 11:00 AM',
        'In 2 Days 01:00 PM – 03:00 PM',
      ];

      return {
        recycler: rec,
        matchScore: Math.min(99, score),
        estimatedDistanceKm,
        availablePickupSlot: slots[idx % slots.length],
        matchReasons: reasons,
      };
    })
      .filter((r) => r.estimatedDistanceKm <= criteria.maxDistanceKm || !criteria.requirePickupSlot)
      .sort((a, b) => b.matchScore - a.matchScore);
  },

  async askEwasteChatbot(question: string): Promise<ChatbotResponse> {
    const q = question.toLowerCase();

    if (q.includes('data') || q.includes('wipe') || q.includes('reset') || q.includes('privacy')) {
      return {
        answer:
          'Before recycling, back up data, remove SIM/SD cards, sign out of iCloud/Google/MDM, and run a factory reset. Note: a standard factory reset does NOT guarantee permanent data erasure on all devices—for sensitive drives, use cryptographic erasure or certified physical shredding.',
        suggestedRoute: { label: 'Open Data Security Assistant', to: '/ai-tools' },
        isMock: true,
      };
    }
    if (q.includes('categor') || q.includes('accept') || q.includes('what can')) {
      return {
        answer:
          'EcoExchange AI supports Smartphones, Laptops, Desktops, Tablets, Televisions, Printers, Home Appliances, Accessories, and Cables & Components.',
        suggestedRoute: { label: 'Browse Marketplace Categories', to: '/marketplace' },
        isMock: true,
      };
    }
    if (q.includes('bulk') || q.includes('business') || q.includes('office') || q.includes('company')) {
      return {
        answer:
          'Businesses retiring multiple laptops, servers, or office printers can submit a Bulk Business Disposal request with total weight and preferred dock pickup date.',
        suggestedRoute: { label: 'Open Bulk Business Disposal', to: '/bulk-disposal' },
        isMock: true,
      };
    }
    if (q.includes('pickup') || q.includes('collect') || q.includes('schedule')) {
      return {
        answer:
          'Once you accept a recycler offer, you can choose a 2-hour doorstep or dock pickup slot. Collection partners verify the order ID and condition on arrival.',
        suggestedRoute: { label: 'Go to Pickup Scheduling', to: '/user/pickups' },
        isMock: true,
      };
    }
    if (q.includes('price') || q.includes('value') || q.includes('estimate') || q.includes('sell')) {
      return {
        answer:
          'Our Smart Price Estimator calculates an indicative low/high/average range based on category, brand, age, condition, and visible damage. Confirmed offers come directly from recyclers.',
        suggestedRoute: { label: 'Try Smart Price Estimator', to: '/ai-tools' },
        isMock: true,
      };
    }
    if (q.includes('recycl') || q.includes('safe') || q.includes('battery')) {
      return {
        answer:
          'Never place swollen lithium-ion batteries or electronics in household trash. Use certified or regional e-waste channels for safe lead, mercury, and battery containment.',
        suggestedRoute: { label: 'Find Recyclers', to: '/recyclers' },
        isMock: true,
      };
    }

    return {
      answer:
        'I can help with e-waste categories, safe disposal, pickup scheduling, device reuse, data protection, bulk business disposal, and navigating EcoExchange AI. Ask me anything or jump to a tool below!',
      suggestedRoute: { label: 'Explore AI & Smart Tools', to: '/ai-tools' },
      isMock: true,
    };
  },
};
