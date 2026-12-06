import React, { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Clock, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { FilterDropdown } from '../../components/common/FilterDropdown';
import { MOCK_ARTICLES } from '../../data/mockData';
import { formatDate } from '../../utils/formatters';

const SAFE_DISPOSAL_CHECKLIST = [
  'Back up personal files and sign out of iCloud, Google, or corporate MDM accounts.',
  'Perform a factory reset or request NIST 800-88 certified wipe upon pickup.',
  'Never crush, puncture, or discard swollen lithium-ion batteries in household trash.',
  'Bundle power adapters, HDMI cords, and peripherals together for higher copper recovery.',
];

export const AwarenessPage: React.FC = () => {
  const [topic, setTopic] = useState('ALL');

  const filteredArticles = useMemo(() => {
    if (topic === 'ALL') return MOCK_ARTICLES;
    return MOCK_ARTICLES.filter((a) => a.category === topic);
  }, [topic]);

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#16A34A]">
            Knowledge &amp; Sustainability
          </p>
          <h1 className="mt-1 text-3xl font-bold text-[#1E293B]">E-Waste Awareness Hub</h1>
          <p className="mt-2 text-sm text-[#64748B]">
            Understand the environmental urgency of e-waste, circular economy principles, and safe
            disposal best practices.
          </p>
        </div>

        <FilterDropdown
          label="Topic"
          value={topic}
          onChange={setTopic}
          options={[
            { label: 'All Topics', value: 'ALL' },
            { label: 'E-Waste Crisis', value: 'E-Waste Crisis' },
            { label: 'AI Valuation', value: 'AI Valuation' },
            { label: 'Safe Disposal', value: 'Safe Disposal' },
            { label: 'Circular Economy', value: 'Circular Economy' },
          ]}
        />
      </div>

      {/* Safe Disposal Guide Banner */}
      <div className="eco-card grid gap-6 border-[#BBF7D0] bg-[#F0FDF4] p-6 sm:p-8 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#14532D] px-3 py-1 text-xs font-semibold text-white">
            <ShieldAlert className="h-3.5 w-3.5 text-[#22C55E]" />
            Safe Disposal Checklist
          </span>
          <h2 className="text-2xl font-bold text-[#1E293B]">
            Prepare Devices Safely Before Collection
          </h2>
          <p className="text-sm text-[#64748B]">
            Following four simple preparation steps protects your privacy and keeps collection crews
            safe from battery hazards.
          </p>
          <Link to="/register" className="eco-btn-primary inline-flex text-xs">
            Schedule Responsible Pickup
          </Link>
        </div>

        <ul className="space-y-3 lg:col-span-7">
          {SAFE_DISPOSAL_CHECKLIST.map((step) => (
            <li
              key={step}
              className="flex items-start gap-3 rounded-xl border border-[#E2E8F0] bg-white p-3.5 text-sm text-[#1E293B]"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
              <span>{step}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Articles Grid */}
      <div className="grid gap-6 md:grid-cols-2">
        {filteredArticles.map((article) => (
          <article key={article.id} className="eco-card flex flex-col overflow-hidden">
            <img
              src={article.imageUrl}
              alt={article.title}
              className="h-48 w-full bg-[#F0FDF4] object-cover"
            />
            <div className="flex flex-1 flex-col p-6">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F0FDF4] px-2.5 py-0.5 font-semibold text-[#14532D]">
                  <BookOpen className="h-3 w-3 text-[#16A34A]" />
                  {article.category}
                </span>
                <span className="inline-flex items-center gap-1 text-[#64748B]">
                  <Clock className="h-3 w-3" />
                  {article.readTime}
                </span>
              </div>
              <h2 className="mt-3 text-lg font-bold text-[#1E293B]">{article.title}</h2>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-[#64748B]">
                {article.summary}
              </p>
              <p className="mt-4 border-t border-[#E2E8F0] pt-3 text-xs text-[#64748B]">
                Published {formatDate(article.publishedAt)}
              </p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
