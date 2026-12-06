import React from 'react';
import { Info, Mail, Map, MapPin, ShieldCheck, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { RecyclerProfile } from '../../types';

interface RecyclerCardProps {
  recycler: RecyclerProfile;
  onContact?: (recycler: RecyclerProfile) => void;
  onViewMap?: (recycler: RecyclerProfile) => void;
}

export const RecyclerCard: React.FC<RecyclerCardProps> = ({
  recycler,
  onContact,
  onViewMap,
}) => {
  return (
    <div className="eco-card flex flex-col overflow-hidden transition-all hover:-translate-y-0.5 hover:border-[#16A34A]/50 hover:shadow-card-hover">
      <div className="relative h-40 w-full overflow-hidden bg-[#F0FDF4]">
        <img
          src={recycler.imageUrl}
          alt={recycler.name}
          className="h-full w-full object-cover"
        />
        <div className="absolute left-3 top-3">
          {recycler.verified && !recycler.isDemoPartner ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#14532D] px-2.5 py-1 text-xs font-semibold text-white">
              <ShieldCheck className="h-3.5 w-3.5 text-[#22C55E]" />
              Verified Real Business
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900">
              <Info className="h-3.5 w-3.5 text-amber-600" />
              Demo Partner (Sample)
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <Link
            to={`/recyclers/${recycler.id}`}
            className="text-base font-bold text-[#1E293B] hover:text-[#14532D]"
          >
            {recycler.name}
          </Link>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#F0FDF4] px-2 py-0.5 text-xs font-semibold text-[#14532D]">
            <Star className="h-3.5 w-3.5 fill-[#22C55E] text-[#22C55E]" />
            {recycler.rating.toFixed(1)}
          </span>
        </div>

        <p className="mt-1.5 flex items-start gap-1.5 text-xs text-[#64748B]">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#16A34A]" />
          <span>{recycler.address}</span>
        </p>

        <div className="mt-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            Accepted Electronics
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {recycler.acceptedElectronics.map((item) => (
              <span
                key={item}
                className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#1E293B]"
              >
                {item}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-auto grid grid-cols-2 gap-2 border-t border-[#E2E8F0] pt-4">
          {onContact ? (
            <button
              type="button"
              onClick={() => onContact(recycler)}
              className="eco-btn-primary py-2 text-xs"
            >
              <Mail className="h-3.5 w-3.5" />
              Contact
            </button>
          ) : (
            <Link to={`/recyclers/${recycler.id}`} className="eco-btn-primary py-2 text-xs">
              <Mail className="h-3.5 w-3.5" />
              Contact
            </Link>
          )}

          {onViewMap ? (
            <button
              type="button"
              onClick={() => onViewMap(recycler)}
              className="eco-btn-outline py-2 text-xs"
            >
              <Map className="h-3.5 w-3.5" />
              View on Map
            </button>
          ) : (
            <Link to={`/recyclers/${recycler.id}`} className="eco-btn-outline py-2 text-xs">
              <Map className="h-3.5 w-3.5" />
              View on Map
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};
