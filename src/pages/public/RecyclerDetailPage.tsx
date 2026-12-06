import React from 'react';
import { ArrowLeft, Award, Clock, Info, MapPin, ShieldCheck, Star, Truck } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { EmptyState } from '../../components/common/EmptyState';
import { MOCK_RECYCLERS } from '../../data/mockData';
import { useToast } from '../../hooks/useToast';

export const RecyclerDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { showToast } = useToast();
  const recycler = MOCK_RECYCLERS.find((r) => r.id === id);

  if (!recycler) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <EmptyState
          title="Recycler not found"
          description="The requested recycling partner profile could not be located."
          action={
            <Link to="/recyclers" className="eco-btn-primary">
              Browse Recyclers
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: 'Recyclers', href: '/recyclers' },
          { label: recycler.name },
        ]}
      />
      <Link
        to="/recyclers"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#14532D]"
      >
        <ArrowLeft className="h-4 w-4" />
        All Recyclers
      </Link>

      <div className="eco-card overflow-hidden">
        <div className="grid md:grid-cols-12">
          <div className="bg-[#F0FDF4] md:col-span-5">
            <img
              src={recycler.imageUrl}
              alt={recycler.name}
              className="h-full min-h-[240px] w-full object-cover"
            />
          </div>
          <div className="p-6 sm:p-8 md:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {recycler.verified && !recycler.isDemoPartner ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#14532D] px-3 py-1 text-xs font-semibold text-white">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#22C55E]" />
                  Verified Real Business
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900">
                  <Info className="h-3.5 w-3.5 text-amber-600" />
                  Demo Partner (Illustrative)
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#F0FDF4] px-2.5 py-1 text-sm font-bold text-[#14532D]">
                <Star className="h-4 w-4 fill-[#22C55E] text-[#22C55E]" />
                {recycler.rating.toFixed(1)} ({recycler.reviewCount} sample reviews)
              </span>
            </div>

            <h1 className="mt-4 text-2xl font-bold text-[#1E293B]">{recycler.name}</h1>
            <p className="mt-1 text-sm font-medium text-[#16A34A]">{recycler.tagline}</p>
            <p className="mt-2 text-xs text-[#64748B]">{recycler.address}</p>
            <p className="mt-4 text-sm leading-relaxed text-[#64748B]">{recycler.description}</p>

            <div className="mt-5 grid grid-cols-3 gap-3 rounded-xl bg-[#F8FAFC] p-4 text-xs">
              <div>
                <p className="flex items-center gap-1 text-[#64748B]">
                  <MapPin className="h-3.5 w-3.5 text-[#16A34A]" />
                  Hub
                </p>
                <p className="mt-1 font-semibold text-[#1E293B]">{recycler.location}</p>
              </div>
              <div>
                <p className="flex items-center gap-1 text-[#64748B]">
                  <Truck className="h-3.5 w-3.5 text-[#16A34A]" />
                  Radius
                </p>
                <p className="mt-1 font-semibold text-[#1E293B]">{recycler.pickupRadiusKm} km</p>
              </div>
              <div>
                <p className="flex items-center gap-1 text-[#64748B]">
                  <Clock className="h-3.5 w-3.5 text-[#16A34A]" />
                  Turnaround
                </p>
                <p className="mt-1 font-semibold text-[#1E293B]">{recycler.turnaroundDays} days</p>
              </div>
            </div>

            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Accepted Electronics &amp; Credentials
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {recycler.acceptedElectronics.map((item) => (
                  <span
                    key={item}
                    className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-[#1E293B]"
                  >
                    {item}
                  </span>
                ))}
                {recycler.certifications.map((cert) => (
                  <span
                    key={cert}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-1 text-xs font-semibold text-[#14532D]"
                  >
                    <Award className="h-3.5 w-3.5 text-[#16A34A]" />
                    {cert}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() =>
                  showToast({
                    title: 'Quote request queued (Demo)',
                    description: `${recycler.name} has been notified to review your upcoming e-waste lot.`,
                    variant: 'success',
                  })
                }
                className="eco-btn-primary"
              >
                Request Direct Quote
              </button>
              <Link to="/user/listings/create" className="eco-btn-outline">
                List Devices for Bid
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
