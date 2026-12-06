import React, { useMemo, useState } from 'react';
import { Calculator, Info } from 'lucide-react';
import { FormInput } from '../forms/FormInput';
import { SelectInput } from '../forms/SelectInput';
import { aiService, SmartPriceInput } from '../../services/aiService';
import { UserListingCategory } from '../../types';

export const SmartPriceEstimator: React.FC = () => {
  const [category, setCategory] = useState<UserListingCategory>('Laptop');
  const [brand, setBrand] = useState('Apple');
  const [model, setModel] = useState('MacBook Pro 14');
  const [ageYears, setAgeYears] = useState(3);
  const [workingCondition, setWorkingCondition] =
    useState<SmartPriceInput['workingCondition']>('Working');
  const [visibleDamage, setVisibleDamage] =
    useState<SmartPriceInput['visibleDamage']>('Light Scratches');

  const result = useMemo(
    () =>
      aiService.estimateSmartPrice({
        category,
        brand,
        model,
        ageYears,
        workingCondition,
        visibleDamage,
      }),
    [category, brand, model, ageYears, workingCondition, visibleDamage]
  );

  return (
    <div className="eco-card space-y-5 p-6">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F0FDF4] px-3 py-1 text-xs font-semibold text-[#14532D]">
          <Calculator className="h-3.5 w-3.5 text-[#16A34A]" />
          Rule-Based Smart Price Estimation
        </span>
        <h3 className="mt-2 text-lg font-bold text-[#1E293B]">Indicative Device Valuation</h3>
        <p className="text-xs text-[#64748B]">
          Configurable rule-based calculation kept strictly separate from live recycler offers.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <SelectInput
          label="Product Category"
          value={category}
          onChange={(e) => setCategory(e.target.value as UserListingCategory)}
          options={[
            { label: 'Smartphone', value: 'Smartphone' },
            { label: 'Laptop', value: 'Laptop' },
            { label: 'Desktop', value: 'Desktop' },
            { label: 'Tablet', value: 'Tablet' },
            { label: 'TV', value: 'TV' },
            { label: 'Printer', value: 'Printer' },
            { label: 'Home appliances', value: 'Home appliances' },
            { label: 'Accessories', value: 'Accessories' },
            { label: 'Other electronics', value: 'Other electronics' },
          ]}
        />
        <FormInput
          label="Brand"
          value={brand}
          onChange={(e) => setBrand(e.target.value)}
          placeholder="Apple, Dell, Samsung..."
        />
        <FormInput
          label="Model"
          value={model}
          onChange={(e) => setModel(e.target.value)}
          placeholder="e.g. ThinkPad T14"
        />
        <FormInput
          label="Product Age (Years)"
          type="number"
          min={0}
          max={25}
          value={ageYears}
          onChange={(e) => setAgeYears(Math.max(0, Number(e.target.value)))}
        />
        <SelectInput
          label="Working Condition"
          value={workingCondition}
          onChange={(e) =>
            setWorkingCondition(e.target.value as SmartPriceInput['workingCondition'])
          }
          options={[
            { label: 'Working', value: 'Working' },
            { label: 'Minor Issues', value: 'Minor Issues' },
            { label: 'Non-Working', value: 'Non-Working' },
            { label: 'Damaged / Parts Only', value: 'Damaged / Parts Only' },
          ]}
        />
        <SelectInput
          label="Visible Damage"
          value={visibleDamage}
          onChange={(e) =>
            setVisibleDamage(e.target.value as SmartPriceInput['visibleDamage'])
          }
          options={[
            { label: 'None', value: 'None' },
            { label: 'Light Scratches', value: 'Light Scratches' },
            { label: 'Cracked Screen / Dent', value: 'Cracked Screen / Dent' },
            { label: 'Severe / Liquid Damage', value: 'Severe / Liquid Damage' },
          ]}
        />
      </div>

      {/* Outputs */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
          <p className="text-xs font-medium text-[#64748B]">Estimated Low Price</p>
          <p className="mt-1 text-2xl font-bold text-[#1E293B]">${result.lowPriceUsd}</p>
        </div>
        <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4">
          <p className="text-xs font-semibold text-[#14532D]">Estimated Average</p>
          <p className="mt-1 text-2xl font-extrabold text-[#14532D]">${result.averagePriceUsd}</p>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
          <p className="text-xs font-medium text-[#64748B]">Estimated High Price</p>
          <p className="mt-1 text-2xl font-bold text-[#1E293B]">${result.highPriceUsd}</p>
        </div>
      </div>

      <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs">
        <p className="font-semibold text-[#1E293B]">Estimation Explanation</p>
        <p className="mt-1 leading-relaxed text-[#64748B]">{result.explanation}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {result.breakdown.map((b) => (
            <span
              key={b.label}
              className="rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#1E293B]"
            >
              {b.label}: <strong>{b.impact}</strong>
            </span>
          ))}
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <p>
          <strong>Separate From Recycler Offers:</strong> This calculation is a rule-based
          estimate only—actual purchase or recycling offers are submitted independently by
          recyclers.
        </p>
      </div>
    </div>
  );
};
