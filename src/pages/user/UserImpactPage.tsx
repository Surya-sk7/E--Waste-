import React from 'react';
import { Info, Leaf, Package, Recycle, RefreshCw, Wrench } from 'lucide-react';
import { StatCard } from '../../components/cards/StatCard';
import { ImpactAreaChart } from '../../components/charts/ImpactAreaChart';
import { DashboardSectionShell } from '../../components/common/DashboardSectionShell';
import { useUserPortal } from '../../contexts/UserPortalContext';
import { IMPACT_CHART_DATA } from '../../data/mockData';

export const UserImpactPage: React.FC = () => {
  const { listings, orders } = useUserPortal();

  const totalSubmitted = listings.length;
  const reusedCount = orders.filter((o) => o.disposalOutcome === 'Reused').length;
  const refurbishedCount = orders.filter((o) => o.disposalOutcome === 'Refurbished').length;
  const recycledCount = orders.filter((o) => o.disposalOutcome === 'Recycled').length;

  const estimatedWasteDivertedKg = listings.reduce((sum, l) => sum + l.estimatedWeightKg, 0);
  const estimatedCo2AvoidedKg = Math.round(estimatedWasteDivertedKg * 3.1);

  return (
    <DashboardSectionShell
      title="Environmental Impact"
      description="Track estimated device reuse, refurbishment, recycling outcomes, and waste diversion."
      breadcrumbs={[
        { label: 'Overview', href: '/user/dashboard' },
        { label: 'Environmental Impact' },
      ]}
    >
      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <p>
          <strong>Estimation Disclosure:</strong> Waste diversion weights and CO₂e equivalents shown
          below are <strong>indicative estimates</strong> derived from device category averages and
          are not independently audited life-cycle assessments (LCA).
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Total Products Submitted"
          value={totalSubmitted}
          subtitle="Across all user listings"
          icon={<Package className="h-5 w-5" />}
        />
        <StatCard
          title="Reused Products"
          value={reusedCount}
          subtitle="Direct second-life redeployment"
          icon={<RefreshCw className="h-5 w-5" />}
        />
        <StatCard
          title="Refurbished Products"
          value={refurbishedCount}
          subtitle="Repaired & upgraded"
          icon={<Wrench className="h-5 w-5" />}
        />
        <StatCard
          title="Recycled Products"
          value={recycledCount}
          subtitle="Material recovery stream"
          icon={<Recycle className="h-5 w-5" />}
        />
        <StatCard
          title="Estimated Waste Diverted"
          value={`${estimatedWasteDivertedKg.toFixed(1)} kg`}
          subtitle="Indicative hardware mass"
          icon={<Leaf className="h-5 w-5" />}
        />
        <StatCard
          title="Est. Environmental Impact"
          value={`~${estimatedCo2AvoidedKg} kg CO₂e`}
          subtitle="Illustrative emissions estimate"
          icon={<Leaf className="h-5 w-5" />}
        />
      </div>

      <ImpactAreaChart
        data={IMPACT_CHART_DATA}
        title="Estimated Monthly Waste Diversion & CO₂e Trend"
        subtitle="Illustrative model of material recovery over the last 6 months"
        height={320}
      />
    </DashboardSectionShell>
  );
};
