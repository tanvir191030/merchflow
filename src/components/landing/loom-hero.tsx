'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ChevronsRight, FileUp, ShieldCheck } from 'lucide-react';
import { DemoCtaButton } from './demo-cta-button';

const MARQUEE_ITEMS = [
  'OEKO-TEX® STANDARD 100',
  'CLO 3D TECH PACKS',
  'BROWZWEAR V-STITCHER',
  'LECTRA MODARIS CAD',
  'GERBER ACCUMARK',
  'YKK® TRIMS',
  'COATS THREAD',
  'PANTONE® TCX',
  'NEURAL TECH-PACK VISION',
  'EXCELJS 6-SHEET BOM',
  'CHATTOGRAM FOB',
  'WHATSAPP CLOUD',
];

export function LoomHero() {
  const prefersReduced = useReducedMotion();

  return (
    <section className="relative overflow-hidden bg-background">
      {/* Lightweight 3D Textile Warp-Weft Hyperbolic Loom Vortex (Zero WebGL, Instant FCP) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        {/* Top Ambient Indigo/Cyan Glow */}
        <div
          className="absolute -top-28 left-1/2 h-[440px] w-[760px] -translate-x-1/2 rounded-full opacity-55 blur-3xl dark:opacity-75"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(99,102,241,0.22) 0%, rgba(14,165,233,0.10) 45%, transparent 72%)',
          }}
        />

        {/* Pure SVG Perspective Loom Funnel & Concentric Weft Rings */}
        <svg
          viewBox="0 0 1440 760"
          preserveAspectRatio="xMidYMid slice"
          className="mf-loom-breathe absolute inset-0 h-full w-full opacity-[0.38] dark:opacity-[0.55]"
        >
          <defs>
            <radialGradient id="mfLoomFade" cx="50%" cy="46%" r="52%">
              <stop offset="0%" stopColor="#6366F1" stopOpacity="0.65" />
              <stop offset="48%" stopColor="#22D3EE" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#6366F1" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="mfWarpStroke" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#6366F1" stopOpacity="0.06" />
              <stop offset="45%" stopColor="#818CF8" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#22D3EE" stopOpacity="0.04" />
            </linearGradient>
          </defs>

          {/* Perspective Warp Rays radiating through Loom Eye */}
          {Array.from({ length: 24 }).map((_, i) => {
            const xTop = -120 + i * 74;
            const xMid = 720 + (i - 11.5) * 18;
            const xBot = -260 + i * 86;
            return (
              <path
                key={`warp-${i}`}
                d={`M ${xTop} 0 Q ${xMid} 355 ${xBot} 760`}
                fill="none"
                stroke="url(#mfWarpStroke)"
                strokeWidth={i % 4 === 0 ? '1.15' : '0.65'}
              />
            );
          })}

          {/* Concentric Jacquard Weft Ellipses */}
          {[76, 132, 196, 272, 360, 464, 580].map((ry, idx) => (
            <ellipse
              key={`weft-${ry}`}
              cx="720"
              cy="355"
              rx={ry * 1.95}
              ry={ry * 0.52}
              fill="none"
              stroke="url(#mfLoomFade)"
              strokeWidth={idx % 2 === 0 ? '0.9' : '0.55'}
              strokeDasharray={idx % 3 === 0 ? '4 6' : undefined}
            />
          ))}

          {/* Precision Horizontal Loom Datum Lines */}
          {[140, 355, 570].map((y, idx) => (
            <line
              key={`datum-${y}`}
              x1="0"
              y1={y}
              x2="1440"
              y2={y}
              stroke="#6366F1"
              strokeOpacity={idx === 1 ? '0.16' : '0.08'}
              strokeWidth="0.75"
              strokeDasharray="3 5"
            />
          ))}
        </svg>

        {/* Bottom Canvas Fade Mask */}
        <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-background via-background/85 to-transparent" />
      </div>

      {/* Hero Inner Content inside 1280px Swiss Rails */}
      <div className="relative z-10 mx-auto max-w-[1280px] border-x border-border px-4 pt-16 pb-14 sm:px-6 sm:pt-22 sm:pb-18 lg:px-10 lg:pt-28 lg:pb-20">
        <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
          {/* Eyebrow Status Pill */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-card/85 px-3.5 py-1.5 text-[11px] font-medium text-muted-foreground shadow-2xs backdrop-blur-md"
          >
            <span className="relative flex size-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#10B981] opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-[#10B981]" />
            </span>
            <span className="font-mono tracking-[0.08em] uppercase text-foreground/90">
              Autonomous RMG Merchandising Engine
            </span>
            <span className="hidden text-border sm:inline">|</span>
            <span className="hidden font-mono text-[10.5px] text-[#4F46E5] dark:text-[#A5B4FC] sm:inline">
              ZERO AI ARITHMETIC
            </span>
          </motion.div>

          {/* Qronos-Style Two-Tone Display Headline */}
          <motion.h1
            initial={prefersReduced ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
            className="mt-7 text-[38px] font-semibold leading-[1.03] tracking-[-0.038em] text-foreground sm:text-[56px] lg:text-[72px]"
          >
            <span className="block">The merchandising engine</span>
            <span className="block bg-gradient-to-b from-foreground/75 via-muted-foreground to-muted-foreground/75 bg-clip-text text-transparent dark:from-white/85 dark:via-[#94A3B8] dark:to-[#64748B]">
              for autonomous RMG factories
            </span>
          </motion.h1>

          {/* Crisp Subcopy */}
          <motion.p
            initial={prefersReduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="mt-6 max-w-2xl text-[15px] leading-relaxed text-muted-foreground sm:text-[17px]"
          >
            Drop a 30-page buyer tech pack PDF. MerchFlow extracts every garment spec with{' '}
            <span className="font-medium text-foreground">MerchFlow Vision AI</span>, catches missing
            mill inputs before costing, computes{' '}
            <span className="font-medium text-foreground">100% deterministic FOB Chattogram</span>,
            and dispatches confidential packs to 6 departments in one click.
          </motion.p>

          {/* Dual Pill CTAs */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="mt-9 flex flex-wrap items-center justify-center gap-3.5"
          >
            <Link
              href="/dashboard"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#4F46E5]/45 bg-[#4F46E5] px-6 font-mono text-[12px] font-semibold tracking-[0.06em] text-white shadow-[0_12px_30px_-10px_rgba(79,70,229,0.75)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] dark:bg-[#6366F1] dark:hover:bg-[#4F46E5]"
            >
              <span>LAUNCH COCKPIT</span>
              <ChevronsRight className="size-4" />
            </Link>

            <DemoCtaButton variant="solid" label="TRY DEMO TECH PACK" />

            <Link
              href="/dashboard?upload=1"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-border bg-card/85 px-5 font-mono text-[12px] font-medium tracking-[0.04em] text-foreground backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#4F46E5]/45 hover:text-[#4F46E5] dark:hover:text-[#A5B4FC]"
            >
              <FileUp className="size-3.5" />
              <span>UPLOAD PDF</span>
            </Link>
          </motion.div>

          {/* Compact Textile Telemetry Micro-Strip */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.28 }}
            className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 font-mono text-[11.5px] text-muted-foreground"
          >
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="size-3.5 text-[#10B981]" />
              <span>0% Price Leakage to Floor</span>
            </span>
            <span className="hidden text-border sm:inline">·</span>
            <span>Knit GSM + Woven Marker Math</span>
            <span className="hidden text-border sm:inline">·</span>
            <span>6 Formatted Excel (.xlsx) Tabs</span>
            <span className="hidden text-border sm:inline">·</span>
            <span>4.5 hrs → 45 sec Turnaround</span>
          </motion.div>
        </div>
      </div>

      {/* Bottom Monochrome RMG Ecosystem Marquee Strip */}
      <div className="relative border-t border-border bg-card/40">
        <div className="mx-auto max-w-[1280px] border-x border-border">
          <div className="relative overflow-hidden py-5">
            {/* Left & Right Edge Fades */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 z-10 w-20 bg-gradient-to-r from-background to-transparent sm:w-32"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 z-10 w-20 bg-gradient-to-l from-background to-transparent sm:w-32"
            />

            <div className="mf-marquee-track items-center gap-10 pr-10">
              {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((brand, idx) => (
                <div
                  key={`${brand}-${idx}`}
                  className="flex shrink-0 items-center gap-2.5 font-mono text-[11.5px] font-medium tracking-[0.12em] text-muted-foreground/75 transition-colors hover:text-foreground"
                >
                  <span className="size-1.5 rounded-full bg-[#6366F1]/60" />
                  <span>{brand}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
