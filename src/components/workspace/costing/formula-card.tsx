'use client';

import * as React from 'react';
import { MonoNumber } from '@/components/shared/mono-number';
import { fmtNum } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { FormulaTrace } from '@/types/costing';

type TraceGroup = FormulaTrace['group'];

const GROUPS: Array<{ key: TraceGroup; label: string }> = [
  { key: 'fabric', label: 'Fabric Math' },
  { key: 'thread', label: 'Sewing Thread' },
  { key: 'trims', label: 'Trims & Cartons' },
  { key: 'fob', label: 'FOB Build-Up' },
];

export function FormulaCardGrid({ trace }: { trace: FormulaTrace[] }) {
  const [group, setGroup] = React.useState<TraceGroup>('fabric');
  const items = trace.filter((t) => t.group === group);

  return (
    <section
      aria-label="Deterministic Formula Trace"
      className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
            Glass-Box Calculation Audit · Zero AI Arithmetic
          </p>
          <h2 className="mt-0.5 text-sm font-semibold text-[#0F172A]">
            Deterministic Formula Trace
          </h2>
        </div>

        <div className="inline-flex flex-wrap items-center rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] p-0.5 text-xs font-medium">
          {GROUPS.map((g) => (
            <button
              key={g.key}
              type="button"
              onClick={() => setGroup(g.key)}
              className={cn(
                'h-7 rounded-md px-2.5 transition-colors cursor-pointer',
                group === g.key
                  ? 'bg-white text-[#0F172A] shadow-2xs'
                  : 'text-[#64748B] hover:text-[#0F172A]',
              )}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {items.map((step, idx) => (
          <div
            key={step.id}
            className="flex flex-col justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#0F172A]">
                  {idx + 1}. {step.label}
                </span>
                <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#64748B] border border-[#E2E8F0]">
                  {step.id}
                </span>
              </div>
              <p className="mt-1.5 font-mono text-[11.5px] leading-4 text-[#64748B]">
                {step.expression}
              </p>
              <p className="mt-1 break-all font-mono text-xs leading-4 text-[#334155]">
                = {step.substituted}
              </p>
            </div>

            <div className="mt-2.5 flex justify-end border-t border-[#E2E8F0] pt-2">
              <MonoNumber className="rounded-md bg-white px-2 py-0.5 text-[13px] font-semibold text-[#0F172A] border border-[#E2E8F0]">
                {fmtNum(step.result, 4)}{' '}
                <span className="text-[11px] font-normal text-[#64748B]">
                  {step.unit}
                </span>
              </MonoNumber>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
