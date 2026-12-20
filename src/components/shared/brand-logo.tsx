'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface BrandMarkProps {
  size?: number;
  className?: string;
}

/**
 * MerchFlow AI — Bespoke "Interwoven Loom-Flow M" Emblem
 * Combines draped warp-and-weft textile ribbons interlocked into a sculptural M
 * with an electric cyan/indigo silk thread & precision diamond AI glint.
 */
export function BrandMark({ size = 32, className }: BrandMarkProps) {
  const uid = React.useId().replace(/:/g, '');
  const bgId = `mf-bg-${uid}`;
  const rimId = `mf-rim-${uid}`;
  const silkLeftId = `mf-left-${uid}`;
  const silkRightId = `mf-right-${uid}`;
  const sparkId = `mf-spark-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn(
        'shrink-0 drop-shadow-[0_4px_12px_rgba(79,70,229,0.34)]',
        className,
      )}
    >
      <defs>
        {/* Deep Obsidian-Indigo Architectural Squircle */}
        <linearGradient id={bgId} x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#121735" />
          <stop offset="52%" stopColor="#272470" />
          <stop offset="100%" stopColor="#4338CA" />
        </linearGradient>

        {/* Metallic Hairline Specular Bezel */}
        <linearGradient id={rimId} x1="2" y1="2" x2="38" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A5B4FC" stopOpacity="0.65" />
          <stop offset="48%" stopColor="#6366F1" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#22D3EE" stopOpacity="0.7" />
        </linearGradient>

        {/* Primary Silver-White Draped Warp Ribbon */}
        <linearGradient id={silkLeftId} x1="9" y1="11" x2="23" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="68%" stopColor="#E0E7FF" />
          <stop offset="100%" stopColor="#A5B4FC" />
        </linearGradient>

        {/* Interlocked Cyan-to-Indigo Weft Flow Ribbon */}
        <linearGradient id={silkRightId} x1="18" y1="28" x2="31" y2="10" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6366F1" />
          <stop offset="45%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#22D3EE" />
        </linearGradient>

        {/* Precision Diamond Glint */}
        <linearGradient id={sparkId} x1="28" y1="6" x2="34" y2="12" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="100%" stopColor="#22D3EE" />
        </linearGradient>
      </defs>

      {/* Outer Squircle Body */}
      <rect x="1" y="1" width="38" height="38" rx="10.5" fill={`url(#${bgId})`} />

      {/* Subtle Internal Warp-Weft Micro-Grid */}
      <path
        d="M11 6V34M20 6V34M29 6V34M6 13H34M6 27H34"
        stroke="#A5B4FC"
        strokeOpacity="0.09"
        strokeWidth="0.75"
      />

      {/* Specular Inner Border */}
      <rect
        x="1.5"
        y="1.5"
        width="37"
        height="37"
        rx="10"
        stroke={`url(#${rimId})`}
        strokeWidth="1"
      />

      {/* Left-to-Center Sculptural Warp Ribbon (M Left Leg + Valley) */}
      <path
        d="M9.5 28.5V14.2C9.5 11.7 12.5 10.6 14.2 12.5L20 19.2L25.4 13"
        stroke={`url(#${silkLeftId})`}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Weave Interlace Cutout Shadow for True Over-Under Textile Depth */}
      <path
        d="M18.2 21.8L25.6 13.3C27.3 11.4 30.5 12.6 30.5 15.1V28.5"
        stroke="#1B1C4B"
        strokeWidth="5.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Interlocked Cyan-Silk Weft Flow Ribbon (Center Sweep + M Right Leg) */}
      <path
        d="M16.4 23.6L25.6 13.3C27.3 11.4 30.5 12.6 30.5 15.1V28.5"
        stroke={`url(#${silkRightId})`}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Fine Gold/Silver Tailoring Stitch Accent Along Base */}
      <path
        d="M14.5 28.5H17.2M20 28.5H22.7M25.3 28.5H26.4"
        stroke="#94A3B8"
        strokeOpacity="0.55"
        strokeWidth="1.2"
        strokeLinecap="round"
      />

      {/* Precision 4-Point AI Needle Spark at Upper-Right Terminal */}
      <path
        d="M31.2 6.8L32 8.8L34 9.6L32 10.4L31.2 12.4L30.4 10.4L28.4 9.6L30.4 8.8L31.2 6.8Z"
        fill={`url(#${sparkId})`}
      />
    </svg>
  );
}

export interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  showTagline?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: { mark: 28, title: 'text-[14px]', badge: 'text-[9.5px] px-1.5 py-0.5' },
  md: { mark: 32, title: 'text-[15px]', badge: 'text-[10px] px-1.5 py-0.5' },
  lg: { mark: 44, title: 'text-2xl sm:text-3xl', badge: 'text-xs px-2 py-0.5' },
} as const;

export function BrandLogo({
  size = 'md',
  showWordmark = true,
  showTagline = false,
  className,
}: BrandLogoProps) {
  const cfg = SIZE_MAP[size];

  return (
    <div className={cn('inline-flex items-center gap-2.5 min-w-0', className)}>
      <BrandMark
        size={cfg.mark}
        className="transition-transform duration-200 group-hover:scale-[1.04]"
      />
      {showWordmark && (
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className={cn(
                'truncate font-semibold tracking-[-0.03em] text-foreground',
                cfg.title,
              )}
            >
              Merch
              <span className="bg-gradient-to-r from-[#4F46E5] to-[#0EA5E9] bg-clip-text text-transparent dark:from-[#A5B4FC] dark:to-[#38BDF8]">
                Flow
              </span>
            </span>
            <span
              className={cn(
                'rounded-md border border-[#4F46E5]/30 bg-gradient-to-r from-[#4F46E5]/12 to-[#06B6D4]/12 font-mono font-semibold tracking-[0.05em] text-[#4F46E5] dark:border-[#818CF8]/35 dark:from-[#6366F1]/22 dark:to-[#22D3EE]/18 dark:text-[#C7D2FE]',
                cfg.badge,
              )}
            >
              AI
            </span>
          </div>
          {showTagline && (
            <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
              RMG Textile Engine
            </span>
          )}
        </div>
      )}
    </div>
  );
}
