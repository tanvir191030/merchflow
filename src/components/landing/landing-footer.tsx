'use client';

import Link from 'next/link';
import {
  Calculator,
  ChevronsRight,
  FileSpreadsheet,
  Layers,
  Scissors,
  Send,
} from 'lucide-react';
import { BrandLogo } from '@/components/shared/brand-logo';
import { DemoCtaButton } from './demo-cta-button';

const STREAKS = [
  { left: '12%', dur: '4.4s', delay: '0s' },
  { left: '26%', dur: '5.2s', delay: '1.1s' },
  { left: '41%', dur: '3.9s', delay: '0.5s' },
  { left: '58%', dur: '4.8s', delay: '1.8s' },
  { left: '73%', dur: '5.5s', delay: '0.7s' },
  { left: '87%', dur: '4.1s', delay: '2.1s' },
];

const CLUSTER_ICONS = [
  { icon: Scissors, label: 'CAD & Cutting' },
  { icon: Layers, label: 'Knit & Woven GSM' },
  { icon: Calculator, label: 'FOB Math' },
  { icon: FileSpreadsheet, label: 'Excel BOM' },
  { icon: Send, label: '6-Dept Dispatch' },
];

export function LandingFooter() {
  return (
    <footer className="bg-background">
      {/* Final CTA Block with Pure-CSS Falling Warp-Thread Light Streaks */}
      <div className="relative overflow-hidden border-b border-border">
        <div className="relative mx-auto max-w-[1280px] border-x border-border px-4 py-20 text-center sm:px-8 lg:py-26">
          {/* Falling Thread Light Streaks */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            {STREAKS.map((s) => (
              <div
                key={s.left}
                style={{ left: s.left }}
                className="absolute inset-y-0 w-px bg-border/60"
              >
                <span
                  style={
                    {
                      '--streak-dur': s.dur,
                      '--streak-delay': s.delay,
                    } as React.CSSProperties
                  }
                  className="mf-thread-streak block h-20 w-px bg-gradient-to-b from-transparent via-[#6366F1] to-transparent dark:via-[#818CF8]"
                />
              </div>
            ))}
          </div>

          <div className="relative z-10 mx-auto max-w-2xl">
            {/* Overlapping Monochrome + Indigo Textile Icon Cluster */}
            <div className="flex items-center justify-center -space-x-2">
              {CLUSTER_ICONS.map(({ icon: Icon, label }, idx) => (
                <div
                  key={label}
                  title={label}
                  className={
                    idx === 2
                      ? 'z-10 flex size-12 items-center justify-center rounded-2xl border border-[#6366F1]/50 bg-[#4F46E5] text-white shadow-[0_0_30px_-4px_rgba(99,102,241,0.75)]'
                      : 'flex size-10 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground shadow-sm'
                  }
                >
                  <Icon className={idx === 2 ? 'size-5' : 'size-4'} />
                </div>
              ))}
            </div>

            <h2 className="mt-7 text-[32px] font-semibold leading-[1.04] tracking-[-0.032em] text-foreground sm:text-[46px]">
              <span className="block">Stop transcribing PDFs.</span>
              <span className="block text-muted-foreground">
                Let MerchFlow run the math.
              </span>
            </h2>

            <p className="mx-auto mt-4 max-w-xl text-[14.5px] leading-6 text-muted-foreground">
              Launch the live Merchandising Cockpit, drop your buyer tech pack PDF, or
              explore the pre-verified NW-PL-2611 Heavyweight Piqué Polo workspace in one
              click.
            </p>

            <div className="mt-8 flex w-full max-w-sm mx-auto flex-col items-stretch justify-center gap-3 sm:max-w-none sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5">
              <Link
                href="/dashboard"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#4F46E5]/45 bg-[#4F46E5] px-6 font-mono text-[12px] font-semibold tracking-[0.06em] text-white shadow-[0_12px_28px_-10px_rgba(79,70,229,0.7)] transition-all hover:-translate-y-0.5 hover:bg-[#4338CA] dark:bg-[#6366F1] dark:hover:bg-[#4F46E5]"
              >
                <span>OPEN COCKPIT</span>
                <ChevronsRight className="size-4" />
              </Link>
              <DemoCtaButton variant="solid" label="TRY DEMO TECH PACK" className="w-full sm:w-auto" />
            </div>
          </div>
        </div>
      </div>

      {/* 4-Column Architectural Footer */}
      <div className="mx-auto max-w-[1280px] border-x border-border px-4 py-12 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Col 1: Brand */}
          <div className="space-y-3">
            <Link href="/" className="group inline-flex">
              <BrandLogo size="sm" />
            </Link>
            <p className="text-xs leading-5 text-muted-foreground">
              Autonomous Apparel Merchandising Engine built for Bangladesh export RMG
              factories. Zero AI arithmetic.
            </p>
          </div>

          {/* Col 2: Workspace */}
          <div>
            <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
              Workspace
            </p>
            <ul className="mt-3 space-y-2 text-[13px] text-muted-foreground">
              <li>
                <Link href="/dashboard" className="transition-colors hover:text-foreground">
                  Merchandising Cockpit
                </Link>
              </li>
              <li>
                <Link href="/dashboard?upload=1" className="transition-colors hover:text-foreground">
                  Upload Tech Pack PDF
                </Link>
              </li>
              <li>
                <Link href="/styles" className="transition-colors hover:text-foreground">
                  All Style Orders
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Master Data */}
          <div>
            <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
              Master Data
            </p>
            <ul className="mt-3 space-y-2 text-[13px] text-muted-foreground">
              <li>
                <Link href="/settings/rates" className="transition-colors hover:text-foreground">
                  Factory Rate Cards (42)
                </Link>
              </li>
              <li>
                <Link href="/settings/contacts" className="transition-colors hover:text-foreground">
                  Department Contacts (6)
                </Link>
              </li>
              <li>
                <Link href="#architecture" className="transition-colors hover:text-foreground">
                  Glass-Box Architecture
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Thesis Info */}
          <div>
            <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
              System Status
            </p>
            <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-3 py-1 font-mono text-[11px] font-medium text-[#059669] dark:text-[#6EE7B7]">
              <span className="size-1.5 rounded-full bg-[#10B981]" />
              All engines operational
            </div>
            <p className="mt-3 font-mono text-[11px] text-muted-foreground">
              BUTEX Apparel Merchandising Thesis · v1.0
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
