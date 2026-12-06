import React from 'react';

export const TermsPage: React.FC = () => {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="eco-card space-y-6 p-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#16A34A]">Legal</p>
          <h1 className="mt-1 text-3xl font-bold text-[#1E293B]">Terms of Service</h1>
          <p className="mt-1 text-xs text-[#64748B]">Last Updated: December 1, 2026</p>
        </div>

        <section className="space-y-2 text-sm leading-relaxed text-[#64748B]">
          <h2 className="text-base font-semibold text-[#1E293B]">1. Marketplace Participation</h2>
          <p>
            Sellers warrant lawful ownership of listed electronics and accurate disclosure of
            damaged lithium batteries or hazardous materials prior to collection.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[#64748B]">
          <h2 className="text-base font-semibold text-[#1E293B]">2. Recycler &amp; Carrier Standards</h2>
          <p>
            Authorized recyclers and collection partners must maintain active environmental permits,
            liability insurance, and zero-landfill downstream traceability.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[#64748B]">
          <h2 className="text-base font-semibold text-[#1E293B]">3. Settlements &amp; Disputes</h2>
          <p>
            Payments and EcoPoints rewards are released upon verified facility intake inspection or
            milestone completion. Disputes may be escalated via the Platform Support Desk.
          </p>
        </section>
      </div>
    </div>
  );
};
