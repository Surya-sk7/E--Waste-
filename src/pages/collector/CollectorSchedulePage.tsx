import React, { useMemo, useState } from 'react';
import { Calendar as CalendarIcon, CalendarClock, List, MapPin } from 'lucide-react';
import { DashboardSectionShell } from '../../components/common/DashboardSectionShell';
import { EmptyState } from '../../components/common/EmptyState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useCollectorPortal } from '../../contexts/CollectorPortalContext';
import { cn } from '../../utils/cn';
import { formatDate } from '../../utils/formatters';

const TODAY_ISO = '2026-12-06';

type ScheduleFilter = 'Today' | 'Upcoming' | 'Completed' | 'Rescheduled';

export const CollectorSchedulePage: React.FC = () => {
  const { assignments } = useCollectorPortal();
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [scheduleTab, setScheduleTab] = useState<ScheduleFilter>('Today');
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (viewMode === 'calendar' && selectedDay) {
      return assignments.filter((a) => a.scheduledDate === selectedDay);
    }
    if (scheduleTab === 'Today') {
      return assignments.filter((a) => a.scheduledDate === TODAY_ISO);
    }
    if (scheduleTab === 'Upcoming') {
      return assignments.filter(
        (a) =>
          a.scheduledDate >= TODAY_ISO &&
          a.status !== 'Completed' &&
          a.status !== 'Cancelled' &&
          a.status !== 'Rejected'
      );
    }
    if (scheduleTab === 'Completed') {
      return assignments.filter((a) => a.status === 'Completed');
    }
    return assignments.filter((a) => a.status === 'Rescheduled');
  }, [assignments, scheduleTab, viewMode, selectedDay]);

  // December 2026 calendar days (Dec 1, 2026 is Tuesday => index 2)
  const calendarDays = useMemo(() => {
    const days: Array<{ iso: string | null; dayNum: number | null; count: number }> = [
      { iso: null, dayNum: null, count: 0 },
      { iso: null, dayNum: null, count: 0 },
    ];
    for (let d = 1; d <= 31; d++) {
      const iso = `2026-12-${String(d).padStart(2, '0')}`;
      const count = assignments.filter((a) => a.scheduledDate === iso).length;
      days.push({ iso, dayNum: d, count });
    }
    return days;
  }, [assignments]);

  return (
    <DashboardSectionShell
      title="Pickup Schedule"
      description="Switch between Calendar and List views for today's, upcoming, completed, and rescheduled pickups."
      breadcrumbs={[
        { label: 'Dashboard', href: '/collector/dashboard' },
        { label: 'Pickup Schedule' },
      ]}
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setViewMode('list');
              setSelectedDay(null);
            }}
            className={cn(
              'inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold',
              viewMode === 'list'
                ? 'border-[#14532D] bg-[#14532D] text-white'
                : 'border-[#E2E8F0] bg-white text-[#64748B]'
            )}
          >
            <List className="h-4 w-4" />
            List View
          </button>
          <button
            type="button"
            onClick={() => setViewMode('calendar')}
            className={cn(
              'inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold',
              viewMode === 'calendar'
                ? 'border-[#14532D] bg-[#14532D] text-white'
                : 'border-[#E2E8F0] bg-white text-[#64748B]'
            )}
          >
            <CalendarIcon className="h-4 w-4" />
            Calendar View
          </button>
        </div>
      }
    >
      {viewMode === 'list' && (
        <div className="eco-card flex flex-wrap gap-2 p-3">
          {(
            [
              { label: "Today's Schedule", value: 'Today' },
              { label: 'Upcoming Pickups', value: 'Upcoming' },
              { label: 'Completed Pickups', value: 'Completed' },
              { label: 'Rescheduled Pickups', value: 'Rescheduled' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setScheduleTab(tab.value)}
              className={cn(
                'min-h-[40px] rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors',
                scheduleTab === tab.value
                  ? 'bg-[#14532D] text-white'
                  : 'bg-[#F8FAFC] text-[#64748B] hover:text-[#14532D]'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {viewMode === 'calendar' && (
        <div className="eco-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-bold text-[#1E293B]">December 2026</h3>
            {selectedDay && (
              <button
                type="button"
                onClick={() => setSelectedDay(null)}
                className="text-xs font-semibold text-[#16A34A] hover:underline"
              >
                Clear date filter ({formatDate(selectedDay)})
              </button>
            )}
          </div>
          <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-semibold text-[#64748B]">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1.5">
            {calendarDays.map((cell, idx) =>
              cell.iso ? (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => setSelectedDay(cell.iso === selectedDay ? null : cell.iso)}
                  className={cn(
                    'flex min-h-[56px] flex-col items-center justify-between rounded-xl border p-1.5 text-xs transition-colors',
                    selectedDay === cell.iso
                      ? 'border-[#14532D] bg-[#14532D] text-white'
                      : cell.iso === TODAY_ISO
                      ? 'border-[#16A34A] bg-[#F0FDF4] text-[#14532D]'
                      : 'border-[#E2E8F0] bg-white text-[#1E293B] hover:border-[#16A34A]'
                  )}
                >
                  <span className="font-semibold">{cell.dayNum}</span>
                  {cell.count > 0 && (
                    <span
                      className={cn(
                        'rounded-full px-1.5 py-0.5 text-[10px] font-bold',
                        selectedDay === cell.iso
                          ? 'bg-[#22C55E] text-[#14532D]'
                          : 'bg-[#14532D] text-white'
                      )}
                    >
                      {cell.count} stop{cell.count > 1 ? 's' : ''}
                    </span>
                  )}
                </button>
              ) : (
                <div key={`empty-${idx}`} className="min-h-[56px]" />
              )
            )}
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          title="No pickups in this schedule view"
          description="Select another schedule tab or calendar date."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((task) => (
            <div key={task.id} className="eco-card p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#14532D]">
                  <CalendarClock className="h-4 w-4 text-[#16A34A]" />
                  {formatDate(task.scheduledDate)} &bull; {task.timeSlot}
                </span>
                <StatusBadge status={task.status} />
              </div>
              <h3 className="mt-2.5 text-base font-bold text-[#1E293B]">{task.productName}</h3>
              <p className="mt-1 text-xs text-[#64748B]">
                {task.id} &bull; Customer: {task.customerName}
              </p>
              <p className="mt-2 flex items-start gap-1.5 text-xs text-[#64748B]">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#16A34A]" />
                {task.pickupAddress}
              </p>
            </div>
          ))}
        </div>
      )}
    </DashboardSectionShell>
  );
};
