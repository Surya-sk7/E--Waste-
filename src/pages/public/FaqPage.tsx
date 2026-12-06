import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { FAQS } from '../../data/mockData';
import { cn } from '../../utils/cn';

export const FaqPage: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#16A34A]">Help Center</p>
        <h1 className="mt-1 text-3xl font-bold text-[#1E293B]">Frequently Asked Questions</h1>
        <p className="mt-2 text-sm text-[#64748B]">
          Guidance on e-waste eligibility, recycling standards, pickups, pricing, data security, and
          EcoPoints rewards.
        </p>
      </div>

      <div className="mt-10 space-y-3">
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
    </div>
  );
};
