import React, { useState } from 'react';
import {
  ArrowRight,
  Info,
  MapPin,
  Search,
  Sparkles,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { ListingCard } from '../../components/cards/ListingCard';
import { RecyclerCard } from '../../components/cards/RecyclerCard';
import { Modal } from '../../components/common/Modal';
import { FormInput } from '../../components/forms/FormInput';
import {
  DEMO_IMPACT_STATS,
  ELECTRONIC_CATEGORIES,
  MOCK_LISTINGS,
  MOCK_RECYCLERS,
  PLACEHOLDER_IMAGES,
} from '../../data/mockData';
import { useToast } from '../../hooks/useToast';
import { RecyclerProfile } from '../../types';
import {
  AiFeaturesSection,
  EnvironmentalAndRewardsSection,
  FaqPreviewSection,
  HowItWorksSection,
  TestimonialsSection,
} from './HomeSections';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [heroQuery, setHeroQuery] = useState('');
  const [contactTarget, setContactTarget] = useState<RecyclerProfile | null>(null);
  const [mapTarget, setMapTarget] = useState<RecyclerProfile | null>(null);
  const [contactMessage, setContactMessage] = useState('');

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = heroQuery.trim();
    if (!trimmed) {
      navigate('/marketplace');
      return;
    }
    const lower = trimmed.toLowerCase();
    if (lower.includes('recycl') || lower.includes('hub') || lower.includes('pickup')) {
      navigate(`/recyclers?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate(`/marketplace?q=${encodeURIComponent(trimmed)}`);
    }
  };

  const handleSendRecyclerContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (contactTarget) {
      showToast({
        title: 'Inquiry sent (Demo)',
        description: `Your message to ${contactTarget.name} has been queued.`,
        variant: 'success',
      });
    }
    setContactTarget(null);
    setContactMessage('');
  };

  return (
    <div>
      {/* 1. Hero Section */}
      <section className="border-b border-[#E2E8F0] bg-gradient-to-b from-[#F0FDF4] to-[#F8FAFC]">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#BBF7D0] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#14532D] shadow-xs">
              <Sparkles className="h-3.5 w-3.5 text-[#16A34A]" />
              Smart Circular Electronics Platform
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-[#1E293B] sm:text-5xl">
              Give Your Old Electronics a{' '}
              <span className="text-[#14532D]">Second Life.</span>
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-[#64748B] sm:text-lg">
              Sell, exchange, donate, or responsibly recycle your unused electronics through one
              smart platform.
            </p>

            {/* Hero Search Box */}
            <form
              onSubmit={handleHeroSearch}
              className="flex flex-col gap-2 rounded-2xl border border-[#E2E8F0] bg-white p-2 shadow-card sm:flex-row sm:items-center"
            >
              <div className="relative flex flex-1 items-center">
                <Search className="pointer-events-none absolute left-3.5 h-4.5 w-4.5 text-[#64748B]" />
                <input
                  type="text"
                  value={heroQuery}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  placeholder="Search electronic devices or recycling services..."
                  className="w-full rounded-xl py-2.5 pl-10 pr-3 text-sm text-[#1E293B] placeholder:text-[#64748B] focus:outline-none"
                />
              </div>
              <button type="submit" className="eco-btn-primary shrink-0 rounded-xl px-5 py-2.5">
                Search
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-3.5">
              <Link to="/register" className="eco-btn-primary px-6 py-3">
                Start Recycling
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/marketplace" className="eco-btn-outline px-6 py-3">
                Explore Marketplace
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="eco-card overflow-hidden p-4">
              <img
                src={PLACEHOLDER_IMAGES.hero}
                alt="EcoExchange AI electronics recycling and refurbishment workbench"
                className="h-64 w-full rounded-xl bg-[#F0FDF4] object-cover sm:h-72"
              />
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#F0FDF4] p-3">
                  <p className="text-xs font-medium text-[#64748B]">AI Valuation</p>
                  <p className="mt-0.5 text-sm font-bold text-[#14532D]">Instant Price Range</p>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] p-3">
                  <p className="text-xs font-medium text-[#64748B]">Doorstep Collection</p>
                  <p className="mt-0.5 text-sm font-bold text-[#1E293B]">Tracked Custody</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Impact Statistics (Illustrative Demo Metrics) */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-[#1E293B]">Platform Impact Snapshot</h2>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-900">
            <Info className="h-3.5 w-3.5 text-amber-600" />
            Demo statistics are illustrative until connected to verified live telemetry
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DEMO_IMPACT_STATS.map((stat) => (
            <div key={stat.id} className="eco-card p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                {stat.label}
              </p>
              <p className="mt-2 text-2xl font-extrabold text-[#14532D]">{stat.value}</p>
              <p className="mt-1 text-xs text-[#64748B]">{stat.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Electronic Categories (9 Categories) */}
      <section className="border-t border-[#E2E8F0] bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#16A34A]">
                Accepted Electronics
              </p>
              <h2 className="mt-1 text-3xl font-bold text-[#1E293B]">
                Explore E-Waste Categories
              </h2>
              <p className="mt-1.5 text-sm text-[#64748B]">
                From pocket smartphones to home appliances and copper cables—find the right channel.
              </p>
            </div>
            <Link to="/marketplace" className="eco-btn-outline">
              Browse Full Catalog
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {ELECTRONIC_CATEGORIES.map((cat) => (
              <div
                key={cat.id}
                className="eco-card group flex flex-col overflow-hidden transition-all hover:-translate-y-0.5 hover:border-[#16A34A]/50 hover:shadow-card-hover"
              >
                <div className="h-40 w-full overflow-hidden bg-[#F0FDF4]">
                  <img
                    src={cat.imageUrl}
                    alt={cat.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-[#1E293B]">{cat.title}</h3>
                    <span className="rounded-full bg-[#F0FDF4] px-2.5 py-0.5 text-[11px] font-semibold text-[#14532D]">
                      {cat.avgRecoveryNote}
                    </span>
                  </div>
                  <p className="mt-2 flex-1 text-xs leading-relaxed text-[#64748B]">
                    {cat.description}
                  </p>
                  <Link
                    to={`/marketplace?category=${encodeURIComponent(cat.categoryFilter)}`}
                    className="eco-btn-outline mt-4 w-full py-2 text-xs"
                  >
                    Explore
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. How It Works (5 Illustrated Steps) */}
      <HowItWorksSection />

      {/* 5. Featured Marketplace */}
      <section className="border-t border-[#E2E8F0] bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#16A34A]">
                Live Sample Listings
              </p>
              <h2 className="mt-1 text-3xl font-bold text-[#1E293B]">Featured Marketplace</h2>
              <p className="mt-1.5 text-sm text-[#64748B]">
                Compare device brands, condition tiers, locations, and AI-estimated values.
              </p>
            </div>
            <Link to="/marketplace" className="eco-btn-primary">
              Explore Marketplace
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {MOCK_LISTINGS.slice(0, 6).map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        </div>
      </section>

      {/* 6. Find Recyclers */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#16A34A]">
              Recycling Directory
            </p>
            <h2 className="mt-1 text-3xl font-bold text-[#1E293B]">Find Recyclers</h2>
            <p className="mt-1.5 text-sm text-[#64748B]">
              Connect with specialized e-waste processors near your location.
            </p>
          </div>
          <Link to="/recyclers" className="eco-btn-outline">
            View All Recyclers
          </Link>
        </div>

        <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p>
            <span className="font-semibold">Demo Partner Notice:</span> The profiles below are
            illustrative sample partners for UI demonstration. Real businesses undergo independent
            R2v3, e-Stewards, and EPA HazMat verification before receiving a Verified Real Business
            badge.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {MOCK_RECYCLERS.map((recycler) => (
            <RecyclerCard
              key={recycler.id}
              recycler={recycler}
              onContact={(r) => setContactTarget(r)}
              onViewMap={(r) => setMapTarget(r)}
            />
          ))}
        </div>
      </section>

      {/* 7. AI Features Section */}
      <AiFeaturesSection />

      {/* 8 & 9. Environmental Impact & Rewards */}
      <EnvironmentalAndRewardsSection />

      {/* 10. Testimonials */}
      <TestimonialsSection />

      {/* 11. FAQ */}
      <FaqPreviewSection />

      {/* Contact Recycler Modal */}
      <Modal
        isOpen={Boolean(contactTarget)}
        onClose={() => setContactTarget(null)}
        title={contactTarget ? `Contact ${contactTarget.name}` : 'Contact Recycler'}
        description="Send a device lot or drop-off question (demo preview)."
        footer={
          <>
            <button
              type="button"
              onClick={() => setContactTarget(null)}
              className="eco-btn-outline"
            >
              Cancel
            </button>
            <button type="submit" form="home-recycler-contact" className="eco-btn-primary">
              Send Inquiry
            </button>
          </>
        }
      >
        <form id="home-recycler-contact" onSubmit={handleSendRecyclerContact} className="space-y-4">
          <FormInput
            label="Message or Device Summary"
            required
            placeholder="e.g. 4 laptops and 2 old printers in need of pickup"
            value={contactMessage}
            onChange={(e) => setContactMessage(e.target.value)}
          />
        </form>
      </Modal>

      {/* View on Map Modal */}
      <Modal
        isOpen={Boolean(mapTarget)}
        onClose={() => setMapTarget(null)}
        title={mapTarget ? `${mapTarget.name} — Location Preview` : 'Map Preview'}
        description={mapTarget?.address}
      >
        {mapTarget && (
          <div className="space-y-4">
            <div className="flex flex-col items-center justify-center rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-8 text-center">
              <MapPin className="h-10 w-10 text-[#14532D]" />
              <p className="mt-3 text-sm font-bold text-[#1E293B]">{mapTarget.location}</p>
              <p className="mt-1 text-xs text-[#64748B]">{mapTarget.address}</p>
              <p className="mt-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#16A34A]">
                Coordinates: {mapTarget.coordinates.lat.toFixed(3)}, {mapTarget.coordinates.lng.toFixed(3)} &bull;{' '}
                {mapTarget.pickupRadiusKm} km pickup radius
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <Link
                to={`/recyclers/${mapTarget.id}`}
                onClick={() => setMapTarget(null)}
                className="eco-btn-primary text-xs"
              >
                Open Full Partner Profile
              </Link>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
