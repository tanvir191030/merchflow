'use client';

import * as React from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Flame,
  RotateCcw,
  ShieldAlert,
  Zap,
} from 'lucide-react';
import { CopyButton } from '@/components/shared/copy-button';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { buildTnaPlan, formatTnaPlanText, type TnaPhase } from '@/lib/tna-planner';
import { cn } from '@/lib/utils';
import type { StyleRecord } from '@/types/db';
import type { ExtractedTechPack } from '@/types/techpack';

const DELAY_OPTIONS = [
  { id: 'lab_dip', label: 'Lab Dip & Shade Approval' },
  { id: 'yarn_booking', label: 'Yarn / Greige Mill Booking' },
  { id: 'fit_sample', label: 'Fit Sample Approval' },
  { id: 'bulk_fabric', label: 'Bulk Knitting / Dyeing In-House' },
  { id: 'trims_inhouse', label: 'Trims & Cartons In-House' },
  { id: 'pp_sample', label: 'PP Sample Approval' },
];

const DELAY_PRESETS = [0, 3, 5, 8, 12];

const PHASE_STYLES: Record<TnaPhase, { label: string; bar: string }> = {
  approvals: {
    label: 'Approvals',
    bar: 'from-[#6366F1] to-[#818CF8]',
  },
  fabric_mill: {
    label: 'Fabric & Mill',
    bar: 'from-[#0EA5E9] to-[#22D3EE]',
  },
  production: {
    label: 'Production',
    bar: 'from-[#10B981] to-[#34D399]',
  },
  shipment: {
    label: 'Ex-Factory',
    bar: 'from-[#4F46E5] to-[#10B981]',
  },
};

export function TnaTab({
  style,
  effectiveTechPack,
}: {
  style: StyleRecord;
  effectiveTechPack: ExtractedTechPack;
}) {
  // Stable anchor ISO date on client/server so initial render never mismatches
  const initialShip = effectiveTechPack.orderQuantities.shipmentDate ?? '';
  const [shipmentDate, setShipmentDate] = React.useState(initialShip);
  const [delayedMilestoneId, setDelayedMilestoneId] = React.useState<string>('lab_dip');
  const [delayDays, setDelayDays] = React.useState<number>(0);
  const [extraSewingLine, setExtraSewingLine] = React.useState<boolean>(false);

  const plan = React.useMemo(
    () =>
      buildTnaPlan({
        shipmentDateIso: shipmentDate || null,
        garmentType: style.garmentType,
        orderQty: style.orderQty ?? effectiveTechPack.orderQuantities.totalQty ?? 5000,
        hasEmbellishment: effectiveTechPack.decorations.length > 0,
        delayedMilestoneId: delayDays > 0 ? delayedMilestoneId : null,
        delayDays,
        extraSewingLine,
        anchorTodayIso: style.createdAt.slice(0, 10),
      }),
    [
      shipmentDate,
      style.garmentType,
      style.orderQty,
      style.createdAt,
      effectiveTechPack.orderQuantities.totalQty,
      effectiveTechPack.decorations.length,
      delayedMilestoneId,
      delayDays,
      extraSewingLine,
    ],
  );

  const maxAxisDays = Math.max(
    plan.totalLeadDays,
    ...plan.milestones.map((m) => m.simulatedEndDay),
    1,
  );

  const copyPayload = React.useMemo(
    () =>
      formatTnaPlanText(
        style.styleNo,
        style.buyer ?? 'Buyer',
        plan,
      ),
    [style.styleNo, style.buyer, plan],
  );

  return (
    <div className="mx-auto max-w-[1440px] space-y-5 px-4 py-5 lg:px-6 lg:py-6">
      {/* Top 4 Telemetry KPI Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-white/[0.08] dark:bg-[#0C101A]/95">
          <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
            Target Ex-Factory Date
          </p>
          <div className="mt-2 flex items-center gap-2">
            <Input
              type="date"
              value={shipmentDate || plan.targetExFactoryIso}
              onChange={(e) => setShipmentDate(e.target.value)}
              aria-label="Target Ex-Factory shipment date"
              className="h-8 font-mono text-xs font-semibold tabular-nums"
            />
          </div>
          <p className="mt-1.5 font-mono text-[11px] text-[#64748B]">
            Order Start: {plan.orderStartIso}
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-white/[0.08] dark:bg-[#0C101A]/95">
          <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
            Critical Path Lead Time
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#0F172A]">
            {plan.totalLeadDays}{' '}
            <span className="text-xs font-normal text-[#64748B]">days</span>
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#64748B]">
            {style.garmentType.toUpperCase()} · {plan.milestones.length} milestones tracked
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-white/[0.08] dark:bg-[#0C101A]/95">
          <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
            Projected Ex-Factory
          </p>
          <p
            className={cn(
              'mt-2 font-mono text-2xl font-semibold tabular-nums',
              plan.netSlipDays <= 0
                ? 'text-[#059669] dark:text-[#10B981]'
                : plan.netSlipDays <= 3
                  ? 'text-[#D97706] dark:text-[#F59E0B]'
                  : 'text-[#E11D48] dark:text-[#FB7185]',
            )}
          >
            {plan.projectedExFactoryIso}
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#64748B]">
            {plan.netSlipDays > 0
              ? `Slips +${plan.netSlipDays} days past target`
              : plan.netSlipDays < 0
                ? `${Math.abs(plan.netSlipDays)} days ahead of Ex-Factory`
                : 'Zero slip — on schedule'}
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-white/[0.08] dark:bg-[#0C101A]/95">
          <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
            Shipment Risk Status
          </p>
          <div className="mt-2">
            {plan.riskLevel === 'on_track' ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1 font-mono text-xs font-semibold text-[#065F46] dark:border-[#10B981]/35 dark:bg-[#10B981]/15 dark:text-[#6EE7B7]">
                <CheckCircle2 className="size-3.5" />
                ON TRACK
              </span>
            ) : plan.riskLevel === 'tight' ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-3 py-1 font-mono text-xs font-semibold text-[#92400E] dark:border-[#F59E0B]/35 dark:bg-[#F59E0B]/15 dark:text-[#FCD34D]">
                <AlertTriangle className="size-3.5" />
                TIGHT BUFFER (+{plan.netSlipDays}d)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FECDD3] bg-[#FFF1F2] px-3 py-1 font-mono text-xs font-semibold text-[#9F1239] dark:border-[#F43F5E]/35 dark:bg-[#F43F5E]/15 dark:text-[#FDA4AF]">
                <ShieldAlert className="size-3.5" />
                SHIPMENT AT RISK (+{plan.netSlipDays}d)
              </span>
            )}
          </div>
          <p className="mt-1.5 truncate text-[11px] text-[#64748B]">
            {extraSewingLine ? '2-Line Sewing Fast-Track ON' : 'Standard 1-Line Sewing Plan'}
          </p>
        </div>
      </div>

      {/* Interactive What-If Delay Cascade Simulator Bar */}
      <section
        aria-label="What-if delay simulator"
        className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-white/[0.08] dark:bg-[#0C101A]/95"
      >
        <div className="mf-hatch-subtle flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] px-5 py-3 dark:border-white/[0.08]">
          <div className="flex items-center gap-2">
            <Flame className="size-4 text-[#F59E0B]" />
            <h2 className="text-sm font-semibold text-[#0F172A]">
              What-If Delay Cascade Simulator
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {(delayDays > 0 || extraSewingLine) && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setDelayDays(0);
                  setExtraSewingLine(false);
                }}
                className="h-7 text-xs text-[#64748B]"
              >
                <RotateCcw className="size-3" />
                Reset Simulation
              </Button>
            )}
            <CopyButton
              text={copyPayload}
              label="Copy T&A Schedule"
              copiedLabel="Schedule Copied ✓"
              successToast="T&A Critical Path schedule copied to clipboard"
            />
          </div>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-end">
            <div className="space-y-1.5 lg:col-span-4">
              <label className="block font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
                Simulate Delay On Milestone
              </label>
              <Select
                value={delayedMilestoneId}
                onValueChange={setDelayedMilestoneId}
              >
                <SelectTrigger size="sm" className="text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DELAY_OPTIONS.map((opt) => (
                    <SelectItem key={opt.id} value={opt.id}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5 lg:col-span-5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="tna-delay-range"
                  className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#64748B]"
                >
                  Upstream Slip Duration
                </label>
                <span className="font-mono text-xs font-semibold tabular-nums text-[#4F46E5] dark:text-[#A5B4FC]">
                  +{delayDays} days
                </span>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-2.5">
                <input
                  id="tna-delay-range"
                  type="range"
                  min="0"
                  max="15"
                  step="1"
                  value={delayDays}
                  onChange={(e) => setDelayDays(Number(e.target.value))}
                  className="h-2 w-full sm:flex-1 accent-[#4F46E5] cursor-pointer"
                />
                <div className="flex flex-wrap items-center gap-1">
                  {DELAY_PRESETS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDelayDays(d)}
                      className={cn(
                        'rounded-md border px-2 py-1 font-mono text-[10.5px] font-semibold transition-colors cursor-pointer',
                        delayDays === d
                          ? 'border-[#4F46E5] bg-[#4F46E5] text-white'
                          : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] hover:text-[#0F172A] dark:border-white/10 dark:bg-white/[0.04]',
                      )}
                    >
                      {d === 0 ? '0d' : `+${d}d`}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 lg:col-span-3 dark:border-white/[0.08] dark:bg-[#080C17]/80">
              <div className="min-w-0">
                <p className="flex items-center gap-1 text-xs font-semibold text-[#0F172A]">
                  <Zap className="size-3.5 text-[#10B981]" />
                  2nd Sewing Line
                </p>
                <p className="text-[11px] text-[#64748B]">Fast-track recovery</p>
              </div>
              <Switch
                checked={extraSewingLine}
                onCheckedChange={setExtraSewingLine}
                aria-label="Toggle 2nd sewing line recovery"
              />
            </div>
          </div>

          {/* Recovery Insight Banner */}
          <div
            className={cn(
              'flex items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-xs font-medium',
              plan.riskLevel === 'on_track'
                ? 'border-[#A7F3D0] bg-[#ECFDF5]/70 text-[#065F46] dark:border-[#10B981]/30 dark:bg-[#10B981]/12 dark:text-[#6EE7B7]'
                : plan.riskLevel === 'tight'
                  ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E] dark:border-[#F59E0B]/30 dark:bg-[#F59E0B]/12 dark:text-[#FCD34D]'
                  : 'border-[#FECDD3] bg-[#FFF1F2] text-[#9F1239] dark:border-[#F43F5E]/30 dark:bg-[#F43F5E]/12 dark:text-[#FDA4AF]',
            )}
          >
            <CalendarClock className="size-4 shrink-0" />
            <span>{plan.recoverySummary}</span>
          </div>
        </div>
      </section>

      {/* Swimlane Gantt Critical Path Chart */}
      <section
        aria-label="T&A Critical Path Swimlane Gantt"
        className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-white/[0.08] dark:bg-[#0C101A]/95"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] px-5 py-3.5 dark:border-white/[0.08]">
          <div>
            <h3 className="text-sm font-semibold text-[#0F172A]">
              Pre-Production &amp; Sewing Critical Path Gantt
            </h3>
            <p className="font-mono text-[11px] text-[#64748B]">
              {style.styleNo} · {plan.orderStartIso} → {plan.projectedExFactoryIso}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 font-mono text-[10.5px] text-[#64748B]">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-[#6366F1]" />
              Approvals
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-[#0EA5E9]" />
              Mill/Fabric
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-[#10B981]" />
              Production
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-[#F43F5E]" />
              Cascaded Slip
            </span>
          </div>
        </div>

        {/* Mobile Vertical Milestone Timeline (<768px) */}
        <div className="p-4 md:hidden">
          <div className="relative space-y-3 pl-5 before:absolute before:top-2 before:bottom-2 before:left-[7px] before:w-px before:bg-[#E2E8F0] dark:before:bg-white/12">
            {plan.milestones.map((m) => {
              const isSlipped = m.slipDays > 0;
              const phaseStyle = PHASE_STYLES[m.phase];
              const progressPct = Math.min(
                100,
                Math.max(8, (m.simulatedEndDay / maxAxisDays) * 100),
              );

              return (
                <div
                  key={`mob-${m.id}`}
                  className="relative rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/80 p-3 dark:border-white/[0.08] dark:bg-[#080C17]/80"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute top-4 -left-[18px] size-2.5 rotate-45 border border-white dark:border-[#05070C]',
                      isSlipped
                        ? m.status === 'delayed'
                          ? 'bg-[#F43F5E]'
                          : 'bg-[#F59E0B]'
                        : 'bg-[#6366F1]',
                    )}
                  />
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-semibold text-[#0F172A]">
                          {m.name}
                        </span>
                        {m.criticalPath && (
                          <span className="rounded border border-[#4F46E5]/30 bg-[#EEF2FF] px-1 py-0.5 font-mono text-[9px] font-semibold text-[#4F46E5] dark:bg-[#6366F1]/20 dark:text-[#C7D2FE]">
                            CP
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 font-mono text-[10.5px] text-[#64748B]">
                        {m.owner} · {m.simulatedEndDay - m.simulatedStartDay}d
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-mono text-[11.5px] font-semibold tabular-nums text-[#0F172A]">
                        {m.simulatedDate}
                      </p>
                      <p
                        className={cn(
                          'font-mono text-[10px] font-semibold',
                          isSlipped
                            ? 'text-[#E11D48] dark:text-[#FB7185]'
                            : 'text-[#059669] dark:text-[#6EE7B7]',
                        )}
                      >
                        {isSlipped ? `+${m.slipDays}d slip` : 'On time'}
                      </p>
                    </div>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]/80 dark:bg-white/10">
                    <div
                      style={{ width: `${progressPct}%` }}
                      className={cn(
                        'h-full rounded-full bg-gradient-to-r',
                        isSlipped
                          ? m.status === 'delayed'
                            ? 'from-[#F43F5E] to-[#FB7185]'
                            : 'from-[#D97706] to-[#F59E0B]'
                          : phaseStyle.bar,
                      )}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Desktop & Tablet Horizontal Swimlane Gantt (>=768px) */}
        <div className="hidden overflow-x-auto p-5 md:block">
          <div className="min-w-[780px] space-y-3">
            {/* Day Axis Header */}
            <div className="grid grid-cols-12 items-center border-b border-[#E2E8F0] pb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[#64748B] dark:border-white/[0.08]">
              <div className="col-span-4">Milestone &amp; Owner</div>
              <div className="col-span-6 flex justify-between px-1">
                <span>Day 0</span>
                <span>Day {Math.round(maxAxisDays * 0.25)}</span>
                <span>Day {Math.round(maxAxisDays * 0.5)}</span>
                <span>Day {Math.round(maxAxisDays * 0.75)}</span>
                <span>Day {maxAxisDays}</span>
              </div>
              <div className="col-span-2 text-right">Target Date</div>
            </div>

            {plan.milestones.map((m) => {
              const plannedLeftPct = (m.plannedStartDay / maxAxisDays) * 100;
              const plannedWidthPct = Math.max(
                3,
                ((m.plannedEndDay - m.plannedStartDay) / maxAxisDays) * 100,
              );
              const simLeftPct = (m.simulatedStartDay / maxAxisDays) * 100;
              const simWidthPct = Math.max(
                3,
                ((m.simulatedEndDay - m.simulatedStartDay) / maxAxisDays) * 100,
              );
              const isSlipped = m.slipDays > 0;
              const phaseStyle = PHASE_STYLES[m.phase];

              return (
                <div
                  key={m.id}
                  className="grid grid-cols-12 items-center gap-3 rounded-lg border border-transparent py-1.5 transition-colors hover:border-[#E2E8F0] hover:bg-[#F8FAFC]/60 dark:hover:border-white/[0.08] dark:hover:bg-white/[0.02]"
                >
                  {/* Milestone Name & Owner */}
                  <div className="col-span-4 min-w-0 pl-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-xs font-semibold text-[#0F172A]">
                        {m.name}
                      </span>
                      {m.criticalPath && (
                        <span className="shrink-0 rounded border border-[#4F46E5]/30 bg-[#EEF2FF] px-1 py-0.5 font-mono text-[9px] font-semibold text-[#4F46E5] dark:bg-[#6366F1]/20 dark:text-[#C7D2FE]">
                          CP
                        </span>
                      )}
                    </div>
                    <p className="font-mono text-[10.5px] text-[#64748B]">
                      {m.owner} · {m.simulatedEndDay - m.simulatedStartDay}d
                    </p>
                  </div>

                  {/* Gantt Swimlane Track */}
                  <div className="relative col-span-6 h-8 rounded-md border border-[#E2E8F0]/80 bg-[#F8FAFC] dark:border-white/[0.06] dark:bg-[#080C17]/80">
                    {/* Ghost Baseline Bar if Slipped */}
                    {isSlipped && (
                      <div
                        style={{
                          left: `${plannedLeftPct}%`,
                          width: `${plannedWidthPct}%`,
                        }}
                        className="absolute top-2 bottom-2 rounded border border-dashed border-[#94A3B8]/50 bg-[#94A3B8]/15"
                      />
                    )}

                    {/* Active / Simulated Bar */}
                    <div
                      style={{
                        left: `${simLeftPct}%`,
                        width: `${simWidthPct}%`,
                      }}
                      className={cn(
                        'absolute top-1.5 bottom-1.5 flex items-center justify-end rounded bg-gradient-to-r pr-2 text-[9.5px] font-mono font-semibold text-white shadow-xs transition-all duration-300',
                        isSlipped
                          ? m.status === 'delayed'
                            ? 'from-[#F43F5E] to-[#FB7185]'
                            : 'from-[#D97706] to-[#F59E0B]'
                          : phaseStyle.bar,
                      )}
                    >
                      <span className="size-2 rotate-45 border border-white/90 bg-[#05070C]" />
                    </div>
                  </div>

                  {/* Target Date & Slip Badge */}
                  <div className="col-span-2 pr-1 text-right">
                    <p className="font-mono text-xs font-semibold tabular-nums text-[#0F172A]">
                      {m.simulatedDate}
                    </p>
                    {isSlipped ? (
                      <span className="font-mono text-[10.5px] font-semibold text-[#E11D48] dark:text-[#FB7185]">
                        +{m.slipDays}d slip
                      </span>
                    ) : (
                      <span className="font-mono text-[10.5px] text-[#059669] dark:text-[#6EE7B7]">
                        On time
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
