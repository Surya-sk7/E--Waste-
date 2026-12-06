import React, { useState } from 'react';
import {
  Bell,
  Calculator,
  Camera,
  Leaf,
  Lock,
  Sparkles,
  Tag,
  Users,
} from 'lucide-react';
import { AiDeviceRecognitionPanel } from '../../components/ai/AiDeviceRecognitionPanel';
import { DataSecurityAssistant } from '../../components/ai/DataSecurityAssistant';
import { EnvironmentalImpactCalculator } from '../../components/ai/EnvironmentalImpactCalculator';
import { MultipleRecyclerBiddingPanel } from '../../components/ai/MultipleRecyclerBiddingPanel';
import { RecyclerRecommendationPanel } from '../../components/ai/RecyclerRecommendationPanel';
import { SmartPriceEstimator } from '../../components/ai/SmartPriceEstimator';
import { useNotifications } from '../../hooks/useNotifications';
import { useToast } from '../../hooks/useToast';
import { NotificationCategory } from '../../types';
import { cn } from '../../utils/cn';

type AiTab =
  | 'recognition'
  | 'pricing'
  | 'recommender'
  | 'bidding'
  | 'security'
  | 'impact'
  | 'notifications';

const TABS: Array<{ id: AiTab; label: string; icon: React.ReactNode }> = [
  { id: 'recognition', label: 'AI Device Recognition', icon: <Camera className="h-4 w-4" /> },
  { id: 'pricing', label: 'Smart Price Estimation', icon: <Calculator className="h-4 w-4" /> },
  { id: 'recommender', label: 'Recycler Match', icon: <Users className="h-4 w-4" /> },
  { id: 'bidding', label: 'Multiple Bidding', icon: <Tag className="h-4 w-4" /> },
  { id: 'security', label: 'Data Security', icon: <Lock className="h-4 w-4" /> },
  { id: 'impact', label: 'Impact Calculator', icon: <Leaf className="h-4 w-4" /> },
  { id: 'notifications', label: 'Notification Events', icon: <Bell className="h-4 w-4" /> },
];

const EVENT_TRIGGERS: Array<{ category: NotificationCategory; title: string; message: string }> = [
  {
    category: 'New Offer',
    title: 'New Recycler Offer Received',
    message: 'GreenCore Circular Refineries submitted a $640 bid on your laptop listing.',
  },
  {
    category: 'Offer Accepted',
    title: 'Offer Accepted',
    message: 'Order ORD-8815 confirmed with Pacific Volt Battery & PCB Lab.',
  },
  {
    category: 'Pickup Scheduled',
    title: 'Pickup Scheduled',
    message: 'Collection partner assigned for tomorrow 10:00 AM – 12:00 PM.',
  },
  {
    category: 'Pickup Completed',
    title: 'Pickup Completed',
    message: 'Driver Devon Brooks completed pickup scan for ORD-8815.',
  },
  {
    category: 'Processing Update',
    title: 'Processing Update',
    message: 'Facility inspection completed; devices classified under Refurbishment.',
  },
  {
    category: 'Certificate Ready',
    title: 'Acknowledgement Available',
    message: 'Platform-issued recycling acknowledgement ACK-9940 is ready to download.',
  },
  {
    category: 'Account Verification',
    title: 'Account Verification Update',
    message: 'Business compliance verification status updated by Admin.',
  },
];

export const AiToolsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AiTab>('recognition');
  const { addNotification } = useNotifications();
  const { showToast } = useToast();

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F0FDF4] px-3 py-1 text-xs font-semibold text-[#14532D]">
          <Sparkles className="h-3.5 w-3.5 text-[#16A34A]" />
          EcoExchange AI &amp; Circular Tools
        </span>
        <h1 className="mt-2 text-3xl font-bold text-[#1E293B]">
          Smart Recognition, Valuation &amp; Safety Suite
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Interactive AI-ready modules powered by clean service adapters and configurable rules.
        </p>
      </div>

      <div className="eco-card flex flex-wrap gap-2 p-3">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors',
              activeTab === tab.id
                ? 'bg-[#14532D] text-white'
                : 'bg-[#F8FAFC] text-[#64748B] hover:bg-[#F0FDF4] hover:text-[#14532D]'
            )}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'recognition' && <AiDeviceRecognitionPanel />}
      {activeTab === 'pricing' && <SmartPriceEstimator />}
      {activeTab === 'recommender' && <RecyclerRecommendationPanel />}
      {activeTab === 'bidding' && <MultipleRecyclerBiddingPanel />}
      {activeTab === 'security' && <DataSecurityAssistant />}
      {activeTab === 'impact' && <EnvironmentalImpactCalculator />}
      {activeTab === 'notifications' && (
        <div className="eco-card space-y-4 p-6">
          <div>
            <h3 className="text-lg font-bold text-[#1E293B]">
              Centralized Notification Event Tester
            </h3>
            <p className="text-xs text-[#64748B]">
              Trigger any of the 7 platform notification events and inspect them in the top-bar
              Notification Center.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {EVENT_TRIGGERS.map((evt) => (
              <button
                key={evt.category}
                type="button"
                onClick={() => {
                  addNotification({
                    title: evt.title,
                    message: evt.message,
                    category: evt.category,
                    type: 'success',
                  });
                  showToast({
                    title: `Dispatched: ${evt.category}`,
                    description: evt.title,
                    variant: 'info',
                  });
                }}
                className="eco-btn-outline justify-start text-left text-xs"
              >
                <Bell className="h-4 w-4 shrink-0 text-[#16A34A]" />
                Trigger {evt.category}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
