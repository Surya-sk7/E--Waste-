import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  BrainCircuit,
  CalendarCheck,
  Camera,
  ChevronDown,
  Coins,
  Cpu,
  Gift,
  Leaf,
  PackagePlus,
  Quote,
  Recycle,
  Scale,
  ShieldCheck,
  Sparkles,
  Tag,
  Truck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ImpactAreaChart } from '../../components/charts/ImpactAreaChart';
import { FAQS, IMPACT_CHART_DATA, MOCK_TESTIMONIALS } from '../../data/mockData';
import { cn } from '../../utils/cn';

const FIVE_STEPS = [
  {
    step: '01',
    title: 'List your old electronics',
    description: 'Snap photos or upload specs of phones, laptops, appliances, or cables in under 2 minutes.',
    icon: <PackagePlus className="h-6 w-6" />,
  },
  {
    step: '02',
    title: 'Receive recycler offers',
    description: 'Matched recyclers and refurbishers submit transparent bids and recovery plans.',
    icon: <Tag className="h-6 w-6" />,
  },
  {
    step: '03',
    title: 'Compare prices',
    description: 'Benchmark every offer against AI price estimates, ratings, and EcoPoints bonuses.',
    icon: <Scale className="h-6 w-6" />,
  },
  {
    step: '04',
    title: 'Schedule collection',
    description: 'Pick a convenient doorstep or dock pickup window with verified chain-of-custody.',
    icon: <CalendarCheck className="h-6 w-6" />,
  },
  {
    step: '05',
    title: 'Track responsible processing',
    description: 'Monitor transit, refurbishment, or zero-landfill recycling and download ESG certificates.',
    icon: <Truck className="h-6 w-6" />,
  },
];

export const HowItWorksSection: React.FC = () => (
  <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-xs font-semibold uppercase tracking-wider text-[#16A34A]">
        Simple 5-Step Flow
      </p>
      <h2 className="mt-1 text-3xl font-bold text-[#1E293B]">How EcoExchange AI Works</h2>
      <p className="mt-2 text-sm text-[#64748B]">
        From idle drawer devices to verified circular recovery in five transparent steps.
      </p>
    </div>

    <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
      {FIVE_STEPS.map((item) => (
        <div key={item.step} className="eco-card relative flex flex-col p-5">
          <div className="flex items-center justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F0FDF4] text-[#16A34A]">
              {item.icon}
            </div>
            <span className="text-xl font-extrabold text-emerald-200">{item.step}</span>
          </div>
          <h3 className="mt-4 text-sm font-bold text-[#1E293B]">{item.title}</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">{item.description}</p>
        </div>
      ))}
    </div>
  </section>
);

const AI_CAPABILITIES = [
  {
    icon: <Camera className="h-6 w-6" />,
    title: 'AI Device Recognition',
    description:
      'Automatically identifies device model, hardware tier, and material composition from photos or serial descriptions.',
  },
  {
    icon: <Coins className="h-6 w-6" />,
    title: 'Smart Price Estimation',
    description:
      'Calculates fair refurbishment and precious-metal recovery ranges using live secondary-market pricing.',
  },
  {
    icon: <BrainCircuit className="h-6 w-6" />,
    title: 'Recycler Matching',
    description:
      'Routes your listing to nearby recyclers equipped for specific lithium batteries, displays, or ITAD fleets.',
  },
  {
    icon: <BarChart3 className="h-6 w-6" />,
    title: 'Environmental Impact Tracking',
    description:
      'Quantifies CO₂e emissions avoided, copper/gold recovered, and toxic heavy metals kept out of landfills.',
  },
];

export const AiFeaturesSection: React.FC = () => (
  <section className="border-y border-[#E2E8F0] bg-[#14532D] py-16 text-white">
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#22C55E]">
            <Sparkles className="h-3.5 w-3.5" />
            Intelligent Sustainability Engine
          </span>
          <h2 className="mt-3 text-3xl font-bold">Powered by EcoExchange AI</h2>
          <p className="mt-2 max-w-2xl text-sm text-emerald-100">
            Smart computer vision and circular logistics remove the guesswork from valuing,
            matching, and auditing retired electronics.
          </p>
        </div>
        <Link
          to="/how-it-works"
          className="inline-flex shrink-0 items-center rounded-lg border border-white/25 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
        >
          Explore AI Workflow &rarr;
        </Link>
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {AI_CAPABILITIES.map((cap) => (
          <div
            key={cap.title}
            className="rounded-2xl border border-white/15 bg-white/5 p-6 backdrop-blur-xs"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#22C55E]/20 text-[#22C55E]">
              {cap.icon}
            </div>
            <h3 className="text-base font-bold text-white">{cap.title}</h3>
            <p className="mt-2 text-xs leading-relaxed text-emerald-100/90">{cap.description}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);

export const EnvironmentalAndRewardsSection: React.FC = () => (
  <section className="mx-auto max-w-7xl space-y-12 px-4 py-16 sm:px-6 lg:px-8">
    {/* Environmental Impact */}
    <div className="grid items-center gap-8 lg:grid-cols-12">
      <div className="space-y-5 lg:col-span-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#16A34A]">
          Circular Economy Impact
        </p>
        <h2 className="text-3xl font-bold text-[#1E293B]">
          Closing the Loop on Electronic Waste
        </h2>
        <p className="text-sm leading-relaxed text-[#64748B]">
          Extending the life of a single laptop by two years cuts its carbon footprint by nearly
          30%. When devices reach end-of-life, responsible urban mining recovers critical gold,
          copper, cobalt, and rare-earth elements while preventing toxic heavy-metal leaching.
        </p>
        <div className="grid grid-cols-2 gap-3">
          <div className="eco-card bg-[#F0FDF4] p-4">
            <Recycle className="h-5 w-5 text-[#14532D]" />
            <p className="mt-2 text-xl font-bold text-[#14532D]">85%</p>
            <p className="text-xs text-[#64748B]">Less energy vs. virgin mining</p>
          </div>
          <div className="eco-card p-4">
            <ShieldCheck className="h-5 w-5 text-[#16A34A]" />
            <p className="mt-2 text-xl font-bold text-[#1E293B]">Zero</p>
            <p className="text-xs text-[#64748B]">Toxic landfill leakage target</p>
          </div>
        </div>
      </div>

      <div className="lg:col-span-7">
        <ImpactAreaChart
          data={IMPACT_CHART_DATA}
          title="Sample Circular Diversion & CO₂e Savings"
          subtitle="Illustrative monthly material recovery vs. carbon emissions avoided"
          height={290}
        />
      </div>
    </div>

    {/* Rewards Section */}
    <div className="eco-card overflow-hidden border-[#BBF7D0] bg-gradient-to-r from-[#F0FDF4] via-white to-[#F0FDF4] p-8">
      <div className="grid items-center gap-8 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#14532D] px-3 py-1 text-xs font-semibold text-white">
            <Gift className="h-3.5 w-3.5 text-[#22C55E]" />
            EcoPoints &amp; Sustainability Badges
          </span>
          <h2 className="text-2xl font-bold text-[#1E293B] sm:text-3xl">
            Get Rewarded for Responsible Disposal
          </h2>
          <p className="text-sm leading-relaxed text-[#64748B]">
            Every reused smartphone, refurbished laptop, or responsibly recycled appliance earns
            EcoPoints and verified digital badges—redeemable for green vouchers, tree plantings, and
            corporate ESG milestones.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link to="/register" className="eco-btn-primary">
              Earn EcoPoints Today
            </Link>
            <Link to="/awareness" className="eco-btn-outline">
              Learn About Impact Badges
            </Link>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3 lg:col-span-5 lg:grid-cols-1">
          {[
            { icon: <Award className="h-5 w-5" />, title: 'Zero-Landfill Champion Badge', pts: '+500 EcoPoints' },
            { icon: <Leaf className="h-5 w-5" />, title: 'Canopy Reforestation Credits', pts: '800 pts / 10 trees' },
            { icon: <Cpu className="h-5 w-5" />, title: 'Refurbished Tech Vouchers', pts: 'Up to $50 value' },
          ].map((badge) => (
            <div
              key={badge.title}
              className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 shadow-xs"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F0FDF4] text-[#16A34A]">
                  {badge.icon}
                </div>
                <span className="text-xs font-semibold text-[#1E293B]">{badge.title}</span>
              </div>
              <span className="text-xs font-bold text-[#14532D]">{badge.pts}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  </section>
);

export const TestimonialsSection: React.FC = () => (
  <section className="border-t border-[#E2E8F0] bg-white py-16">
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#16A34A]">
            Community Stories
          </p>
          <h2 className="mt-1 text-3xl font-bold text-[#1E293B]">
            Trusted by Households &amp; IT Teams
          </h2>
        </div>
        <span className="rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-xs font-medium text-[#64748B]">
          Illustrative Sample Testimonials
        </span>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {MOCK_TESTIMONIALS.map((item) => (
          <div key={item.id} className="eco-card flex flex-col justify-between p-6">
            <div>
              <Quote className="h-6 w-6 text-[#22C55E]" />
              <p className="mt-3 text-sm leading-relaxed text-[#1E293B]">&ldquo;{item.quote}&rdquo;</p>
            </div>
            <div className="mt-5 border-t border-[#E2E8F0] pt-4">
              <p className="text-sm font-bold text-[#14532D]">{item.name}</p>
              <p className="text-xs text-[#64748B]">
                {item.role} &bull; {item.location}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  </section>
);

export const FaqPreviewSection: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#16A34A]">
          Common Questions
        </p>
        <h2 className="mt-1 text-3xl font-bold text-[#1E293B]">Frequently Asked Questions</h2>
        <p className="mt-2 text-sm text-[#64748B]">
          Answers on e-waste eligibility, pickup logistics, pricing, data security, and rewards.
        </p>
      </div>

      <div className="mt-8 space-y-3">
        {FAQS.map((faq, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={faq.question} className="eco-card overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left"
              >
                <div className="flex items-center gap-3">
                  <span className="rounded-md bg-[#F0FDF4] px-2 py-0.5 text-[11px] font-semibold text-[#14532D]">
                    {faq.topic}
                  </span>
                  <span className="text-sm font-semibold text-[#1E293B]">{faq.question}</span>
                </div>
                <ChevronDown
                  className={cn(
                    'h-4 w-4 shrink-0 text-[#64748B] transition-transform',
                    isOpen && 'rotate-180 text-[#14532D]'
                  )}
                />
              </button>
              {isOpen && (
                <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-6 py-4 text-sm leading-relaxed text-[#64748B]">
                  {faq.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
