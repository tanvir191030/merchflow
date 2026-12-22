'use client';

import * as React from 'react';
import {
  Check,
  Gauge,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { fmtInt, fmtUsd } from '@/lib/format';
import {
  computeIeLine,
  getDefaultIeLineInput,
  getDefaultIeOperations,
  type IeOperation,
} from '@/lib/ie-sam-calculator';
import type { CostingParamsPatch } from '@/types/api';
import type { ProductCategory } from '@/types/common';

const MACHINES: IeOperation['machine'][] = [
  'SNLS',
  '4T OL',
  'Flatlock',
  'Buttonhole',
  'Bartack',
  'Manual',
];

export function IeSamCalculatorCard({
  productCategory,
  orderQty,
  currentCmPerDz,
  onApplyCmPerDz,
}: {
  productCategory: ProductCategory;
  orderQty: number;
  currentCmPerDz: number;
  onApplyCmPerDz: (patch: CostingParamsPatch) => void;
}) {
  const init = React.useMemo(
    () => getDefaultIeLineInput(productCategory, orderQty),
    [productCategory, orderQty],
  );

  const [operations, setOperations] = React.useState<IeOperation[]>(init.operations);
  const [operators, setOperators] = React.useState(init.operators);
  const [helpers, setHelpers] = React.useState(init.helpers);
  const [efficiencyPct, setEfficiencyPct] = React.useState(init.efficiencyPct);
  const [shiftHours, setShiftHours] = React.useState(init.shiftHours);
  const [cpmUsd, setCpmUsd] = React.useState(init.cpmUsd);
  const [linesAllocated, setLinesAllocated] = React.useState(init.linesAllocated);

  const result = React.useMemo(
    () =>
      computeIeLine({
        operations,
        operators,
        helpers,
        efficiencyPct,
        shiftHours,
        cpmUsd,
        linesAllocated,
        orderQty: Math.max(12, orderQty || 3000),
      }),
    [operations, operators, helpers, efficiencyPct, shiftHours, cpmUsd, linesAllocated, orderQty],
  );

  const cmDelta = result.cmPerDzUsd - currentCmPerDz;

  const handleAddOp = () => {
    setOperations((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}`,
        name: 'Additional sewing operation',
        machine: 'SNLS',
        samMin: 1.0,
      },
    ]);
  };

  const handleReset = () => {
    const fresh = getDefaultIeLineInput(productCategory, orderQty);
    setOperations(getDefaultIeOperations(productCategory));
    setOperators(fresh.operators);
    setHelpers(fresh.helpers);
    setEfficiencyPct(fresh.efficiencyPct);
    setShiftHours(fresh.shiftHours);
    setCpmUsd(fresh.cpmUsd);
    setLinesAllocated(fresh.linesAllocated);
    toast.info('Reset IE Operation Bulletin to category benchmark');
  };

  return (
    <section
      aria-label="Industrial Engineering SAM and CM Calculator"
      className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-white/[0.08] dark:bg-[#0C101A]/95"
    >
      {/* Header Strip */}
      <div className="mf-hatch-subtle flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] px-5 py-3.5 dark:border-white/[0.08]">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg border border-[#0EA5E9]/30 bg-[#0EA5E9]/10 text-[#0284C7] dark:text-[#38BDF8]">
            <Gauge className="size-4 stroke-[1.8]" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-[#0F172A]">
              IE Module · SAM → Auto CM/dz &amp; Line Balancing
            </h2>
            <p className="text-xs text-[#64748B]">
              Operation bulletin SMV, line efficiency &amp; CPM compute deterministic CM/dz &amp; daily targets
            </p>
          </div>
        </div>

        <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleReset}
            className="h-8 text-xs text-[#64748B]"
          >
            <RotateCcw className="size-3.5" />
            Reset
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              onApplyCmPerDz({ cmPerDzOverride: result.cmPerDzUsd });
              toast.success(
                `Applied IE computed CM ${fmtUsd(result.cmPerDzUsd, 2)}/dz to live FOB costing`,
              );
            }}
            className="h-8 flex-1 bg-[#4F46E5] px-3 text-xs text-white hover:bg-[#4338CA] sm:flex-initial dark:bg-[#6366F1] dark:hover:bg-[#4F46E5]"
          >
            <Check className="size-3.5" />
            Apply {fmtUsd(result.cmPerDzUsd, 2)}/dz to FOB
          </Button>
        </div>
      </div>

      <div className="p-5 space-y-5">
        {/* 4 Live IE Output KPIs */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 dark:border-white/[0.08] dark:bg-[#080C17]/80">
            <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#64748B]">
              Total Garment SAM
            </p>
            <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#0F172A]">
              {result.totalSamMin.toFixed(2)}{' '}
              <span className="text-xs font-normal text-[#64748B]">min</span>
            </p>
            <p className="font-mono text-[10.5px] text-[#64748B]">
              {operations.length} operations · {result.totalManpower} manpower
            </p>
          </div>

          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 dark:border-white/[0.08] dark:bg-[#080C17]/80">
            <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#64748B]">
              Line Output Target
            </p>
            <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#0F172A]">
              {fmtInt(result.dailyOutputPerLine)}{' '}
              <span className="text-xs font-normal text-[#64748B]">pcs/day</span>
            </p>
            <p className="font-mono text-[10.5px] text-[#64748B]">
              {fmtInt(result.hourlyOutputPerLine)} pcs/hr · {linesAllocated} line
              {linesAllocated > 1 ? 's' : ''}
            </p>
          </div>

          <div className="rounded-lg border border-[#C7D2FE] bg-[#EEF2FF]/60 p-3 dark:border-[#6366F1]/35 dark:bg-[#6366F1]/12">
            <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#4F46E5] dark:text-[#A5B4FC]">
              Computed CM / dz
            </p>
            <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#0F172A]">
              {fmtUsd(result.cmPerDzUsd, 2)}
            </p>
            <p className="font-mono text-[10.5px] text-[#64748B]">
              {fmtUsd(result.cmPerPcUsd, 3)}/pc ({cmDelta >= 0 ? '+' : ''}
              {fmtUsd(cmDelta, 2)} vs active)
            </p>
          </div>

          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 dark:border-white/[0.08] dark:bg-[#080C17]/80">
            <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#64748B]">
              Total Sewing Days
            </p>
            <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#059669] dark:text-[#10B981]">
              {result.sewingDaysRequired}{' '}
              <span className="text-xs font-normal text-[#64748B]">days</span>
            </p>
            <p className="font-mono text-[10.5px] text-[#64748B]">
              For {fmtInt(orderQty || 3000)} pcs ({fmtInt(result.totalDailyOutput)}/d)
            </p>
          </div>
        </div>

        {/* Line Parameters Strip */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="space-y-1">
            <label htmlFor="ie-ops" className="block text-[11px] font-medium text-[#64748B]">
              Operators
            </label>
            <Input
              id="ie-ops"
              type="number"
              min="4"
              max="80"
              value={operators}
              onChange={(e) => setOperators(Math.max(4, Number(e.target.value) || 4))}
              className="h-8 font-mono text-xs tabular-nums"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="ie-helpers" className="block text-[11px] font-medium text-[#64748B]">
              Helpers
            </label>
            <Input
              id="ie-helpers"
              type="number"
              min="0"
              max="30"
              value={helpers}
              onChange={(e) => setHelpers(Math.max(0, Number(e.target.value) || 0))}
              className="h-8 font-mono text-xs tabular-nums"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="ie-eff" className="block text-[11px] font-medium text-[#64748B]">
              Efficiency %
            </label>
            <Input
              id="ie-eff"
              type="number"
              min="25"
              max="95"
              value={efficiencyPct}
              onChange={(e) =>
                setEfficiencyPct(Math.min(95, Math.max(25, Number(e.target.value) || 50)))
              }
              className="h-8 font-mono text-xs tabular-nums"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="ie-hours" className="block text-[11px] font-medium text-[#64748B]">
              Shift Hours
            </label>
            <Input
              id="ie-hours"
              type="number"
              min="4"
              max="12"
              value={shiftHours}
              onChange={(e) =>
                setShiftHours(Math.min(12, Math.max(4, Number(e.target.value) || 8)))
              }
              className="h-8 font-mono text-xs tabular-nums"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="ie-cpm" className="block text-[11px] font-medium text-[#64748B]">
              Factory CPM ($)
            </label>
            <Input
              id="ie-cpm"
              type="number"
              step="0.002"
              min="0.01"
              max="0.25"
              value={cpmUsd}
              onChange={(e) => setCpmUsd(Math.max(0.01, Number(e.target.value) || 0.048))}
              className="h-8 font-mono text-xs tabular-nums"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="ie-lines" className="block text-[11px] font-medium text-[#64748B]">
              Sewing Lines
            </label>
            <Input
              id="ie-lines"
              type="number"
              min="1"
              max="12"
              value={linesAllocated}
              onChange={(e) =>
                setLinesAllocated(Math.min(12, Math.max(1, Number(e.target.value) || 1)))
              }
              className="h-8 font-mono text-xs tabular-nums"
            />
          </div>
        </div>

        {/* Editable Operation Bulletin Table */}
        <div className="overflow-hidden rounded-lg border border-[#E2E8F0] dark:border-white/[0.08]">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 dark:border-white/[0.08] dark:bg-[#080C17]/80">
            <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
              Operation Bulletin (SMV Breakdown)
            </span>
            <button
              type="button"
              onClick={handleAddOp}
              className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2 py-1 font-mono text-[11px] font-medium text-[#4F46E5] hover:border-[#4F46E5] dark:border-white/10 dark:bg-white/[0.04] dark:text-[#A5B4FC] cursor-pointer"
            >
              <Plus className="size-3" />
              Add Operation
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-xs">
              <thead className="border-b border-[#F1F5F9] bg-[#F8FAFC]/60 font-mono text-[10px] uppercase text-[#64748B]">
                <tr>
                  <th className="w-10 px-3 py-2">#</th>
                  <th className="px-3 py-2">Operation Description</th>
                  <th className="w-36 px-3 py-2">Machine</th>
                  <th className="w-28 px-3 py-2 text-right">SAM (min)</th>
                  <th className="w-12 px-2 py-2 text-right">Del</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {operations.map((op, idx) => (
                  <tr key={op.id}>
                    <td className="px-3 py-1.5 font-mono text-[11px] text-[#64748B]">
                      {String(idx + 1).padStart(2, '0')}
                    </td>
                    <td className="px-2 py-1">
                      <Input
                        value={op.name}
                        onChange={(e) =>
                          setOperations((prev) =>
                            prev.map((row) =>
                              row.id === op.id ? { ...row, name: e.target.value } : row,
                            ),
                          )
                        }
                        className="h-7 border-transparent bg-transparent px-2 text-xs hover:border-[#E2E8F0] focus-visible:border-[#4F46E5]"
                      />
                    </td>
                    <td className="px-2 py-1">
                      <Select
                        value={op.machine}
                        onValueChange={(v) =>
                          setOperations((prev) =>
                            prev.map((row) =>
                              row.id === op.id
                                ? { ...row, machine: v as IeOperation['machine'] }
                                : row,
                            ),
                          )
                        }
                      >
                        <SelectTrigger size="sm" className="h-7 font-mono text-[11px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {MACHINES.map((m) => (
                            <SelectItem key={m} value={m}>
                              {m}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="px-2 py-1">
                      <Input
                        type="number"
                        step="0.05"
                        min="0.1"
                        max="30"
                        value={op.samMin}
                        onChange={(e) =>
                          setOperations((prev) =>
                            prev.map((row) =>
                              row.id === op.id
                                ? {
                                    ...row,
                                    samMin: Math.max(0.05, Number(e.target.value) || 0.1),
                                  }
                                : row,
                            ),
                          )
                        }
                        className="h-7 text-right font-mono text-xs tabular-nums"
                      />
                    </td>
                    <td className="px-2 py-1 text-right">
                      <button
                        type="button"
                        disabled={operations.length <= 1}
                        aria-label={`Delete ${op.name}`}
                        onClick={() =>
                          setOperations((prev) => prev.filter((row) => row.id !== op.id))
                        }
                        className="inline-flex size-7 items-center justify-center rounded text-[#94A3B8] hover:bg-[#FFF1F2] hover:text-[#E11D48] disabled:opacity-30 cursor-pointer"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
