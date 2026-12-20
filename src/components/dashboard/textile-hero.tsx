'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Cpu, Layers, ShieldCheck, Sparkles } from 'lucide-react';
import { useCapabilities } from '@/components/providers/capabilities-provider';

const SPEC_PILLS = [
  {
    label: '240 GSM · Combed Piqué',
    icon: Layers,
    accent: 'text-[#4F46E5] dark:text-[#818CF8]',
  },
  {
    label: 'Zero AI Arithmetic',
    icon: ShieldCheck,
    accent: 'text-[#059669] dark:text-[#10B981]',
  },
  {
    label: '6-Dept Instant Split',
    icon: Cpu,
    accent: 'text-[#0EA5E9] dark:text-[#38BDF8]',
  },
  {
    label: 'FOB Chattogram',
    icon: Sparkles,
    accent: 'text-[#D97706] dark:text-[#F59E0B]',
  },
];

export function TextileHero() {
  const prefersReduced = useReducedMotion();
  const capabilities = useCapabilities();

  return (
    <motion.section
      aria-label="MerchFlow AI Overview Banner"
      initial={prefersReduced ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-white/[0.08] dark:bg-[#0C101A]/95 dark:shadow-[0_14px_38px_-18px_rgba(0,0,0,0.85)]"
    >
      {/* Swiss Architectural Hatched Header Strip */}
      <div className="mf-hatch-divider flex items-center justify-between border-b border-border px-5 py-2 sm:px-6">
        <div className="inline-flex items-center gap-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
          <span className="relative flex size-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#10B981] opacity-75" />
            <span className="relative inline-flex size-2 rounded-full bg-[#10B981]" />
          </span>
          <span>
            {capabilities.gemini
              ? 'LIVE ENGINE · AUTONOMOUS TECH-PACK VISION + DETERMINISTIC RMG MATH'
              : 'ZERO-CONFIG ENGINE · DETERMINISTIC RMG COSTING ACTIVE'}
          </span>
        </div>

        <Link
          href="/"
          className="hidden items-center gap-1 font-mono text-[10.5px] font-medium text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
        >
          Entry Overview
          <ArrowUpRight className="size-3" />
        </Link>
      </div>

      {/* Subtle animated warp-weft woven grid mesh */}
      <div className="relative px-5 py-5 sm:px-6">
        <div
          aria-hidden="true"
          className="mf-weave-grid pointer-events-none absolute inset-0 opacity-75"
        />

        {/* Ambient radial wash */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 right-0 h-56 w-96 rounded-full bg-[#4F46E5]/[0.07] blur-3xl dark:bg-[#6366F1]/[0.16]"
        />

        <div className="relative z-10 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="space-y-1.5 max-w-2xl">
            <h1 className="text-xl font-semibold leading-7 tracking-[-0.025em] text-[#0F172A] sm:text-2xl dark:text-white">
              Merchandising Cockpit.{' '}
              <span className="font-normal text-muted-foreground">
                Autonomous RMG command.
              </span>
            </h1>
            <p className="text-[13.5px] leading-5 text-[#64748B] dark:text-[#94A3B8]">
              Upload buyer tech pack PDFs, audit missing mill parameters, run glass-box FOB costing &amp; dispatch confidential packs across 6 departments.
            </p>
          </div>

          {/* Floating Fabric-Spec Pills */}
          <div className="flex flex-wrap items-center gap-2 lg:max-w-[420px] lg:justify-end">
            {SPEC_PILLS.map((pill) => {
              const Icon = pill.icon;
              return (
                <div
                  key={pill.label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white/95 px-3 py-1.5 font-mono text-[11px] font-medium text-[#334155] shadow-2xs backdrop-blur-sm dark:border-white/10 dark:bg-[#080C17]/85 dark:text-[#E2E8F0]"
                >
                  <Icon className={`size-3.5 shrink-0 ${pill.accent}`} />
                  <span>{pill.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </motion.section>
  );
}
