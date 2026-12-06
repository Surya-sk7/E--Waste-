import React from 'react';

export const PrivacyPage: React.FC = () => {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="eco-card space-y-6 p-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#16A34A]">Legal</p>
          <h1 className="mt-1 text-3xl font-bold text-[#1E293B]">Privacy Policy</h1>
          <p className="mt-1 text-xs text-[#64748B]">Effective Date: December 1, 2026</p>
        </div>

        <section className="space-y-2 text-sm leading-relaxed text-[#64748B]">
          <h2 className="text-base font-semibold text-[#1E293B]">1. Data Collection &amp; Purpose</h2>
          <p>
            EcoExchange AI collects account registration details, device specifications, pickup
            addresses, and compliance documentation strictly to facilitate certified e-waste
            valuations, pickups, and ESG reporting.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[#64748B]">
          <h2 className="text-base font-semibold text-[#1E293B]">2. Device Data Sanitization</h2>
          <p>
            Authorized recyclers must adhere to NIST 800-88 Rev. 1 or equivalent physical
            destruction standards. No personal user files stored on recycled hardware are accessed or
            retained by EcoExchange AI.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[#64748B]">
          <h2 className="text-base font-semibold text-[#1E293B]">3. Your Rights</h2>
          <p>
            You may export, update, or request deletion of your account profile at any time through
            your account settings or by contacting privacy@ecoexchange.ai.
          </p>
        </section>
      </div>
    </div>
  );
};
