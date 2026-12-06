import React from 'react';
import { ArrowRight, Leaf, MapPin, Scale, Sparkles, Tag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Listing } from '../../types';
import { formatCurrency, formatWeight } from '../../utils/formatters';
import { StatusBadge } from '../common/StatusBadge';

interface ListingCardProps {
  listing: Listing;
  viewMode?: 'grid' | 'list';
}

export const ListingCard: React.FC<ListingCardProps> = ({ listing, viewMode = 'grid' }) => {
  if (viewMode === 'list') {
    return (
      <div className="eco-card group flex flex-col overflow-hidden transition-all hover:border-[#16A34A]/50 hover:shadow-card-hover sm:flex-row">
        <div className="relative h-48 w-full shrink-0 overflow-hidden bg-[#F0FDF4] sm:h-auto sm:w-56">
          <img
            src={listing.imageUrl}
            alt={listing.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
          <div className="absolute left-3 top-3">
            <StatusBadge status={listing.condition} />
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-between p-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold uppercase tracking-wide text-[#16A34A]">
                  {listing.category}
                </span>
                <span className="text-slate-300">&bull;</span>
                <span className="inline-flex items-center gap-1 font-medium text-[#1E293B]">
                  <Tag className="h-3 w-3 text-[#64748B]" />
                  {listing.brand}
                </span>
              </div>
              <StatusBadge status={listing.status} />
            </div>

            <h3 className="mt-1.5 text-lg font-bold text-[#1E293B]">{listing.title}</h3>
            <p className="mt-1 line-clamp-2 text-sm text-[#64748B]">{listing.description}</p>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[#E2E8F0] pt-3.5">
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#64748B]">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[#16A34A]" />
                {listing.location}
              </span>
              <span className="inline-flex items-center gap-1">
                <Scale className="h-3.5 w-3.5 text-[#16A34A]" />
                {formatWeight(listing.estimatedWeightKg)}
              </span>
              <span className="inline-flex items-center gap-1">
                <Leaf className="h-3.5 w-3.5 text-[#16A34A]" />
                {listing.co2SavedKg} kg CO₂e
              </span>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-[11px] font-medium text-[#64748B]">Estimated Value</p>
                <p className="text-lg font-bold text-[#14532D]">
                  {formatCurrency(listing.estimatedValueUsd)}
                </p>
              </div>
              <Link to={`/marketplace/${listing.id}`} className="eco-btn-primary py-2 text-xs">
                View Details
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="eco-card group flex flex-col overflow-hidden transition-all hover:-translate-y-0.5 hover:border-[#16A34A]/50 hover:shadow-card-hover">
      <div className="relative h-44 w-full overflow-hidden bg-[#F0FDF4]">
        <img
          src={listing.imageUrl}
          alt={listing.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3">
          <StatusBadge status={listing.condition} />
        </div>
        <div className="absolute right-3 top-3 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-[#1E293B] shadow-xs">
          {listing.brand}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#16A34A]">
            {listing.category}
          </p>
          <span className="inline-flex items-center gap-1 text-xs text-[#64748B]">
            <MapPin className="h-3.5 w-3.5 text-[#16A34A]" />
            {listing.location}
          </span>
        </div>

        <h3 className="mt-1.5 line-clamp-2 text-base font-bold text-[#1E293B]">{listing.title}</h3>
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#64748B]">
          {listing.description}
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2 rounded-lg bg-[#F8FAFC] p-2.5 text-xs">
          <div className="flex items-center gap-1.5 text-[#64748B]">
            <Scale className="h-3.5 w-3.5 text-[#16A34A]" />
            <span>{formatWeight(listing.estimatedWeightKg)}</span>
          </div>
          <div className="flex items-center gap-1.5 text-[#64748B]">
            <Leaf className="h-3.5 w-3.5 text-[#16A34A]" />
            <span>{listing.co2SavedKg} kg CO₂e</span>
          </div>
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-[#E2E8F0] pt-3.5">
          <div>
            <p className="flex items-center gap-1 text-[11px] font-medium text-[#64748B]">
              <Sparkles className="h-3 w-3 text-[#22C55E]" />
              Est. Value
            </p>
            <p className="text-lg font-bold text-[#14532D]">
              {formatCurrency(listing.estimatedValueUsd)}
            </p>
          </div>
          <Link to={`/marketplace/${listing.id}`} className="eco-btn-outline py-2 text-xs">
            View Details
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
};
