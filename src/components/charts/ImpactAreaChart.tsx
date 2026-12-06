import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

interface ImpactDataPoint {
  month: string;
  recycledKg: number;
  co2SavedKg: number;
  valueUsd?: number;
}

interface ImpactAreaChartProps {
  data: ImpactDataPoint[];
  title?: string;
  subtitle?: string;
  height?: number;
}

export const ImpactAreaChart: React.FC<ImpactAreaChartProps> = ({
  data,
  title = 'Circular Recovery & CO₂e Impact',
  subtitle = 'Monthly material diverted from landfill vs. carbon emissions avoided',
  height = 280,
}) => {
  return (
    <div className="eco-card p-5">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-[#1E293B]">{title}</h3>
        <p className="text-xs text-[#64748B]">{subtitle}</p>
      </div>
      <div style={{ width: '100%', height }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 12, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="ecoCo2Gradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#22C55E" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#22C55E" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="ecoWeightGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#14532D" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#14532D" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis dataKey="month" tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} />
            <YAxis tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} />
            <Tooltip
              contentStyle={{
                borderRadius: '12px',
                border: '1px solid #E2E8F0',
                boxShadow: '0 10px 20px rgba(15, 23, 42, 0.08)',
              }}
            />
            <Area
              type="monotone"
              dataKey="co2SavedKg"
              name="CO₂e Avoided (kg)"
              stroke="#16A34A"
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#ecoCo2Gradient)"
            />
            <Area
              type="monotone"
              dataKey="recycledKg"
              name="E-Waste Recycled (kg)"
              stroke="#14532D"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#ecoWeightGradient)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
