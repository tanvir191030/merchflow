'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowUpRight,
  CheckCircle2,
  Cpu,
  FileSearch,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface TimelineRow {
  styleCode: string;
  title: string;
  buyer: string;
  category: 'knit' | 'woven';
  gsm: string;
  fob: string;
  stage: string;
  startPct: number;
  widthPct: number;
  accent: string;
  milestones: number[];
}

const ROWS: TimelineRow[] = [
  {
    styleCode: 'NW-PL-2611',
    title: 'Heavyweight Combed Piqué Polo',
    buyer: 'Nordwind GmbH',
    category: 'knit',
    gsm: '240 GSM',
    fob: '$3.64',
    stage: '6-Dept Dispatched',
    startPct: 6,
    widthPct: 78,
    accent: 'from-[#6366F1] to-[#22D3EE]',
    milestones: [12, 34, 58, 82],
  },
  {
    styleCode: 'OX-SH-104',
    title: '40s Compact Oxford Dress Shirt',
    buyer: 'Hanseatic Retail',
    category: 'woven',
    gsm: '155 GSM',
    fob: '$5.18',
    stage: 'FOB Locked',
    startPct: 18,
    widthPct: 58,
    accent: 'from-[#10B981] to-[#38BDF8]',
    milestones: [22, 46, 72],
  },
  {
    styleCode: 'FL-HD-512',
    title: '3-Thread Brushed Fleece Hoodie',
    buyer: 'Fjord Studio',
    category: 'knit',
    gsm: '320 GSM',
    fob: '$7.42',
    stage: 'Gap Radar · 2 Open',
    startPct: 28,
    widthPct: 42,
    accent: 'from-[#F59E0B] to-[#6366F1]',
    milestones: [32, 54],
  },
  {
    styleCode: 'DN-TR-804',
    title: 'Stretch Cotton Twill Chino',
    buyer: 'Alder & Loom',
    category: 'woven',
    gsm: '275 GSM',
    fob: '$6.29',
    stage: 'Excel Exported',
    startPct: 14,
    widthPct: 68,
    accent: 'from-[#818CF8] to-[#10B981]',
    milestones: [18, 42, 66, 78],
  },
];

const DAYS = ['MON 15', 'TUE 16', 'WED 17', 'THU 18', 'FRI 19', 'SAT 20', 'SUN 21'];

const PILLARS = [
  {
    icon: FileSearch,
    title: 'Extract on upload.',
    body: 'Drop a 15–30 page buyer tech pack PDF. MerchFlow Vision AI maps sketches, POM measurement tables, fabric GSM, trims & colorways in seconds.',
  },
  {
    icon: Cpu,
    title: 'Compute with zero AI math.',
    body: 'No LLM arithmetic hallucinations. Knit GSM consumption, woven CAD marker yield, wastage % & FOB Chattogram run in pure audited TypeScript.',
  },
  {
    icon: ShieldCheck,
    title: 'Dispatch with guardrails.',
    body: 'Buyer FOB prices and profit margins are stripped automatically before Knitting, Dyeing, CAD, Trims, Print & Production receive their packs.',
  },
];

export function TaTimelineShowcase() {
  const prefersReduced = useReducedMotion();
  const [filter, setFilter] = React.useState<'all' | 'knit' | 'woven'>('all');

  const visibleRows = React.useMemo(
    () => (filter === 'all' ? ROWS : ROWS.filter((r) => r.category === filter)),
    [filter],
  );

  return (
    <section id="pipeline" className="mx-auto max-w-[1280px] border-x border-border">
      {/* Two-Tone Qronos Headline */}
      <div className="px-4 pt-16 pb-10 sm:px-8 lg:px-12 lg:pt-20">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#4F46E5] dark:text-[#818CF8]">
              01 · Pre-Production T&amp;A Pipeline
            </p>
            <h2 className="mt-3 text-[30px] font-semibold leading-[1.04] tracking-[-0.032em] text-foreground sm:text-[42px] lg:text-[48px]">
              <span className="block">Stateful merchandising.</span>
              <span className="block text-muted-foreground">
                Every tech pack stays in motion.
              </span>
            </h2>
          </div>

          <div className="flex items-center gap-1.5 self-start rounded-full border border-border bg-card p-1 md:self-auto">
            {(['all', 'knit', 'woven'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={cn(
                  'rounded-full px-3.5 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] transition-colors cursor-pointer',
                  filter === tab
                    ? 'bg-[#4F46E5] text-white dark:bg-[#6366F1]'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {tab === 'all' ? 'All Styles (4)' : tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Embedded Edge-Faded MerchFlow T&A Cockpit Mockup */}
      <div className="px-4 pb-12 sm:px-8 lg:px-12">
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-[0_24px_60px_-24px_rgba(15,23,42,0.22)] dark:shadow-[0_24px_70px_-24px_rgba(0,0,0,0.85)]"
        >
          {/* Window Chrome Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/40 px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="size-2.5 rounded-full bg-[#F43F5E]/70" />
              <span className="size-2.5 rounded-full bg-[#F59E0B]/70" />
              <span className="size-2.5 rounded-full bg-[#10B981]/70" />
              <span className="ml-2 font-mono text-[11px] text-muted-foreground">
                merchflow.app / cockpit / tna-pipeline
              </span>
            </div>
            <div className="flex items-center gap-3 font-mono text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 text-[#10B981]">
                <span className="size-1.5 rounded-full bg-[#10B981]" />
                Deterministic Engine Live
              </span>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1 text-foreground transition-colors hover:text-[#4F46E5] dark:hover:text-[#A5B4FC]"
              >
                Open Live Cockpit
                <ArrowUpRight className="size-3.5" />
              </Link>
            </div>
          </div>

          {/* Inner Grid: Mini Style List + Swimlane Critical Path */}
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Mini Sidebar */}
            <div className="border-b border-border bg-muted/20 p-4 lg:col-span-3 lg:border-r lg:border-b-0">
              <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                Active Season · AW26
              </p>
              <div className="mt-3 space-y-2">
                {visibleRows.map((row, idx) => (
                  <div
                    key={row.styleCode}
                    className={cn(
                      'rounded-lg border p-2.5 transition-colors',
                      idx === 0
                        ? 'border-[#4F46E5]/35 bg-[#4F46E5]/[0.07] dark:border-[#6366F1]/40 dark:bg-[#6366F1]/12'
                        : 'border-border/70 bg-card/60',
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11.5px] font-semibold text-foreground">
                        {row.styleCode}
                      </span>
                      <span className="font-mono text-[11px] font-semibold tabular-nums text-[#10B981]">
                        {row.fob}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[12px] text-muted-foreground">
                      {row.title}
                    </p>
                    <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-muted-foreground">
                      <span>{row.gsm}</span>
                      <span className="uppercase">{row.category}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right T&A Timeline Canvas */}
            <div className="relative overflow-x-auto p-4 lg:col-span-9 lg:p-5">
              {/* Day Columns Header */}
              <div className="grid min-w-[580px] grid-cols-7 border-b border-border pb-2.5 font-mono text-[10.5px] font-medium tracking-[0.08em] text-muted-foreground">
                {DAYS.map((day, idx) => (
                  <div
                    key={day}
                    className={cn(
                      'flex items-center gap-1.5',
                      idx === 2 && 'text-[#4F46E5] dark:text-[#818CF8]',
                    )}
                  >
                    <span>{day}</span>
                    {idx === 2 && (
                      <span className="rounded bg-[#4F46E5]/15 px-1 py-0.5 text-[9px] font-semibold">
                        TODAY
                      </span>
                    )}
                  </div>
                ))}
              </div>

              {/* Swimlanes */}
              <div className="relative mt-4 min-w-[580px] space-y-4 pb-6">
                {/* Vertical Day Guide Lines */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 grid grid-cols-7"
                >
                  {DAYS.map((day, idx) => (
                    <div
                      key={day}
                      className={cn(
                        'border-r border-dashed border-border/60 last:border-r-0',
                        idx === 2 && 'border-r-[#6366F1]/45',
                      )}
                    />
                  ))}
                </div>

                {visibleRows.map((row) => (
                  <div key={row.styleCode} className="relative z-10 space-y-1.5">
                    <div className="flex items-center justify-between text-[11.5px]">
                      <div className="flex items-center gap-2">
                        <Layers className="size-3.5 text-[#6366F1]" />
                        <span className="font-mono font-semibold text-foreground">
                          {row.styleCode}
                        </span>
                        <span className="text-muted-foreground">· {row.buyer}</span>
                      </div>
                      <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-muted-foreground">
                        <CheckCircle2 className="size-3 text-[#10B981]" />
                        {row.stage}
                      </span>
                    </div>

                    {/* Track Bar with Diamond Milestones */}
                    <div className="relative h-9 rounded-lg border border-border/70 bg-muted/30">
                      <div
                        style={{
                          left: `${row.startPct}%`,
                          width: `${row.widthPct}%`,
                        }}
                        className={cn(
                          'absolute top-1.5 bottom-1.5 flex items-center justify-between rounded-md bg-gradient-to-r px-3 text-[10.5px] font-mono font-semibold text-white shadow-sm',
                          row.accent,
                        )}
                      >
                        <span className="truncate">
                          PDF Parse → Gap Radar → FOB {row.fob}/pc
                        </span>
                        <span className="hidden shrink-0 rounded bg-black/25 px-1.5 py-0.5 text-[9.5px] sm:inline">
                          {row.gsm}
                        </span>
                      </div>

                      {/* Diamond Milestone Markers ◇ */}
                      {row.milestones.map((mPct) => (
                        <span
                          key={`${row.styleCode}-${mPct}`}
                          style={{ left: `${mPct}%` }}
                          className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-white/80 bg-[#05070C] shadow-xs"
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Edge-Faded Bottom Mist matching Qronos */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-card via-card/65 to-transparent"
          />
        </motion.div>
      </div>

      {/* 3-Column Textile Pillar Strip */}
      <div className="grid grid-cols-1 border-t border-border md:grid-cols-3 md:divide-x md:divide-border">
        {PILLARS.map((pillar) => {
          const Icon = pillar.icon;
          return (
            <div
              key={pillar.title}
              className="border-b border-border p-6 last:border-b-0 sm:p-8 md:border-b-0"
            >
              <div className="flex size-9 items-center justify-center rounded-lg border border-border bg-muted/50 text-[#4F46E5] dark:text-[#818CF8]">
                <Icon className="size-4 stroke-[1.8]" />
              </div>
              <h3 className="mt-4 text-[16px] font-semibold tracking-[-0.015em] text-foreground">
                {pillar.title}
              </h3>
              <p className="mt-2 text-[13.5px] leading-6 text-muted-foreground">
                {pillar.body}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
