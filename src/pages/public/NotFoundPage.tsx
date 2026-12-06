import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 text-center">
      <span className="rounded-full bg-[#F0FDF4] px-3 py-1 text-xs font-bold text-[#14532D]">
        404 — Page Not Found
      </span>
      <h1 className="mt-4 text-3xl font-bold text-[#1E293B]">We couldn&apos;t find that page</h1>
      <p className="mt-2 text-sm text-[#64748B]">
        The route you requested does not exist or has been moved.
      </p>
      <Link to="/" className="eco-btn-primary mt-6">
        <ArrowLeft className="h-4 w-4" />
        Return to Home
      </Link>
    </div>
  );
};
