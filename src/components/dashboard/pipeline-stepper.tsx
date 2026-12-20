'use client';

import * as React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Check, Cpu, Loader2, ScanLine, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

export type PipelineStepIndex = 0 | 1 | 2 | 3 | 4;

interface StepDef {
  title: string;
  defaultSub: string;
  tag: string;
}

const STEPS: StepDef[] = [
  {
    title: 'Uploading PDF',
    defaultSub: 'Validating %PDF header & staging document',
    tag: 'INGEST',
  },
  {
    title: 'Multimodal Extraction',
    defaultSub: 'MerchFlow Vision AI reading pages, POMs & trims…',
    tag: 'VISION AI',
  },
  {
    title: 'Gap Radar & FOB Math',
    defaultSub: 'Auditing 12 RMG rules & deterministic FOB…',
    tag: 'TS MATH',
  },
  {
    title: 'Workspace Ready',
    defaultSub: 'Opening 4-tab Style Workspace…',
    tag: 'COMPLETE',
  },
];

const EXTRACTION_SUBCAPTIONS = [
  'Scanning fabric GSM & yarn composition pages…',
  'Transcribing POM measurement & grading chart…',
  'Extracting trims, buttons (Ligne) & packing notes…',
  'Locking Zod v4 schema with zero AI arithmetic…',
];

const SCAN_TELEMETRY = [
  '240 GSM · COMBED PIQUÉ',
  'POM CHEST / LENGTH TABLE',
  '12-RULE GAP RADAR',
  'ZERO AI ARITHMETIC',
];

function formatElapsed(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}s`;
}

export function PipelineStepper({
  activeStep,
  elapsedSec,
  fileName,
  isPreview,
  onStopPreview,
}: {
  activeStep: PipelineStepIndex;
  elapsedSec: number;
  fileName?: string | null;
  isPreview?: boolean;
  onStopPreview?: () => void;
}) {
  const prefersReduced = useReducedMotion();
  const subIdx = Math.floor(elapsedSec / 3) % EXTRACTION_SUBCAPTIONS.length;
  const telemetryIdx = Math.floor(elapsedSec / 2) % SCAN_TELEMETRY.length;
  const progressPct =
    activeStep <= 1 ? 22 : activeStep === 2 ? 58 : activeStep === 3 ? 86 : 100;

  return (
    <div className="space-y-4">
      {/* Top File Telemetry Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-3.5 py-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="relative flex size-2 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#6366F1] opacity-75" />
            <span className="relative inline-flex size-2 rounded-full bg-[#4F46E5] dark:bg-[#818CF8]" />
          </span>
          <span className="truncate font-medium text-foreground">
            Scanning{' '}
            <span className="font-mono text-[#4F46E5] dark:text-[#A5B4FC]">
              {fileName ?? 'buyer-tech-pack.pdf'}
            </span>
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span className="font-mono text-[11px] font-semibold tabular-nums text-muted-foreground">
            {formatElapsed(elapsedSec)}
          </span>
          {isPreview && onStopPreview && (
            <button
              type="button"
              onClick={onStopPreview}
              className="rounded-md border border-border bg-card px-2 py-0.5 font-mono text-[10.5px] font-medium text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
            >
              Exit Preview
            </button>
          )}
        </div>
      </div>

      {/* Main Split: Animated Textile CAD Laser Scanner + 4-Stage Pipeline */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        {/* Left: Live Garment Blueprint PDF Scanner Viewport */}
        <div className="relative overflow-hidden rounded-xl border border-[#4F46E5]/30 bg-[#080C17] p-4 text-white md:col-span-5">
          {/* Subtle Loom Weave Backdrop */}
          <div
            aria-hidden="true"
            className="mf-weave-grid pointer-events-none absolute inset-0 opacity-60"
          />

          {/* Corner Optical CAD Reticles */}
          <span aria-hidden="true" className="pointer-events-none absolute top-2.5 left-2.5 h-3 w-3 border-t-2 border-l-2 border-[#6366F1]/75" />
          <span aria-hidden="true" className="pointer-events-none absolute top-2.5 right-2.5 h-3 w-3 border-t-2 border-r-2 border-[#22D3EE]/75" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-2.5 left-2.5 h-3 w-3 border-b-2 border-l-2 border-[#22D3EE]/75" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-2.5 right-2.5 h-3 w-3 border-b-2 border-r-2 border-[#6366F1]/75" />

          {/* Sweeping Laser Scan Beam (GPU-Composited Pure CSS) */}
          <div
            aria-hidden="true"
            className="mf-scan-beam pointer-events-none absolute inset-x-3 top-3 z-20"
          >
            <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#22D3EE] to-transparent shadow-[0_0_16px_2px_rgba(34,211,238,0.85)]" />
            <div className="h-10 w-full bg-gradient-to-b from-[#6366F1]/30 to-transparent" />
          </div>

          <div className="relative z-10 flex h-full flex-col justify-between gap-3">
            {/* Scanner Header */}
            <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.08em] text-[#94A3B8]">
              <span className="inline-flex items-center gap-1.5 text-[#A5B4FC]">
                <ScanLine className="size-3.5 text-[#22D3EE]" />
                OPTICAL TECH-PACK SCAN
              </span>
              <span className="tabular-nums text-[#22D3EE]">{progressPct}%</span>
            </div>

            {/* Garment Tech-Pack Blueprint Wireframe */}
            <div className="relative mx-auto flex h-32 w-full max-w-[210px] items-center justify-center">
              <svg
                viewBox="0 0 240 150"
                fill="none"
                className="h-full w-full"
                aria-hidden="true"
              >
                {/* Document Sheet Frame */}
                <rect
                  x="14"
                  y="8"
                  width="212"
                  height="134"
                  rx="8"
                  fill="rgba(15,23,42,0.72)"
                  stroke="rgba(129,140,248,0.32)"
                  strokeWidth="1"
                />
                {/* Miniature Garment Blueprint Left */}
                <path
                  d="M62 28 L48 33 L28 56 L40 70 L50 61 L50 122 L106 122 L106 61 L116 70 L128 56 L108 33 L94 28"
                  stroke="#A5B4FC"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M62 28 Q78 36 94 28 M73 43 L73 74 L83 74 L83 43"
                  stroke="#22D3EE"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
                {/* POM Measurement Crosshairs */}
                <line
                  x1="50"
                  y1="88"
                  x2="106"
                  y2="88"
                  stroke="#F59E0B"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
                <circle cx="50" cy="88" r="2.2" fill="#F59E0B" />
                <circle cx="106" cy="88" r="2.2" fill="#F59E0B" />

                {/* Extracted POM Spec Table Lines Right */}
                <rect x="138" y="28" width="72" height="10" rx="2" fill="rgba(99,102,241,0.28)" />
                <rect x="138" y="45" width="58" height="6" rx="2" fill="rgba(148,163,184,0.35)" />
                <rect x="138" y="57" width="68" height="6" rx="2" fill="rgba(34,211,238,0.3)" />
                <rect x="138" y="69" width="52" height="6" rx="2" fill="rgba(148,163,184,0.3)" />
                <rect x="138" y="81" width="64" height="6" rx="2" fill="rgba(16,185,129,0.35)" />
                <rect x="138" y="97" width="72" height="22" rx="4" fill="rgba(99,102,241,0.16)" stroke="rgba(129,140,248,0.35)" strokeWidth="0.9" />
                <text x="174" y="111" textAnchor="middle" fill="#C7D2FE" className="font-mono text-[8px] font-semibold">
                  FOB LOCK
                </text>
              </svg>
            </div>

            {/* Live Cycling Telemetry Pill */}
            <div className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 font-mono text-[10px]">
              <span className="inline-flex items-center gap-1.5 truncate text-[#E2E8F0]">
                <Sparkles className="size-3 shrink-0 text-[#22D3EE]" />
                {SCAN_TELEMETRY[telemetryIdx]}
              </span>
              <span className="shrink-0 text-[#10B981]">LIVE</span>
            </div>
          </div>
        </div>

        {/* Right: 4-Stage Deterministic Pipeline */}
        <div className="flex flex-col justify-between gap-3 md:col-span-7">
          {/* Sleek Continuous Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between font-mono text-[10.5px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Cpu className="size-3.5 text-[#4F46E5] dark:text-[#818CF8]" />
                STAGE {Math.min(activeStep, 4)} OF 4
              </span>
              <span className="tabular-nums font-semibold text-foreground">
                {progressPct}%
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <motion.div
                initial={false}
                animate={{ width: `${progressPct}%` }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="h-full rounded-full bg-gradient-to-r from-[#4F46E5] via-[#22D3EE] to-[#10B981]"
              />
            </div>
          </div>

          <ol className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {STEPS.map((step, idx) => {
              const stepNum = idx + 1;
              const isCompleted = activeStep > stepNum;
              const isActive = activeStep === stepNum;

              const subtitle =
                isActive && stepNum === 2
                  ? EXTRACTION_SUBCAPTIONS[subIdx]
                  : step.defaultSub;

              return (
                <li
                  key={step.title}
                  className={cn(
                    'relative flex flex-col gap-1.5 rounded-lg border p-3 transition-all',
                    isActive &&
                      'border-[#4F46E5]/45 bg-[#4F46E5]/[0.07] dark:border-[#6366F1]/50 dark:bg-[#6366F1]/14',
                    isCompleted &&
                      'border-[#10B981]/35 bg-[#10B981]/[0.07]',
                    !isActive &&
                      !isCompleted &&
                      'border-border bg-muted/25 opacity-75',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="relative flex size-6 items-center justify-center">
                      {isActive && !prefersReduced && (
                        <motion.span
                          aria-hidden="true"
                          className="absolute inset-0 rounded-full border-2 border-[#6366F1]"
                          animate={{ scale: [1, 1.45], opacity: [0.65, 0] }}
                          transition={{
                            duration: 1.4,
                            repeat: Infinity,
                            ease: 'easeOut',
                          }}
                        />
                      )}
                      {isCompleted ? (
                        <span className="flex size-6 items-center justify-center rounded-full bg-[#10B981] text-white">
                          <Check className="size-3.5 stroke-[2.5]" />
                        </span>
                      ) : isActive ? (
                        <span className="flex size-6 items-center justify-center rounded-full bg-[#4F46E5] text-white dark:bg-[#6366F1]">
                          <Loader2 className="size-3.5 animate-spin" />
                        </span>
                      ) : (
                        <span className="flex size-6 items-center justify-center rounded-full border border-border bg-card font-mono text-[10.5px] font-semibold text-muted-foreground">
                          {stepNum}
                        </span>
                      )}
                    </div>

                    <span className="font-mono text-[9.5px] font-semibold tracking-[0.08em] text-muted-foreground">
                      {step.tag}
                    </span>
                  </div>

                  <div className="min-w-0">
                    <p
                      className={cn(
                        'text-xs font-semibold',
                        isActive
                          ? 'text-[#4F46E5] dark:text-[#A5B4FC]'
                          : isCompleted
                            ? 'text-[#059669] dark:text-[#6EE7B7]'
                            : 'text-muted-foreground',
                      )}
                    >
                      {step.title}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-4 text-muted-foreground">
                      {subtitle}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </div>
  );
}
