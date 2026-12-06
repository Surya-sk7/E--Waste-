import React from 'react';
import { cn } from '../../utils/cn';

type BadgeTone = 'green' | 'amber' | 'blue' | 'red' | 'slate';

const TONE_CLASSES: Record<BadgeTone, string> = {
  green: 'bg-[#F0FDF4] text-[#14532D] border-[#BBF7D0]',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  blue: 'bg-sky-50 text-sky-800 border-sky-200',
  red: 'bg-rose-50 text-rose-800 border-rose-200',
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
};

const STATUS_TO_TONE: Record<string, BadgeTone> = {
  active: 'green',
  verified: 'green',
  completed: 'green',
  accepted: 'green',
  delivered: 'green',
  resolved: 'green',
  working: 'green',
  refurbishable: 'blue',
  confirmed: 'blue',
  assigned: 'blue',
  'en route': 'blue',
  'in transit': 'blue',
  'in processing': 'blue',
  'pickup scheduled': 'blue',
  processing: 'blue',
  collected: 'blue',
  approved: 'green',
  reusable: 'green',
  refurbished: 'green',
  'recycling confirmed': 'green',
  'paid (demo)': 'green',
  'pending (demo)': 'amber',
  'pending review': 'amber',
  'under refurbishment': 'blue',
  'awaiting recycling': 'amber',
  'sent for recycling': 'blue',
  'open dispute': 'red',
  flagged: 'amber',
  escalated: 'red',
  removed: 'red',
  revoked: 'red',
  failed: 'red',
  'customer unavailable': 'amber',
  'product unavailable': 'amber',
  'pickup failed': 'red',
  'in inspection': 'blue',
  rescheduled: 'amber',
  'pending confirmation': 'amber',
  'under review': 'amber',
  pending: 'amber',
  'pending pickup': 'amber',
  'pending audit': 'amber',
  investigating: 'amber',
  countered: 'amber',
  medium: 'amber',
  'parts only': 'amber',
  'minor issues': 'amber',
  open: 'red',
  high: 'red',
  rejected: 'red',
  expired: 'red',
  cancelled: 'red',
  'non-working': 'red',
  'damaged / parts only': 'red',
  declined: 'red',
  disputed: 'red',
  suspended: 'red',
  withdrawn: 'slate',
  'not submitted': 'slate',
  draft: 'slate',
  low: 'slate',
  'scrap / raw material': 'slate',
};

interface StatusBadgeProps {
  status: string;
  tone?: BadgeTone;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, tone, className }) => {
  const resolvedTone = tone ?? STATUS_TO_TONE[status.toLowerCase()] ?? 'slate';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
        TONE_CLASSES[resolvedTone],
        className
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
      {status}
    </span>
  );
};
