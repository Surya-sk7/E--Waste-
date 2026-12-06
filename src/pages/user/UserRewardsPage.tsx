import React from 'react';
import { Award, Copy, Gift, Info, Leaf, Share2, Trophy } from 'lucide-react';
import { StatCard } from '../../components/cards/StatCard';
import { DashboardSectionShell } from '../../components/common/DashboardSectionShell';
import { DataTable, TableColumn } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useUserPortal } from '../../contexts/UserPortalContext';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { RewardHistoryEntry } from '../../types';
import { cn } from '../../utils/cn';
import { formatDate } from '../../utils/formatters';

const AVAILABLE_BADGES = [
  { name: 'First Device Diverted', requirement: '1+ completed order', unlocked: true },
  { name: 'Circular Starter', requirement: '1,000+ EcoPoints', unlocked: true },
  { name: 'Zero-Landfill Advocate', requirement: '3+ recycled items', unlocked: false },
  { name: 'Community Ambassador', requirement: '3+ referrals', unlocked: false },
];

const SAMPLE_LEADERBOARD = [
  { rank: 1, name: 'Northstar Logistics Inc. (Demo)', points: 18420, tier: 'Platinum' },
  { rank: 2, name: 'Cascade Design Studio (Demo)', points: 7940, tier: 'Gold' },
  { rank: 3, name: 'Maya Lin (You)', points: 2480, tier: 'Emerald' },
  { rank: 4, name: 'Jordan Rivera (Demo)', points: 1820, tier: 'Silver' },
];

const REWARD_CATALOG = [
  { title: 'Plant 10 Native Canopy Trees', cost: 800, category: 'Environment' },
  { title: '$25 Green Transit Credit', cost: 1500, category: 'Mobility' },
  { title: '$50 Refurbished Tech Voucher', cost: 3000, category: 'Marketplace' },
];

const REWARD_LEVELS = [
  { level: 1, name: 'Eco Starter', minPoints: 0 },
  { level: 2, name: 'Green Contributor', minPoints: 1000 },
  { level: 3, name: 'Circular Champion', minPoints: 2500 },
  { level: 4, name: 'Zero-Landfill Pioneer', minPoints: 5000 },
];

export const UserRewardsPage: React.FC = () => {
  const { user } = useAuth();
  const { rewardPoints, rewardHistory, redeemReward } = useUserPortal();
  const { showToast } = useToast();

  const currentLevel =
    [...REWARD_LEVELS].reverse().find((lvl) => rewardPoints >= lvl.minPoints) ?? REWARD_LEVELS[0];
  const nextLevel = REWARD_LEVELS.find((lvl) => lvl.minPoints > rewardPoints);
  const progressPct = nextLevel
    ? Math.min(
        100,
        Math.round(
          ((rewardPoints - currentLevel.minPoints) /
            Math.max(1, nextLevel.minPoints - currentLevel.minPoints)) *
            100
        )
      )
    : 100;

  const referralCode = `ECO-${(user?.avatarInitials ?? 'ML').toUpperCase()}-2026`;

  const historyColumns: TableColumn<RewardHistoryEntry>[] = [
    { key: 'title', header: 'Activity', render: (r) => <span className="font-medium">{r.title}</span> },
    { key: 'type', header: 'Type', render: (r) => <StatusBadge status={r.type} /> },
    {
      key: 'delta',
      header: 'Points',
      render: (r) => (
        <span className={r.pointsDelta >= 0 ? 'font-bold text-[#14532D]' : 'font-bold text-rose-600'}>
          {r.pointsDelta >= 0 ? `+${r.pointsDelta}` : r.pointsDelta} pts
        </span>
      ),
    },
    { key: 'date', header: 'Date', render: (r) => formatDate(r.date) },
  ];

  const handleCopyReferral = () => {
    navigator.clipboard?.writeText(`https://ecoexchange.ai/register?ref=${referralCode}`);
    showToast({
      title: 'Referral link copied',
      description: `Share code ${referralCode} to earn sample bonus points.`,
      variant: 'success',
    });
  };

  return (
    <DashboardSectionShell
      title="EcoPoints & Rewards"
      description="Track sample EcoPoints, achievement badges, leaderboard standing, and redemptions."
      breadcrumbs={[
        { label: 'Overview', href: '/user/dashboard' },
        { label: 'Rewards' },
      ]}
    >
      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <p>
          <strong>Sample Points Notice:</strong> Displayed points, badges, and leaderboard rankings
          use sample data for preview purposes until connected to live verified transactions.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Sample Points"
          value={rewardPoints.toLocaleString()}
          subtitle="Available to redeem"
          icon={<Gift className="h-5 w-5" />}
        />
        <StatCard
          title="Current Level"
          value={`Lv. ${currentLevel.level} • ${currentLevel.name}`}
          subtitle={
            nextLevel
              ? `${nextLevel.minPoints - rewardPoints} pts to ${nextLevel.name}`
              : 'Max tier reached'
          }
          icon={<Trophy className="h-5 w-5" />}
        />
        <StatCard
          title="Unlocked Badges"
          value={`${AVAILABLE_BADGES.filter((b) => b.unlocked).length} / ${AVAILABLE_BADGES.length}`}
          subtitle="Circular achievements"
          icon={<Award className="h-5 w-5" />}
        />
        <StatCard
          title="Leaderboard Rank"
          value="#3"
          subtitle="Illustrative community tier"
          icon={<Trophy className="h-5 w-5" />}
        />
      </div>

      {/* Level Progress Bar */}
      <div className="eco-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-[#1E293B]">
            Level {currentLevel.level}: {currentLevel.name}
          </span>
          <span className="font-semibold text-[#16A34A]">
            {nextLevel ? `${progressPct}% toward Level ${nextLevel.level} (${nextLevel.name})` : '100% Top Level'}
          </span>
        </div>
        <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-[#16A34A] transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Redemption + Referral */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <h3 className="text-base font-bold text-[#1E293B]">Redeem Sample Rewards</h3>
          <div className="grid gap-4 sm:grid-cols-3">
            {REWARD_CATALOG.map((item) => {
              const affordable = rewardPoints >= item.cost;
              return (
                <div key={item.title} className="eco-card flex flex-col justify-between p-5">
                  <div>
                    <span className="rounded-full bg-[#F0FDF4] px-2.5 py-0.5 text-xs font-semibold text-[#14532D]">
                      {item.cost.toLocaleString()} pts
                    </span>
                    <h4 className="mt-3 text-sm font-bold text-[#1E293B]">{item.title}</h4>
                    <p className="mt-1 text-xs text-[#64748B]">{item.category}</p>
                  </div>
                  <button
                    type="button"
                    disabled={!affordable}
                    onClick={() => {
                      const ok = redeemReward(item.title, item.cost);
                      if (ok) {
                        showToast({
                          title: 'Reward redeemed (Sample)',
                          description: `${item.title} redeemed for ${item.cost} points.`,
                          variant: 'success',
                        });
                      }
                    }}
                    className="eco-btn-primary mt-4 w-full py-2 text-xs"
                  >
                    {affordable ? 'Redeem Now' : 'Insufficient Points'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Referral Card */}
        <div className="eco-card flex flex-col justify-between border-[#BBF7D0] bg-[#F0FDF4] p-5 lg:col-span-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#14532D]">
              <Share2 className="h-4 w-4 text-[#16A34A]" />
              Refer Friends &amp; Teams
            </span>
            <h3 className="mt-2 text-lg font-bold text-[#1E293B]">Earn +300 Bonus Points</h3>
            <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
              Invite colleagues or friends to recycle their unused electronics and earn sample
              referral rewards after their first completed pickup.
            </p>
            <div className="mt-4 rounded-lg border border-[#BBF7D0] bg-white px-3 py-2 font-mono text-sm font-bold text-[#14532D]">
              {referralCode}
            </div>
          </div>
          <button
            type="button"
            onClick={handleCopyReferral}
            className="eco-btn-primary mt-4 w-full py-2 text-xs"
          >
            <Copy className="h-3.5 w-3.5" />
            Copy Referral Link
          </button>
        </div>
      </div>

      {/* Badges + Leaderboard */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="eco-card p-5 lg:col-span-6">
          <h3 className="mb-4 text-base font-bold text-[#1E293B]">Available Badges</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {AVAILABLE_BADGES.map((badge) => (
              <div
                key={badge.name}
                className={cn(
                  'rounded-xl border p-3.5',
                  badge.unlocked
                    ? 'border-[#BBF7D0] bg-[#F0FDF4]'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] opacity-75'
                )}
              >
                <div className="flex items-center gap-2">
                  <Leaf
                    className={cn(
                      'h-4 w-4',
                      badge.unlocked ? 'text-[#16A34A]' : 'text-[#64748B]'
                    )}
                  />
                  <span className="text-xs font-bold text-[#1E293B]">{badge.name}</span>
                </div>
                <p className="mt-1 text-[11px] text-[#64748B]">{badge.requirement}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="eco-card p-5 lg:col-span-6">
          <h3 className="mb-4 text-base font-bold text-[#1E293B]">
            Recycling Leaderboard (Illustrative)
          </h3>
          <div className="space-y-2.5">
            {SAMPLE_LEADERBOARD.map((entry) => (
              <div
                key={entry.rank}
                className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-sm"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#14532D] text-xs font-bold text-white">
                    {entry.rank}
                  </span>
                  <span className="font-semibold text-[#1E293B]">{entry.name}</span>
                </div>
                <span className="text-xs font-bold text-[#14532D]">
                  {(entry.name.includes('(You)') ? rewardPoints : entry.points).toLocaleString()} pts
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Reward History */}
      <div>
        <h3 className="mb-3 text-base font-bold text-[#1E293B]">Reward History</h3>
        <DataTable columns={historyColumns} data={rewardHistory} keyExtractor={(r) => r.id} />
      </div>
    </DashboardSectionShell>
  );
};
