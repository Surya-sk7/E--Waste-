import React from 'react';
import { AlertTriangle, Globe2, Info, Leaf, Recycle, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DEMO_IMPACT_STATS } from '../../data/mockData';

export const AboutPage: React.FC = () => {
  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#16A34A]">
          About EcoExchange AI
        </p>
        <h1 className="mt-2 text-3xl font-bold text-[#1E293B] sm:text-4xl">
          Our Mission: Turning the Global E-Waste Crisis Into a Circular Economy
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[#64748B]">
          Electronic waste is the fastest-growing solid waste stream in the world, yet less than a
          quarter is formally collected and recycled. EcoExchange AI exists to give every unused
          device a measurable second life—either through direct reuse and refurbishment or clean,
          closed-loop material recovery.
        </p>
      </div>

      {/* Problem vs Circular Solution */}
      <div className="grid gap-6 md:grid-cols-3">
        <div className="eco-card p-6">
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-bold text-[#1E293B]">The E-Waste Problem</h2>
          <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
            Discarded smartphones, laptops, TVs, and appliances leach lead, mercury, and flame
            retardants into groundwater while wasting billions of dollars in recoverable gold,
            copper, and rare earths.
          </p>
        </div>

        <div className="eco-card p-6">
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#F0FDF4] text-[#16A34A]">
            <Recycle className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-bold text-[#1E293B]">Circular Economy Model</h2>
          <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
            We prioritize reuse first, refurbishment second, and zero-landfill urban mining third—
            maximizing economic return for owners while minimizing raw mineral extraction.
          </p>
        </div>

        <div className="eco-card p-6">
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#F0FDF4] text-[#14532D]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-bold text-[#1E293B]">Safe, Audited Disposal</h2>
          <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
            From battery hazard flagging and NIST-aligned drive wiping to tracked pickup logistics,
            safe disposal is built into every step of the exchange.
          </p>
        </div>
      </div>

      {/* Illustrative Impact Metrics */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-[#1E293B]">Platform Impact Benchmarks</h2>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-900">
            <Info className="h-3.5 w-3.5 text-amber-600" />
            Illustrative sample metrics for frontend preview
          </span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DEMO_IMPACT_STATS.map((stat) => (
            <div key={stat.id} className="eco-card p-5">
              <p className="text-xs font-semibold uppercase text-[#64748B]">{stat.label}</p>
              <p className="mt-2 text-2xl font-bold text-[#14532D]">{stat.value}</p>
              <p className="mt-1 text-xs text-[#64748B]">{stat.detail}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="eco-card flex flex-col items-start justify-between gap-4 bg-[#F0FDF4] p-8 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <Globe2 className="mt-1 h-6 w-6 shrink-0 text-[#14532D]" />
          <div>
            <h2 className="text-xl font-bold text-[#1E293B]">Join the Circular Network</h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Whether you are recycling one smartphone or decommissioning an enterprise fleet, start
              today.
            </p>
          </div>
        </div>
        <div className="flex gap-3">
          <Link to="/awareness" className="eco-btn-outline">
            <Leaf className="h-4 w-4 text-[#16A34A]" />
            Read Awareness Guides
          </Link>
          <Link to="/register" className="eco-btn-primary">
            Get Started
          </Link>
        </div>
      </div>
    </div>
  );
};
