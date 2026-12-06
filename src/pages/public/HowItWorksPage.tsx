import React from 'react';
import { CalendarCheck, PackagePlus, Scale, ShieldCheck, Tag, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';

const STEPS = [
  {
    step: '01',
    title: 'List your old electronics',
    description:
      'Submit device specs or photos across 9 electronics categories. EcoExchange AI identifies hardware tiers and generates a fair price estimate.',
    icon: <PackagePlus className="h-6 w-6" />,
  },
  {
    step: '02',
    title: 'Receive recycler offers',
    description:
      'Matched refurbishers and recycling facilities review your listing and send transparent acquisition or responsible disposal offers.',
    icon: <Tag className="h-6 w-6" />,
  },
  {
    step: '03',
    title: 'Compare prices',
    description:
      'Compare monetary payouts, EcoPoints rewards, facility ratings, and data-sanitization commitments side-by-side.',
    icon: <Scale className="h-6 w-6" />,
  },
  {
    step: '04',
    title: 'Schedule collection',
    description:
      'Book a convenient doorstep or loading-dock pickup window with licensed collection fleets and barcode manifest tracking.',
    icon: <CalendarCheck className="h-6 w-6" />,
  },
  {
    step: '05',
    title: 'Track responsible processing',
    description:
      'Follow every milestone from pickup to refurbishment or closed-loop metal recovery and download audit-ready ESG certificates.',
    icon: <Truck className="h-6 w-6" />,
  },
];

export const HowItWorksPage: React.FC = () => {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F0FDF4] px-3 py-1 text-xs font-semibold text-[#14532D]">
          <ShieldCheck className="h-4 w-4 text-[#16A34A]" />
          5-Step Circular Workflow
        </span>
        <h1 className="mt-3 text-3xl font-bold text-[#1E293B] sm:text-4xl">
          How EcoExchange AI Works
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#64748B]">
          Give your old electronics a second life through five transparent, trackable steps.
        </p>
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {STEPS.map((item) => (
          <div key={item.step} className="eco-card p-6">
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F0FDF4] text-[#16A34A]">
                {item.icon}
              </div>
              <span className="text-2xl font-extrabold text-emerald-200">{item.step}</span>
            </div>
            <h2 className="mt-5 text-lg font-bold text-[#1E293B]">{item.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#64748B]">{item.description}</p>
          </div>
        ))}
      </div>

      <div className="mt-12 flex flex-col items-center justify-between gap-4 rounded-2xl bg-[#14532D] p-8 text-white sm:flex-row">
        <div>
          <h3 className="text-xl font-bold">Ready to launch your first listing?</h3>
          <p className="mt-1 text-sm text-emerald-100">
            Start recycling as an individual, business, recycler, or collection partner.
          </p>
        </div>
        <div className="flex gap-3">
          <Link to="/marketplace" className="eco-btn-outline border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white">
            Explore Marketplace
          </Link>
          <Link
            to="/register"
            className="inline-flex items-center rounded-lg bg-[#22C55E] px-5 py-2.5 text-sm font-semibold text-[#14532D] hover:bg-emerald-400"
          >
            Start Recycling
          </Link>
        </div>
      </div>
    </div>
  );
};
