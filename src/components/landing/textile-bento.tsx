'use client';

import * as React from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  FileSpreadsheet,
  Lock,
  Mail,
  Send,
  ShieldAlert,
  Sliders,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type GateMode = 'simulation' | 'signoff' | 'block';

const GATE_OPTIONS: Array<{
  id: GateMode;
  label: string;
  desc: string;
}> = [
  {
    id: 'simulation',
    label: 'Simulation Mode (Safe Preview)',
    desc: 'Logs 6-dept packs without firing live SMTP/WhatsApp.',
  },
  {
    id: 'signoff',
    label: 'Require Merchandiser Sign-off',
    desc: 'Pauses live dispatch until critical gaps are resolved.',
  },
  {
    id: 'block',
    label: 'Block Unverified Specs',
    desc: 'Halts booking if Shrinkage % or GSM is missing.',
  },
];

const QUEUE_ITEMS = [
  {
    dept: 'Knitting & Dyeing Mill',
    qty: '2,214 kg grey · 240 GSM',
    pct: 92,
    bar: 'from-[#6366F1] to-[#22D3EE]',
  },
  {
    dept: 'Store & Trims Booking',
    qty: '18,900 pcs · 18L Buttons + Labels',
    pct: 84,
    bar: 'from-[#10B981] to-[#38BDF8]',
  },
  {
    dept: 'CAD & Cutting Room',
    qty: '6,180 pcs (+3% cutting buffer)',
    pct: 76,
    bar: 'from-[#818CF8] to-[#10B981]',
  },
  {
    dept: 'Embroidery & Print',
    qty: 'Left chest crest · Pantone 19-4024',
    pct: 68,
    bar: 'from-[#F59E0B] to-[#6366F1]',
  },
];

const RADAR_ITEMS = [
  {
    field: 'Fabric Shrinkage %',
    severity: 'CRITICAL' as const,
    detail: 'Missing from page 4 — blocks mill booking; 5% default applied',
  },
  {
    field: 'Button Size (Ligne)',
    severity: 'WARNING' as const,
    detail: 'Placket states 3-hole DTM button without Ligne spec (18L suggested)',
  },
  {
    field: 'Carton Packing Ratio',
    severity: 'WARNING' as const,
    detail: 'Solid/assorted pack ratio unspecified — default 1:2:2:1 flagged',
  },
];

export function TextileBento() {
  const [gateMode, setGateMode] = React.useState<GateMode>('simulation');

  return (
    <section id="architecture" className="mf-cv-auto mx-auto max-w-[1280px] border-x border-border">
      {/* Two-Tone Split Headline */}
      <div className="px-4 pt-16 pb-12 sm:px-8 lg:px-12 lg:pt-20">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#4F46E5] dark:text-[#818CF8]">
          02 · Glass-Box RMG Architecture
        </p>
        <h2 className="mt-3 text-[30px] font-semibold leading-[1.04] tracking-[-0.032em] text-foreground sm:text-[42px] lg:text-[48px]">
          <span className="block">Glass-box precision.</span>
          <span className="block text-muted-foreground">
            From raw PDF to FOB Chattogram.
          </span>
        </h2>
      </div>

      {/* 2x2 Architectural Bento Grid */}
      <div className="grid grid-cols-1 border-t border-border lg:grid-cols-2">
        {/* TILE 1: Multi-Stage Merchandising Pipeline */}
        <div className="flex flex-col justify-between border-b border-border p-6 sm:p-8 lg:border-r">
          <div>
            <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              01 / DETERMINISTIC PIPELINE
            </span>
            <h3 className="mt-2 text-lg font-semibold tracking-[-0.02em] text-foreground">
              AI parses documents. TypeScript owns every number.
            </h3>
            <p className="mt-1.5 text-[13.5px] leading-6 text-muted-foreground">
              Structured Zod v4 extraction feeds directly into pure knit/woven formulas,
              recalculating FOB in under 5ms on every inline edit.
            </p>
          </div>

          {/* Animated SVG Node Graph */}
          <div className="mt-6 overflow-hidden rounded-xl border border-border bg-muted/30 p-4">
            <svg
              viewBox="0 0 520 190"
              fill="none"
              className="h-auto w-full"
              aria-label="MerchFlow multi-stage pipeline diagram"
            >
              {/* Animated Thread Connectors */}
              <path
                d="M116 95 H174"
                stroke="#6366F1"
                strokeWidth="1.5"
                className="mf-dash-flow"
              />
              <path
                d="M292 95 H330 C346 95 346 38 364 38 H382"
                stroke="#22D3EE"
                strokeWidth="1.4"
                className="mf-dash-flow"
              />
              <path
                d="M292 95 H382"
                stroke="#10B981"
                strokeWidth="1.4"
                className="mf-dash-flow"
              />
              <path
                d="M292 95 H330 C346 95 346 152 364 152 H382"
                stroke="#F59E0B"
                strokeWidth="1.4"
                className="mf-dash-flow"
              />

              {/* Node 1: PDF */}
              <rect
                x="8"
                y="67"
                width="108"
                height="56"
                rx="10"
                className="fill-card stroke-border"
                strokeWidth="1.2"
              />
              <text
                x="62"
                y="91"
                textAnchor="middle"
                className="fill-foreground font-mono text-[11px] font-semibold"
              >
                TECH PACK
              </text>
              <text
                x="62"
                y="108"
                textAnchor="middle"
                className="fill-muted-foreground font-mono text-[9.5px]"
              >
                PDF · 15-30 pg
              </text>

              {/* Node 2: Vision AI + Gap Radar */}
              <rect
                x="174"
                y="61"
                width="118"
                height="68"
                rx="10"
                fill="rgba(99,102,241,0.12)"
                stroke="#6366F1"
                strokeWidth="1.4"
              />
              <text
                x="233"
                y="87"
                textAnchor="middle"
                className="fill-foreground font-mono text-[10.5px] font-semibold"
              >
                VISION AI
              </text>
              <text
                x="233"
                y="103"
                textAnchor="middle"
                fill="#818CF8"
                className="font-mono text-[9.5px]"
              >
                + 12-Rule Radar
              </text>
              <text
                x="233"
                y="118"
                textAnchor="middle"
                className="fill-muted-foreground font-mono text-[8.5px]"
              >
                Zod Strict JSON
              </text>

              {/* Branch 1: TS Math */}
              <rect
                x="382"
                y="14"
                width="130"
                height="48"
                rx="9"
                className="fill-card stroke-border"
                strokeWidth="1.2"
              />
              <circle cx="398" cy="38" r="4" fill="#22D3EE" />
              <text
                x="410"
                y="35"
                className="fill-foreground font-mono text-[10px] font-semibold"
              >
                FOB Engine
              </text>
              <text
                x="410"
                y="49"
                className="fill-muted-foreground font-mono text-[9px]"
              >
                0 AI Arithmetic
              </text>

              {/* Branch 2: Excel */}
              <rect
                x="382"
                y="71"
                width="130"
                height="48"
                rx="9"
                className="fill-card stroke-border"
                strokeWidth="1.2"
              />
              <circle cx="398" cy="95" r="4" fill="#10B981" />
              <text
                x="410"
                y="92"
                className="fill-foreground font-mono text-[10px] font-semibold"
              >
                Excel .xlsx
              </text>
              <text
                x="410"
                y="106"
                className="fill-muted-foreground font-mono text-[9px]"
              >
                6 Formatted Tabs
              </text>

              {/* Branch 3: Dispatch */}
              <rect
                x="382"
                y="128"
                width="130"
                height="48"
                rx="9"
                className="fill-card stroke-border"
                strokeWidth="1.2"
              />
              <circle cx="398" cy="152" r="4" fill="#F59E0B" />
              <text
                x="410"
                y="149"
                className="fill-foreground font-mono text-[10px] font-semibold"
              >
                6-Dept Split
              </text>
              <text
                x="410"
                y="163"
                className="fill-muted-foreground font-mono text-[9px]"
              >
                Price Redacted
              </text>
            </svg>

            {/* Bottom Micro-Telemetry Bar */}
            <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border pt-3 font-mono text-[11px]">
              <div>
                <p className="text-[9.5px] uppercase text-muted-foreground">Live Delta</p>
                <p className="font-semibold tabular-nums text-[#10B981]">$3.72 → $3.64</p>
              </div>
              <div>
                <p className="text-[9.5px] uppercase text-muted-foreground">Recalc Time</p>
                <p className="font-semibold tabular-nums text-foreground">&lt; 4 ms</p>
              </div>
              <div>
                <p className="text-[9.5px] uppercase text-muted-foreground">Math Tests</p>
                <p className="font-semibold tabular-nums text-[#818CF8]">7 / 7 PASS</p>
              </div>
            </div>
          </div>
        </div>

        {/* TILE 2: 7-Day Fabric & Trims Booking Queue */}
        <div className="flex flex-col justify-between border-b border-border p-6 sm:p-8">
          <div>
            <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              02 / FACTORY BOOKING QUEUE
            </span>
            <h3 className="mt-2 text-lg font-semibold tracking-[-0.02em] text-foreground">
              Instant mill, CAD &amp; trims consumption quantities.
            </h3>
            <p className="mt-1.5 text-[13.5px] leading-6 text-muted-foreground">
              Every department receives exact kg/yds/pcs quantities with factory
              wastage and cutting buffers baked in automatically.
            </p>
          </div>

          <div className="mt-6 rounded-xl border border-border bg-muted/30 p-4">
            <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
              <div className="flex items-center gap-1.5 font-mono text-[10.5px]">
                {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                  <span
                    key={`${d}-${i}`}
                    className={cn(
                      'flex size-6 items-center justify-center rounded-md border text-[10px] font-semibold',
                      i === 2
                        ? 'border-[#6366F1]/50 bg-[#6366F1]/20 text-[#4F46E5] dark:text-[#C7D2FE]'
                        : 'border-border bg-card text-muted-foreground',
                    )}
                  >
                    {d}
                  </span>
                ))}
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#059669] dark:text-[#6EE7B7]">
                <Send className="size-3" />
                6 DEPTS READY
              </span>
            </div>

            <div className="mt-3.5 space-y-3">
              {QUEUE_ITEMS.map((item) => (
                <div key={item.dept} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-foreground">{item.dept}</span>
                    <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                      {item.qty}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-border/80">
                    <div
                      style={{ width: `${item.pct}%` }}
                      className={cn('h-full rounded-full bg-gradient-to-r', item.bar)}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* TILE 3: HITL Guardrails & Confidentiality Gate with Elevated Floating Popover */}
        <div className="flex flex-col justify-between border-b border-border p-6 sm:p-8 lg:border-r lg:border-b-0">
          <div>
            <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              03 / HUMAN-IN-THE-LOOP GUARDRAILS
            </span>
            <h3 className="mt-2 text-lg font-semibold tracking-[-0.02em] text-foreground">
              Confidentiality locks &amp; dispatch safety gates.
            </h3>
            <p className="mt-1.5 text-[13.5px] leading-6 text-muted-foreground">
              Enforce merchandiser sign-off before live emails fire, and verify zero
              buyer FOB or margin leakage to factory departments.
            </p>
          </div>

          <div className="relative mt-6 rounded-xl border border-border bg-muted/30 p-4">
            <div className="space-y-2">
              {[
                {
                  name: 'Price Confidentiality Strip',
                  status: 'ENFORCED',
                  icon: Lock,
                  tone: 'text-[#10B981]',
                },
                {
                  name: 'Rate Card Fallback (42 BD Rates)',
                  status: 'ACTIVE',
                  icon: Sliders,
                  tone: 'text-[#818CF8]',
                },
                {
                  name: '6-Sheet Audit Workbook Export',
                  status: 'READY',
                  icon: FileSpreadsheet,
                  tone: 'text-[#22D3EE]',
                },
              ].map((rule) => {
                const Icon = rule.icon;
                return (
                  <div
                    key={rule.name}
                    className="flex items-center justify-between rounded-lg border border-border/80 bg-card/80 px-3 py-2 text-xs"
                  >
                    <span className="flex items-center gap-2 font-medium text-foreground">
                      <Icon className={cn('size-3.5', rule.tone)} />
                      {rule.name}
                    </span>
                    <span className="font-mono text-[10px] font-semibold text-muted-foreground">
                      {rule.status}
                    </span>
                  </div>
                );
              })}

              {/* Interactive Elevated Floating Glass Popover Card */}
              <div className="mt-3 rounded-xl border border-[#4F46E5]/35 bg-card p-3.5 shadow-[0_18px_38px_-14px_rgba(79,70,229,0.28)] dark:border-[#6366F1]/40 dark:bg-[#0F1524] dark:shadow-[0_20px_42px_-14px_rgba(0,0,0,0.85)]">
                <div className="flex items-center justify-between pb-2 border-b border-border">
                  <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#4F46E5] dark:text-[#A5B4FC]">
                    Live Dispatch Gate Policy
                  </span>
                  <span className="font-mono text-[10px] text-muted-foreground">
                    Click to test
                  </span>
                </div>
                <div className="mt-2 space-y-1.5">
                  {GATE_OPTIONS.map((opt) => {
                    const active = gateMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setGateMode(opt.id)}
                        className={cn(
                          'flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer',
                          active
                            ? 'bg-[#4F46E5]/10 text-foreground dark:bg-[#6366F1]/20'
                            : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                        )}
                      >
                        <div className="min-w-0">
                          <p className="text-[12px] font-semibold leading-4">
                            {opt.label}
                          </p>
                          <p className="mt-0.5 text-[11px] leading-4 opacity-80">
                            {opt.desc}
                          </p>
                        </div>
                        <span
                          className={cn(
                            'mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border',
                            active
                              ? 'border-[#6366F1] bg-[#6366F1] text-white'
                              : 'border-border',
                          )}
                        >
                          {active && <Check className="size-2.5 stroke-[3]" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* TILE 4: Missing-Info Radar Inbox */}
        <div className="flex flex-col justify-between p-6 sm:p-8">
          <div>
            <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              04 / MISSING-INFO RADAR
            </span>
            <h3 className="mt-2 text-lg font-semibold tracking-[-0.02em] text-foreground">
              Catch costly tech pack omissions before yarn booking.
            </h3>
            <p className="mt-1.5 text-[13.5px] leading-6 text-muted-foreground">
              12 RMG merchandising rules scan every extracted tech pack and auto-draft
              a polite buyer clarification email with one click.
            </p>
          </div>

          <div className="mt-6 space-y-2.5 rounded-xl border border-border bg-muted/30 p-4">
            {RADAR_ITEMS.map((gap) => (
              <div
                key={gap.field}
                className="flex items-start justify-between gap-3 rounded-lg border border-border bg-card p-3"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  {gap.severity === 'CRITICAL' ? (
                    <ShieldAlert className="mt-0.5 size-4 shrink-0 text-[#F43F5E]" />
                  ) : (
                    <AlertTriangle className="mt-0.5 size-4 shrink-0 text-[#F59E0B]" />
                  )}
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-semibold text-foreground">
                      {gap.field}
                    </p>
                    <p className="mt-0.5 text-[11.5px] leading-4 text-muted-foreground">
                      {gap.detail}
                    </p>
                  </div>
                </div>
                <span
                  className={cn(
                    'shrink-0 rounded px-1.5 py-0.5 font-mono text-[9.5px] font-semibold',
                    gap.severity === 'CRITICAL'
                      ? 'bg-[#F43F5E]/15 text-[#E11D48] dark:text-[#FDA4AF]'
                      : 'bg-[#F59E0B]/15 text-[#D97706] dark:text-[#FCD34D]',
                  )}
                >
                  {gap.severity}
                </span>
              </div>
            ))}

            {/* Auto-Drafted Buyer Query Footer */}
            <div className="flex items-center justify-between gap-2 rounded-lg border border-[#10B981]/30 bg-[#10B981]/10 px-3 py-2 text-[11.5px]">
              <span className="inline-flex items-center gap-2 font-medium text-[#065F46] dark:text-[#6EE7B7]">
                <Mail className="size-3.5 shrink-0" />
                Buyer Clarification Email Drafted (3 points)
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-[#059669] dark:text-[#6EE7B7]">
                <CheckCircle2 className="size-3" />
                1-Click Copy
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
