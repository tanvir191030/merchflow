'use client';

import * as React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Sparkles,
  Target,
  TrendingDown,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { analyzeTargetFob } from '@/lib/fob-negotiator';
import { fmtUsd } from '@/lib/format';
import { round } from '@/lib/numbers';
import { cn } from '@/lib/utils';
import type { CostingParamsPatch } from '@/types/api';
import type { CostingParams, CostingResult } from '@/types/costing';
import type { MissingField } from '@/types/gaps';
import type { ExtractedTechPack } from '@/types/techpack';

const PRESETS = [
  { label: '-3%', mult: 0.97 },
  { label: '-5%', mult: 0.95 },
  { label: '-8%', mult: 0.92 },
  { label: '-12%', mult: 0.88 },
];

export function FobNegotiatorCard({
  techPack,
  missingFields,
  params,
  costing,
  onUpdateParams,
}: {
  techPack: ExtractedTechPack;
  missingFields: MissingField[];
  params: CostingParams;
  costing: CostingResult;
  onUpdateParams: (patch: CostingParamsPatch) => void;
}) {
  const defaultTarget = React.useMemo(
    () => round(costing.cost.fobPerPc * 0.94, 2),
    // Initialize once per initial FOB magnitude
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const [targetInput, setTargetInput] = React.useState(defaultTarget.toFixed(2));
  const parsedTarget = Number(targetInput);
  const safeTarget =
    Number.isFinite(parsedTarget) && parsedTarget > 0
      ? parsedTarget
      : costing.cost.fobPerPc;

  const analysis = React.useMemo(
    () =>
      analyzeTargetFob({
        techPack,
        missingFields,
        params,
        costing,
        targetFobPerPc: safeTarget,
      }),
    [techPack, missingFields, params, costing, safeTarget],
  );

  const statusConfig = {
    achieved: {
      label: 'TARGET MET',
      tone: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46] dark:border-[#10B981]/35 dark:bg-[#10B981]/15 dark:text-[#6EE7B7]',
    },
    achievable: {
      label: 'ACHIEVABLE VIA LEVERS',
      tone: 'border-[#C7D2FE] bg-[#EEF2FF] text-[#4F46E5] dark:border-[#6366F1]/40 dark:bg-[#6366F1]/18 dark:text-[#C7D2FE]',
    },
    tight: {
      label: 'TIGHT MARGIN',
      tone: 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E] dark:border-[#F59E0B]/35 dark:bg-[#F59E0B]/15 dark:text-[#FCD34D]',
    },
    below_floor: {
      label: 'BELOW FLOOR · LOSS RISK',
      tone: 'border-[#FECDD3] bg-[#FFF1F2] text-[#9F1239] dark:border-[#F43F5E]/35 dark:bg-[#F43F5E]/15 dark:text-[#FDA4AF]',
    },
  }[analysis.status];

  return (
    <section
      aria-label="Buyer Target FOB Negotiator"
      className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-white/[0.08] dark:bg-[#0C101A]/95"
    >
      {/* Header Strip */}
      <div className="mf-hatch-subtle flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] px-5 py-3.5 dark:border-white/[0.08]">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg border border-[#4F46E5]/30 bg-[#EEF2FF] text-[#4F46E5] dark:bg-[#6366F1]/18 dark:text-[#A5B4FC]">
            <Target className="size-4 stroke-[1.8]" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-[#0F172A]">
              Buyer Target-FOB Negotiator
            </h2>
            <p className="text-xs text-[#64748B]">
              Deterministic reverse-costing simulator — test counter-offers without guessing
            </p>
          </div>
        </div>

        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] font-semibold tracking-[0.04em]',
            statusConfig.tone,
          )}
        >
          {analysis.status === 'achieved' ? (
            <CheckCircle2 className="size-3" />
          ) : analysis.status === 'below_floor' ? (
            <AlertTriangle className="size-3" />
          ) : (
            <TrendingDown className="size-3" />
          )}
          {statusConfig.label}
        </span>
      </div>

      <div className="p-5 space-y-5">
        {/* Top Target Input + Live Gap Telemetry */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-5">
            <label
              htmlFor="target-fob-input"
              className="block font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#64748B]"
            >
              Buyer Target FOB ($ / pc)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-36">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 font-mono text-sm font-semibold text-[#64748B]">
                  $
                </span>
                <Input
                  id="target-fob-input"
                  type="number"
                  step="0.05"
                  min="0.25"
                  value={targetInput}
                  onChange={(e) => setTargetInput(e.target.value)}
                  className="h-9 pl-7 font-mono text-sm font-semibold tabular-nums"
                />
              </div>

              <div className="flex items-center gap-1">
                {PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() =>
                      setTargetInput(round(costing.cost.fobPerPc * p.mult, 2).toFixed(2))
                    }
                    className="h-9 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 font-mono text-[11px] font-medium text-[#475569] transition-colors hover:border-[#4F46E5] hover:text-[#4F46E5] dark:border-white/10 dark:bg-white/[0.04] dark:text-[#CBD5E1] cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:col-span-7">
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 dark:border-white/[0.08] dark:bg-[#080C17]/80">
              <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#64748B]">
                Current FOB
              </p>
              <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#0F172A]">
                {fmtUsd(analysis.currentFobPerPc, 2)}
              </p>
              <p className="font-mono text-[10.5px] text-[#64748B]">
                Margin {params.marginPct}%
              </p>
            </div>

            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 dark:border-white/[0.08] dark:bg-[#080C17]/80">
              <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#64748B]">
                FOB Gap / pc
              </p>
              <p
                className={cn(
                  'mt-1 font-mono text-lg font-semibold tabular-nums',
                  analysis.gapPerPc <= 0.005
                    ? 'text-[#059669] dark:text-[#10B981]'
                    : 'text-[#E11D48] dark:text-[#FB7185]',
                )}
              >
                {analysis.gapPerPc <= 0.005
                  ? 'Met ✓'
                  : `-${fmtUsd(analysis.gapPerPc, 2)}`}
              </p>
              <p className="font-mono text-[10.5px] text-[#64748B]">
                Implied margin {analysis.requiredMarginPctAtCurrentCost}%
              </p>
            </div>

            <div className="col-span-2 rounded-lg border border-[#C7D2FE] bg-[#EEF2FF]/60 p-3 sm:col-span-1 dark:border-[#6366F1]/35 dark:bg-[#6366F1]/12">
              <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#4F46E5] dark:text-[#A5B4FC]">
                With All Levers
              </p>
              <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#0F172A]">
                {fmtUsd(analysis.combinedProjectedFobPerPc, 2)}
              </p>
              <p className="font-mono text-[10.5px] font-semibold text-[#059669] dark:text-[#6EE7B7]">
                Save {fmtUsd(analysis.combinedSavingsPerPc, 2)}/pc
              </p>
            </div>
          </div>
        </div>

        {/* Optimization Levers List */}
        {analysis.levers.length > 0 ? (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
                Audited Cost-Engineering Levers ({analysis.levers.length})
              </p>
              {analysis.gapPerPc > 0.005 && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    onUpdateParams(analysis.combinedPatch);
                    toast.success(
                      `Applied ${analysis.levers.length} levers — FOB updated to ${fmtUsd(analysis.combinedProjectedFobPerPc, 2)}/pc`,
                    );
                  }}
                  className="h-8 bg-[#4F46E5] px-3 text-xs text-white hover:bg-[#4338CA] dark:bg-[#6366F1] dark:hover:bg-[#4F46E5]"
                >
                  <Sparkles className="size-3.5" />
                  Apply All Levers ({fmtUsd(analysis.combinedProjectedFobPerPc, 2)}/pc)
                </Button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {analysis.levers.map((lever) => (
                <div
                  key={lever.id}
                  className="flex flex-col items-stretch justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/80 p-3 transition-colors hover:border-[#4F46E5]/40 sm:flex-row sm:items-center dark:border-white/[0.08] dark:bg-[#080C17]/70"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-[#0F172A]">
                        {lever.title}
                      </span>
                      <span className="rounded bg-[#ECFDF5] px-1.5 py-0.5 font-mono text-[10.5px] font-semibold tabular-nums text-[#065F46] dark:bg-[#10B981]/18 dark:text-[#6EE7B7]">
                        -{fmtUsd(lever.savingsPerPc, 2)}/pc
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-[#475569]">
                      <span>{lever.currentLabel}</span>
                      <ArrowRight className="size-3 text-[#6366F1]" />
                      <span className="font-semibold text-[#0F172A]">
                        {lever.proposedLabel}
                      </span>
                      <span className="text-[#94A3B8]">·</span>
                      <span className="tabular-nums text-[#4F46E5] dark:text-[#A5B4FC]">
                        → {fmtUsd(lever.projectedFobPerPc, 2)}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#64748B]">{lever.tradeoff}</p>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      onUpdateParams(lever.patch);
                      toast.success(
                        `Applied "${lever.title}" — FOB now ${fmtUsd(lever.projectedFobPerPc, 2)}/pc`,
                      );
                    }}
                    className="h-8 w-full shrink-0 px-2.5 text-[11.5px] sm:h-7 sm:w-auto"
                  >
                    <Check className="size-3" />
                    Apply
                  </Button>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="rounded-lg border border-dashed border-[#E2E8F0] p-4 text-center text-xs text-[#64748B]">
            All operational optimization levers are already at their factory efficiency floors.
          </p>
        )}
      </div>
    </section>
  );
}
