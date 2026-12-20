'use client';

import * as React from 'react';
import { useTheme } from 'next-themes';
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
} from 'recharts';
import { MonoNumber } from '@/components/shared/mono-number';
import { fmtPct, fmtUsd, fmtUsd4 } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { CostingParams, CostingResult } from '@/types/costing';
import { ExcelDownloadButton } from './excel-download-button';

const LIGHT_SLOTS = {
  fabric: '#4F46E5',
  cm: '#0F172A',
  trims: '#0EA5E9',
  decoration: '#D97706',
  commercial: '#64748B',
  margin: '#059669',
} as const;

const DARK_SLOTS = {
  fabric: '#6366F1',
  cm: '#E2E8F0',
  trims: '#38BDF8',
  decoration: '#F59E0B',
  commercial: '#94A3B8',
  margin: '#10B981',
} as const;

export function FobDonut({
  styleId,
  styleNo,
  incoterm,
  params,
  costing,
  onExported,
}: {
  styleId: string;
  styleNo: string;
  incoterm: string | null;
  params: CostingParams;
  costing: CostingResult;
  onExported: () => void;
}) {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && resolvedTheme === 'dark';
  const slots = isDark ? DARK_SLOTS : LIGHT_SLOTS;

  const pieData = [
    { name: 'Fabric', value: costing.cost.fabricPerDz, color: slots.fabric },
    { name: 'CM', value: costing.cost.cmPerDz, color: slots.cm },
    { name: 'Trims & Carton', value: costing.cost.trimsPerDz, color: slots.trims },
    {
      name: 'Wash / Emb / Print',
      value: costing.cost.decorationPerDz,
      color: slots.decoration,
    },
    {
      name: 'Commercial',
      value: costing.cost.commercialPerDz,
      color: slots.commercial,
    },
    { name: 'Margin', value: costing.cost.marginPerDz, color: slots.margin },
  ].filter((d) => d.value > 0);

  const ledger: Array<{
    label: string;
    dot?: string;
    dz: number;
    pct?: number;
    bold?: boolean;
    highlight?: boolean;
  }> = [
    {
      label: 'Fabric',
      dot: slots.fabric,
      dz: costing.cost.fabricPerDz,
      pct: costing.breakdownPct.fabric,
    },
    {
      label: 'CM (Cost of Making)',
      dot: slots.cm,
      dz: costing.cost.cmPerDz,
      pct: costing.breakdownPct.cm,
    },
    {
      label: 'Trims (incl. Thread & Carton)',
      dot: slots.trims,
      dz: costing.cost.trimsPerDz,
      pct: costing.breakdownPct.trims,
    },
    {
      label: 'Wash / Print / Embroidery',
      dot: slots.decoration,
      dz: costing.cost.decorationPerDz,
      pct: costing.breakdownPct.decoration,
    },
    {
      label: 'Manufacturing Subtotal',
      dz: costing.cost.subtotalPerDz,
      bold: true,
    },
    {
      label: `Commercial & LC (${params.commercialPct}%)`,
      dot: slots.commercial,
      dz: costing.cost.commercialPerDz,
      pct: costing.breakdownPct.commercial,
    },
    {
      label: 'Total Cost',
      dz: costing.cost.totalCostPerDz,
      bold: true,
    },
    {
      label: `Factory Margin (${params.marginPct}% markup)`,
      dot: slots.margin,
      dz: costing.cost.marginPerDz,
      pct: costing.breakdownPct.margin,
    },
    {
      label: incoterm || 'FOB Chattogram',
      dz: costing.cost.fobPerDz,
      pct: 100,
      bold: true,
      highlight: true,
    },
  ];

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4 dark:border-white/[0.08] dark:bg-[#111827]/90 dark:backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3">
        <div>
          <h2 className="text-sm font-semibold text-[#0F172A]">
            FOB Costing Breakdown
          </h2>
          <p className="font-mono text-[11px] tabular-nums text-[#64748B]">
            Total Order Value:{' '}
            <strong className="text-[#0F172A]">
              {fmtUsd(costing.cost.totalOrderValue, 2)}
            </strong>
          </p>
        </div>

        <ExcelDownloadButton
          styleId={styleId}
          styleNo={styleNo}
          disabled={costing.blocked}
          onDownloaded={onExported}
        />
      </div>

      <div className="grid grid-cols-1 items-center gap-5 md:grid-cols-12">
        <div className="relative h-[220px] w-full md:col-span-5">
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={pieData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={66}
                outerRadius={92}
                paddingAngle={2}
                strokeWidth={0}
                isAnimationActive={false}
              >
                {pieData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <RechartsTooltip
                formatter={(val: unknown) => [fmtUsd(Number(val), 2), '$/dz']}
                contentStyle={{
                  backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                  border: isDark
                    ? '1px solid rgba(255,255,255,0.12)'
                    : '1px solid #E2E8F0',
                  borderRadius: '8px',
                  color: isDark ? '#F8FAFC' : '#0F172A',
                  fontSize: '12px',
                  fontFamily: 'var(--font-jetbrains-mono), monospace',
                }}
                itemStyle={{
                  color: isDark ? '#F8FAFC' : '#0F172A',
                }}
              />
            </PieChart>
          </ResponsiveContainer>

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <MonoNumber className="text-[22px] font-semibold tracking-[-0.02em] text-[#0F172A]">
              {fmtUsd(costing.cost.fobPerPc, 2)}
            </MonoNumber>
            <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#64748B]">
              FOB / pc
            </span>
          </div>
        </div>

        <div className="md:col-span-7 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[10.5px] uppercase tracking-[0.06em] text-[#64748B]">
                <th className="py-1.5 text-left font-semibold">Cost Head</th>
                <th className="py-1.5 text-right font-semibold">$/dz</th>
                <th className="py-1.5 text-right font-semibold">$/pc</th>
                <th className="py-1.5 text-right font-semibold">% FOB</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {ledger.map((row) => (
                <tr
                  key={row.label}
                  className={cn(
                    row.highlight && 'bg-[#EEF2FF] font-semibold text-[#4F46E5]',
                    row.bold && !row.highlight && 'bg-[#F8FAFC]/80 font-semibold',
                  )}
                >
                  <td className="py-1.5 pr-2">
                    <span className="inline-flex items-center gap-2">
                      {row.dot && (
                        <span
                          className="size-2 shrink-0 rounded-full"
                          style={{ backgroundColor: row.dot }}
                        />
                      )}
                      <span
                        className={cn(
                          row.highlight
                            ? 'text-[#4F46E5]'
                            : row.bold
                              ? 'text-[#0F172A]'
                              : 'text-[#334155]',
                        )}
                      >
                        {row.label}
                      </span>
                    </span>
                  </td>
                  <td className="py-1.5 pl-2 text-right">
                    <MonoNumber>{fmtUsd(row.dz, 2)}</MonoNumber>
                  </td>
                  <td className="py-1.5 pl-2 text-right">
                    <MonoNumber>{fmtUsd4(row.dz / 12)}</MonoNumber>
                  </td>
                  <td className="py-1.5 pl-2 text-right text-[#64748B]">
                    <MonoNumber>
                      {row.pct !== undefined ? fmtPct(row.pct, 1) : '—'}
                    </MonoNumber>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
