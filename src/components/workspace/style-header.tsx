'use client';

import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Send,
} from 'lucide-react';
import { AnimatedNumber } from '@/components/shared/animated-number';
import { MonoNumber } from '@/components/shared/mono-number';
import { StatusPill } from '@/components/shared/status-pill';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import type { SaveState } from '@/hooks/use-style-workspace';
import { fmtInt, fmtUsd } from '@/lib/format';
import type { StyleRecord } from '@/types/db';
import { SaveIndicator } from './save-indicator';

export interface StyleHeaderProps {
  style: StyleRecord;
  saveState: SaveState;
  lastSavedAt: string;
  onRetrySave: () => void;
  activeTab: string;
  approvedDeptCount: number;
  onJumpToGaps: () => void;
  onPrimaryAction: () => void;
}

export function StyleHeader({
  style,
  saveState,
  lastSavedAt,
  onRetrySave,
  activeTab,
  approvedDeptCount,
  onJumpToGaps,
  onPrimaryAction,
}: StyleHeaderProps) {
  const costing = style.costingResult;
  const blocked = Boolean(costing?.blocked);
  const isProvisional = Boolean(costing?.isProvisional);
  const fobPerPc = costing && !blocked ? costing.cost.fobPerPc : 0;
  const fobPerDz = costing && !blocked ? costing.cost.fobPerDz : 0;
  const totalOrderValue = costing && !blocked ? costing.cost.totalOrderValue : 0;
  const orderQty = style.orderQty ?? 0;
  const dozens = orderQty > 0 ? Math.round(orderQty / 12) : 0;

  return (
    <div className="border-b border-border bg-white/95 px-4 pt-4 pb-3 backdrop-blur-md lg:px-6 dark:bg-[#0C101A]/90">
      <div className="mx-auto max-w-[1440px] space-y-3">
        {/* Top Row: Identity + Save Indicator */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-[#C7D2FE] bg-[#EEF2FF] px-2 py-0.5 font-mono text-xs font-semibold text-[#4F46E5]">
                {style.styleNo}
              </span>
              <h1 className="truncate text-[17px] font-semibold leading-6 tracking-[-0.015em] text-[#0F172A]">
                {style.styleName ?? 'Untitled Style'}
              </h1>
              <StatusPill status={style.status} />
            </div>
            <p className="text-xs text-[#64748B]">
              <span className="font-medium text-[#334155]">
                {style.buyer ?? 'Unassigned Buyer'}
              </span>
              {style.season && <> · {style.season}</>} ·{' '}
              <span className="uppercase">{style.garmentType}</span>{' '}
              <span className="capitalize">{style.productCategory}</span> ·{' '}
              <MonoNumber className="text-[#334155]">
                {fmtInt(orderQty)} pcs ({fmtInt(dozens)} dz)
              </MonoNumber>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <SaveIndicator
              state={saveState}
              lastSavedAt={lastSavedAt}
              onRetry={onRetrySave}
            />
          </div>
        </div>

        {/* Bottom Metric & Action Strip */}
        <div className="flex flex-col items-stretch justify-between gap-3 border-t border-[#F1F5F9] pt-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
          {/* Live FOB Readout */}
          <div className="flex flex-wrap items-center justify-between gap-4 sm:justify-start sm:gap-6">
            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                FOB Costing
              </p>
              <div className="mt-0.5 flex flex-wrap items-center gap-2">
                {blocked ? (
                  <span className="inline-flex items-center gap-1.5 font-mono text-xl font-semibold text-[#E11D48]">
                    <AlertCircle className="size-4" />
                    Blocked
                  </span>
                ) : (
                  <AnimatedNumber
                    value={fobPerPc}
                    prefix="$"
                    decimals={2}
                    suffix=" / pc"
                    showDelta
                    deltaUnit="/pc"
                    className="text-xl font-semibold leading-7 tracking-[-0.02em] text-[#0F172A] sm:text-[24px]"
                  />
                )}

                {blocked ? (
                  <span className="inline-flex items-center rounded-full border border-[#FECDD3] bg-[#FFF1F2] px-2 py-0.5 text-[11px] font-semibold text-[#9F1239]">
                    Missing Primary POM
                  </span>
                ) : isProvisional ? (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="inline-flex items-center rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2 py-0.5 text-[11px] font-semibold text-[#92400E] cursor-default">
                        Provisional
                      </span>
                    </TooltipTrigger>
                    <TooltipContent>
                      Uses fallback assumptions for open critical gaps
                    </TooltipContent>
                  </Tooltip>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-semibold text-[#065F46]">
                    <CheckCircle2 className="size-3 text-[#059669]" />
                    Confirmed
                  </span>
                )}
              </div>

              {!blocked && (
                <p className="mt-0.5 font-mono text-xs tabular-nums text-[#64748B]">
                  {fmtUsd(fobPerDz, 2)} / dz · Order Value{' '}
                  <span className="font-medium text-[#334155]">
                    {fmtUsd(totalOrderValue, 0)}
                  </span>
                </p>
              )}
            </div>

            <div
              aria-hidden="true"
              className="hidden h-10 w-px bg-[#E2E8F0] sm:block"
            />

            {/* Clickable Gap Summary Pill */}
            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                Missing-Info Radar
              </p>
              <button
                type="button"
                onClick={onJumpToGaps}
                className={`mt-1 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition-opacity hover:opacity-85 cursor-pointer ${
                  style.criticalGapCount > 0
                    ? 'border-[#FECDD3] bg-[#FFF1F2] text-[#9F1239]'
                    : style.warningGapCount > 0
                      ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]'
                      : 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
                }`}
              >
                {style.criticalGapCount > 0 ? (
                  <>
                    <AlertCircle className="size-3.5 text-[#E11D48]" />
                    <span className="font-mono tabular-nums">
                      {style.criticalGapCount} Critical
                      {style.warningGapCount > 0
                        ? ` · ${style.warningGapCount} Warning`
                        : ''}
                    </span>
                  </>
                ) : style.warningGapCount > 0 ? (
                  <>
                    <AlertTriangle className="size-3.5 text-[#D97706]" />
                    <span className="font-mono tabular-nums">
                      {style.warningGapCount} Warning
                    </span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="size-3.5 text-[#059669]" />
                    All Specs Confirmed
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Primary Header CTA */}
          <Button
            type="button"
            onClick={onPrimaryAction}
            className="h-9 w-full rounded-lg bg-[#4F46E5] px-4 text-[13px] font-medium text-white shadow-2xs hover:bg-[#4338CA] sm:w-auto"
          >
            {activeTab === 'dispatch' ? (
              <>
                <Send className="size-3.5" />
                Approve &amp; Dispatch All ({approvedDeptCount})
              </>
            ) : (
              <>
                Review &amp; Dispatch All
                <ArrowRight className="size-4" />
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
