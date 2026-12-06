import React, { useMemo, useState } from 'react';
import { Info, Leaf, Package, Recycle, RefreshCw, Sliders, Wrench } from 'lucide-react';
import { StatCard } from '../cards/StatCard';
import { FormInput } from '../forms/FormInput';

export const EnvironmentalImpactCalculator: React.FC = () => {
  const [reusableCount, setReusableCount] = useState(12);
  const [refurbishedCount, setRefurbishedCount] = useState(18);
  const [recycledCount, setRecycledCount] = useState(25);

  // Configurable calculation assumptions
  const [avgDeviceWeightKg, setAvgDeviceWeightKg] = useState(2.8);
  const [co2PerKgReuse, setCo2PerKgReuse] = useState(4.2);
  const [co2PerKgRefurb, setCo2PerKgRefurb] = useState(3.4);
  const [co2PerKgRecycle, setCo2PerKgRecycle] = useState(2.1);

  const metrics = useMemo(() => {
    const totalCollected = reusableCount + refurbishedCount + recycledCount;
    const reuseWeightKg = reusableCount * avgDeviceWeightKg;
    const refurbWeightKg = refurbishedCount * avgDeviceWeightKg;
    const recycleWeightKg = recycledCount * avgDeviceWeightKg;
    const totalDivertedKg = reuseWeightKg + refurbWeightKg + recycleWeightKg;

    const estimatedCo2SavedKg = Math.round(
      reuseWeightKg * co2PerKgReuse +
        refurbWeightKg * co2PerKgRefurb +
        recycleWeightKg * co2PerKgRecycle
    );

    return {
      totalCollected,
      totalDivertedKg: Number(totalDivertedKg.toFixed(1)),
      estimatedCo2SavedKg,
    };
  }, [
    reusableCount,
    refurbishedCount,
    recycledCount,
    avgDeviceWeightKg,
    co2PerKgReuse,
    co2PerKgRefurb,
    co2PerKgRecycle,
  ]);

  return (
    <div className="eco-card space-y-6 p-6">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F0FDF4] px-3 py-1 text-xs font-semibold text-[#14532D]">
          <Leaf className="h-3.5 w-3.5 text-[#16A34A]" />
          Environmental Impact Calculator
        </span>
        <h3 className="mt-2 text-lg font-bold text-[#1E293B]">
          Estimate Circular Diversion &amp; Carbon Impact
        </h3>
        <p className="text-xs text-[#64748B]">
          Adjust device counts and calculation assumptions to model estimated waste diversion.
        </p>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <p>
          <strong>Illustrative Estimates Only:</strong> Outputs depend on your configured
          assumptions below and represent indicative estimates—not certified LCA audits.
        </p>
      </div>

      {/* Inputs */}
      <div className="grid gap-4 sm:grid-cols-3">
        <FormInput
          label="Reusable Products (Units)"
          type="number"
          min={0}
          value={reusableCount}
          onChange={(e) => setReusableCount(Math.max(0, Number(e.target.value)))}
        />
        <FormInput
          label="Refurbished Products (Units)"
          type="number"
          min={0}
          value={refurbishedCount}
          onChange={(e) => setRefurbishedCount(Math.max(0, Number(e.target.value)))}
        />
        <FormInput
          label="Recycled Products (Units)"
          type="number"
          min={0}
          value={recycledCount}
          onChange={(e) => setRecycledCount(Math.max(0, Number(e.target.value)))}
        />
      </div>

      {/* Configurable Assumptions */}
      <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
        <p className="mb-3 flex items-center gap-1.5 text-xs font-bold text-[#1E293B]">
          <Sliders className="h-3.5 w-3.5 text-[#16A34A]" />
          Configurable Calculation Assumptions
        </p>
        <div className="grid gap-3 sm:grid-cols-4">
          <FormInput
            label="Avg Weight / Device (kg)"
            type="number"
            step="0.1"
            min={0.1}
            value={avgDeviceWeightKg}
            onChange={(e) => setAvgDeviceWeightKg(Math.max(0.1, Number(e.target.value)))}
          />
          <FormInput
            label="CO₂e / kg (Reuse)"
            type="number"
            step="0.1"
            min={0}
            value={co2PerKgReuse}
            onChange={(e) => setCo2PerKgReuse(Math.max(0, Number(e.target.value)))}
          />
          <FormInput
            label="CO₂e / kg (Refurb)"
            type="number"
            step="0.1"
            min={0}
            value={co2PerKgRefurb}
            onChange={(e) => setCo2PerKgRefurb(Math.max(0, Number(e.target.value)))}
          />
          <FormInput
            label="CO₂e / kg (Recycle)"
            type="number"
            step="0.1"
            min={0}
            value={co2PerKgRecycle}
            onChange={(e) => setCo2PerKgRecycle(Math.max(0, Number(e.target.value)))}
          />
        </div>
      </div>

      {/* Output KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Total Devices Collected"
          value={metrics.totalCollected}
          subtitle="Estimated units"
          icon={<Package className="h-5 w-5" />}
        />
        <StatCard
          title="Reusable Products"
          value={reusableCount}
          icon={<RefreshCw className="h-5 w-5" />}
        />
        <StatCard
          title="Refurbished Products"
          value={refurbishedCount}
          icon={<Wrench className="h-5 w-5" />}
        />
        <StatCard
          title="Recycled Products"
          value={recycledCount}
          icon={<Recycle className="h-5 w-5" />}
        />
        <StatCard
          title="Est. Waste Diverted"
          value={`${metrics.totalDivertedKg} kg`}
          subtitle="Calculated estimate"
          icon={<Leaf className="h-5 w-5" />}
        />
        <StatCard
          title="Est. Carbon Offset"
          value={`~${metrics.estimatedCo2SavedKg} kg CO₂e`}
          subtitle="Based on assumptions"
          icon={<Leaf className="h-5 w-5" />}
        />
      </div>
    </div>
  );
};
