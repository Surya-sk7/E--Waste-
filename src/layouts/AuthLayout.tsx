import React from 'react';
import { Leaf, ShieldCheck } from 'lucide-react';
import { Link, Outlet } from 'react-router-dom';

export const AuthLayout: React.FC = () => {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <div className="border-b border-[#E2E8F0] bg-white px-4 py-4 sm:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#14532D] text-white">
              <Leaf className="h-5 w-5 text-[#22C55E]" />
            </div>
            <span className="text-lg font-bold text-[#14532D]">
              EcoExchange <span className="text-[#16A34A]">AI</span>
            </span>
          </Link>
          <Link to="/marketplace" className="text-sm font-medium text-[#64748B] hover:text-[#14532D]">
            Explore Marketplace &rarr;
          </Link>
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-8 px-4 py-10 sm:px-8 lg:grid-cols-12">
        <div className="hidden rounded-2xl bg-[#14532D] p-8 text-white shadow-lg lg:col-span-5 lg:block">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#22C55E]">
            <ShieldCheck className="h-4 w-4" />
            Verified Circular Network
          </div>
          <h2 className="mt-5 text-2xl font-bold leading-snug">
            Turn retired electronics into verified circular value.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-emerald-100">
            Connect seamlessly with R2v3-certified recyclers, AI-driven fair valuations, insured
            doorstep pickups, and audit-ready ESG certificates.
          </p>
          <div className="mt-8 grid grid-cols-2 gap-4 border-t border-white/15 pt-6">
            <div>
              <p className="text-2xl font-bold text-[#22C55E]">98.4%</p>
              <p className="text-xs text-emerald-100">Material recovery rate</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-[#22C55E]">14,200+ t</p>
              <p className="text-xs text-emerald-100">E-waste diverted safely</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <Outlet />
        </div>
      </div>
    </div>
  );
};
