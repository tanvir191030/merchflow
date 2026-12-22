'use client';

import Link from 'next/link';
import { ArrowUpRight, CheckCircle2, FileSpreadsheet, Layers } from 'lucide-react';
import { cn } from '@/lib/utils';

const FOB_SEGMENTS = [
  { label: 'Fabric & Yarn', pct: 54.4, usd: '$1.98', color: 'bg-[#6366F1]' },
  { label: 'CM (Sewing)', pct: 20.6, usd: '$0.75', color: 'bg-[#0F172A] dark:bg-[#E2E8F0]' },
  { label: 'Trims & Pack', pct: 11.8, usd: '$0.43', color: 'bg-[#0EA5E9]' },
  { label: 'Commercial', pct: 6.2, usd: '$0.23', color: 'bg-[#64748B]' },
  { label: 'Margin', pct: 7.0, usd: '$0.25', color: 'bg-[#10B981]' },
];

const MATRIX_ROWS = [
  {
    code: 'NW-PL-2611',
    desc: 'Combed Piqué Polo (Knit)',
    gsm: '240 GSM',
    grey: '4.43 kg/dz',
    fob: '$3.64',
    gaps: '0 open',
    status: 'Dispatched',
  },
  {
    code: 'OX-SH-104',
    desc: '40s Oxford Dress Shirt (Woven)',
    gsm: '155 GSM',
    grey: '1.88 yds/pc',
    fob: '$5.18',
    gaps: '0 open',
    status: 'FOB Locked',
  },
  {
    code: 'FL-HD-512',
    desc: 'Brushed Fleece Hoodie (Knit)',
    gsm: '320 GSM',
    grey: '7.12 kg/dz',
    fob: '$7.42',
    gaps: '2 warn',
    status: 'Reviewing',
  },
  {
    code: 'DN-TR-804',
    desc: 'Stretch Twill Chino (Woven)',
    gsm: '275 GSM',
    grey: '1.46 yds/pc',
    fob: '$6.29',
    gaps: '0 open',
    status: 'Excel Ready',
  },
];

export function InsightsShowcase() {
  return (
    <>
      {/* SECTION 4: Real-Time FOB Costing & Style Matrix */}
      <section id="costing" className="mf-cv-auto mx-auto max-w-[1280px] border-x border-border">
        <div className="px-4 pt-16 pb-10 sm:px-8 lg:px-12 lg:pt-20">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#4F46E5] dark:text-[#818CF8]">
            03 · Real-Time Costing Telemetry
          </p>
          <h2 className="mt-3 text-[30px] font-semibold leading-[1.04] tracking-[-0.032em] text-foreground sm:text-[42px] lg:text-[48px]">
            <span className="block">Track FOB margins</span>
            <span className="block text-muted-foreground">in real time.</span>
          </h2>
        </div>

        {/* Top Dual Live KPI Insight Cards */}
        <div className="grid grid-cols-1 gap-5 px-4 sm:px-8 lg:grid-cols-12 lg:px-12">
          {/* Card 1: Styles Processed & Mix */}
          <div className="rounded-2xl border border-border bg-card p-6 lg:col-span-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                Factory Costing Engine
              </span>
              <span className="rounded-full border border-border bg-muted/60 px-2.5 py-0.5 font-mono text-[10.5px] text-muted-foreground">
                42 BD Rate Cards
              </span>
            </div>
            <div className="mt-4 flex items-baseline gap-3">
              <span className="font-mono text-4xl font-semibold tracking-tight tabular-nums text-foreground">
                $3.64
              </span>
              <span className="font-mono text-xs text-muted-foreground">
                / pc · FOB Chattogram
              </span>
            </div>
            <p className="mt-2 text-[13px] leading-5 text-muted-foreground">
              Benchmark demo style <span className="font-mono text-foreground">NW-PL-2611</span>{' '}
              recalculates instantly from <span className="font-mono">$3.72 → $3.64</span> when
              shrinkage &amp; rate overrides are saved.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3 border-t border-border pt-4 font-mono text-xs">
              <div>
                <p className="text-[10px] uppercase text-muted-foreground">Order Qty</p>
                <p className="mt-0.5 font-semibold tabular-nums text-foreground">6,000 pcs</p>
              </div>
              <div>
                <p className="text-[10px] uppercase text-muted-foreground">Total Order Value</p>
                <p className="mt-0.5 font-semibold tabular-nums text-[#10B981]">$21,840.00</p>
              </div>
            </div>
          </div>

          {/* Card 2: FOB Cost Breakdown Bar */}
          <div className="rounded-2xl border border-border bg-card p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                  FOB Allocation Breakdown
                </span>
                <p className="mt-0.5 text-sm font-semibold text-foreground">
                  NW-PL-2611 · 240 GSM Combed Piqué + 1×1 Rib
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#059669] dark:text-[#6EE7B7]">
                <span className="size-1.5 rounded-full bg-[#10B981] animate-pulse" />
                Live Formula
              </span>
            </div>

            {/* Stacked Cost Bar */}
            <div className="mt-5 flex h-4 w-full overflow-hidden rounded-full bg-muted p-0.5">
              {FOB_SEGMENTS.map((seg) => (
                <div
                  key={seg.label}
                  style={{ width: `${seg.pct}%` }}
                  title={`${seg.label}: ${seg.usd} (${seg.pct}%)`}
                  className={cn(
                    'h-full first:rounded-l-full last:rounded-r-full transition-all',
                    seg.color,
                  )}
                />
              ))}
            </div>

            {/* Segment Legend */}
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
              {FOB_SEGMENTS.map((seg) => (
                <div
                  key={seg.label}
                  className="rounded-lg border border-border/70 bg-muted/25 p-2.5"
                >
                  <div className="flex items-center gap-1.5">
                    <span className={cn('size-2 rounded-full', seg.color)} />
                    <span className="truncate text-[11px] text-muted-foreground">
                      {seg.label}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-[13px] font-semibold tabular-nums text-foreground">
                    {seg.usd}
                  </p>
                  <p className="font-mono text-[10px] tabular-nums text-muted-foreground">
                    {seg.pct}%
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Edge-Faded Active Style Matrix */}
        <div className="px-4 pt-5 pb-16 sm:px-8 lg:px-12 lg:pb-20">
          <div className="relative overflow-hidden rounded-2xl border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Layers className="size-4 text-[#6366F1]" />
                <span className="text-[13px] font-semibold text-foreground">
                  Style Costing Ledger
                </span>
              </div>
              <Link
                href="/styles"
                className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-[#4F46E5] transition-colors hover:underline dark:text-[#A5B4FC]"
              >
                Explore All Styles
                <ArrowUpRight className="size-3.5" />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[660px] text-left text-[13px]">
                <thead className="border-b border-border bg-muted/35 font-mono text-[10.5px] uppercase tracking-[0.06em] text-muted-foreground">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Style Code</th>
                    <th className="px-4 py-3 font-semibold">Garment &amp; Construction</th>
                    <th className="px-4 py-3 font-semibold">Weight</th>
                    <th className="px-4 py-3 font-semibold">Consumption</th>
                    <th className="px-4 py-3 text-right font-semibold">FOB / pc</th>
                    <th className="px-5 py-3 text-right font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {MATRIX_ROWS.map((row) => (
                    <tr
                      key={row.code}
                      className="transition-colors hover:bg-muted/30"
                    >
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-foreground">
                        {row.code}
                      </td>
                      <td className="px-4 py-3.5 text-foreground/90">{row.desc}</td>
                      <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
                        {row.gsm}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-muted-foreground">
                        {row.grey}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold tabular-nums text-foreground">
                        {row.fob}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-foreground">
                          <CheckCircle2 className="size-3 text-[#10B981]" />
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-card to-transparent"
            />
          </div>
        </div>
      </section>

      {/* Hatched Architectural Divider */}
      <div className="border-y border-border">
        <div className="mf-hatch-divider mx-auto h-11 max-w-[1280px] border-x border-border" />
      </div>

      {/* SECTION 5: Bangladesh RMG Impact Split Cards */}
      <section id="impact" className="mx-auto max-w-[1280px] border-x border-border">
        <div className="px-4 py-16 sm:px-8 lg:px-12 lg:py-20">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#4F46E5] dark:text-[#818CF8]">
            04 · Proven RMG Factory Impact
          </p>
          <h2 className="mt-3 text-[30px] font-semibold leading-[1.04] tracking-[-0.032em] text-foreground sm:text-[42px] lg:text-[48px]">
            <span className="block">Built for Bangladesh RMG</span>
            <span className="block text-muted-foreground">merchandising speed.</span>
          </h2>

          {/* Qronos-Style Stacked Editorial Split Cards */}
          <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Impact Card 1 */}
            <div className="flex flex-col justify-between rounded-2xl border border-border bg-card p-7">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#6366F1]/30 bg-[#6366F1]/10 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#4F46E5] dark:text-[#A5B4FC]">
                  TECH PACK TO FOB SPEED
                </span>
                <p className="mt-4 text-[16px] leading-relaxed text-foreground">
                  &ldquo;Manual merchandiser BOM transcription, knit GSM fabric
                  calculations, and buyer gap follow-ups that traditionally consume half a
                  workday now complete in under a minute with full formula auditability.&rdquo;
                </p>
              </div>
              <div className="mt-7 grid grid-cols-2 gap-4 border-t border-border pt-5">
                <div>
                  <p className="font-mono text-2xl font-semibold tracking-tight tabular-nums text-foreground sm:text-3xl">
                    4.5h → 45s
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Per 25-page buyer tech pack
                  </p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-semibold tracking-tight tabular-nums text-[#10B981] sm:text-3xl">
                    100%
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Deterministic TypeScript math
                  </p>
                </div>
              </div>
            </div>

            {/* Impact Card 2 */}
            <div className="flex flex-col justify-between rounded-2xl border border-border bg-card p-7">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#059669] dark:text-[#6EE7B7]">
                  <FileSpreadsheet className="size-3" />
                  ZERO-LEAKAGE FACTORY HANDOFF
                </span>
                <p className="mt-4 text-[16px] leading-relaxed text-foreground">
                  &ldquo;Every department — Knitting, Dyeing, CAD, Trims, Print &amp;
                  Production — gets clean quantity instructions while buyer FOB quotes,
                  LC commissions, and factory margins remain strictly confidential.&rdquo;
                </p>
              </div>
              <div className="mt-7 grid grid-cols-2 gap-4 border-t border-border pt-5">
                <div>
                  <p className="font-mono text-2xl font-semibold tracking-tight tabular-nums text-foreground sm:text-3xl">
                    0%
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    FOB price leakage to floor
                  </p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-semibold tracking-tight tabular-nums text-[#818CF8] sm:text-3xl">
                    6 Tabs
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    One-click Excel .xlsx export
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
