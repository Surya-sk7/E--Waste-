import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useNotifications } from '../../hooks/useNotifications';
import { cn } from '../../utils/cn';

export const NotificationDropdown: React.FC = () => {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const visibleNotifications = useMemo(() => {
    if (categoryFilter === 'ALL') return notifications;
    return notifications.filter((n) => n.category === categoryFilter);
  }, [notifications, categoryFilter]);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Notifications"
        className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#1E293B] hover:border-[#16A34A] hover:bg-[#F0FDF4]"
      >
        <Bell className="h-4.5 w-4.5" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-[#16A34A] px-1 text-[11px] font-bold text-white">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-40 mt-2 w-96 max-w-[92vw] rounded-xl border border-[#E2E8F0] bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3">
            <span className="text-sm font-semibold text-[#1E293B]">Notification Center</span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#16A34A] hover:text-[#14532D]"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="flex gap-1.5 overflow-x-auto border-b border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2">
            {[
              'ALL',
              'New Offer',
              'Offer Accepted',
              'Pickup Scheduled',
              'Pickup Completed',
              'Processing Update',
              'Certificate Ready',
              'Account Verification',
            ].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={cn(
                  'shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition-colors',
                  categoryFilter === cat
                    ? 'bg-[#14532D] text-white'
                    : 'border border-[#E2E8F0] bg-white text-[#64748B]'
                )}
              >
                {cat === 'ALL' ? 'All' : cat}
              </button>
            ))}
          </div>

          <div className="max-h-72 divide-y divide-[#E2E8F0] overflow-y-auto">
            {visibleNotifications.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => markAsRead(item.id)}
                className={cn(
                  'w-full px-4 py-3 text-left transition-colors hover:bg-[#F8FAFC]',
                  !item.read && 'bg-[#F0FDF4]/60'
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    {item.category && (
                      <span className="mr-1.5 rounded bg-[#F0FDF4] px-1.5 py-0.5 text-[10px] font-bold text-[#14532D]">
                        {item.category}
                      </span>
                    )}
                    <span className="text-xs font-semibold text-[#1E293B]">{item.title}</span>
                  </div>
                  {!item.read && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#22C55E]" />}
                </div>
                <p className="mt-1 text-xs text-[#64748B]">{item.message}</p>
                <p className="mt-1 text-[11px] text-slate-400">{item.timestamp}</p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
