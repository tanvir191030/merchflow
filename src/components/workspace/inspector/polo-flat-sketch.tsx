import * as React from 'react';
import { cn } from '@/lib/utils';

export function PoloFlatSketch({
  styleNo = 'NW-PL-2611',
  baseSize = 'L',
  bodyLength = 74,
  halfChest = 56,
  sleeveLength = 24,
  shoulderWidth = 47,
  className,
}: {
  styleNo?: string;
  baseSize?: string;
  bodyLength?: number | null;
  halfChest?: number | null;
  sleeveLength?: number | null;
  shoulderWidth?: number | null;
  className?: string;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 720 368"
      fill="none"
      role="img"
      aria-label={`Technical flat sketch front and back views for ${styleNo}`}
      className={cn('w-full h-auto select-none', className)}
    >
      <rect width="720" height="368" rx="8" fill="var(--sketch-surface)" />
      <line
        x1="360"
        y1="16"
        x2="360"
        y2="344"
        stroke="var(--border)"
        strokeWidth="1"
        strokeDasharray="4 4"
      />

      <text
        x="180"
        y="24"
        textAnchor="middle"
        fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
        fontSize="10.5"
        fontWeight="600"
        fill="var(--sketch-muted)"
        letterSpacing="0.08em"
      >
        FRONT VIEW · {styleNo}
      </text>
      <text
        x="540"
        y="24"
        textAnchor="middle"
        fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
        fontSize="10.5"
        fontWeight="600"
        fill="var(--sketch-muted)"
        letterSpacing="0.08em"
      >
        BACK VIEW · BASE SIZE {baseSize}
      </text>

      {/* FRONT VIEW */}
      <g transform="translate(30, 38)">
        <path
          d="M116 20 L86 28 L34 86 L62 124 L86 102 L86 276 L214 276 L214 102 L238 124 L266 86 L214 28 L184 20"
          fill="var(--sketch-garment)"
          stroke="var(--sketch-ink)"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M34 86 L62 124 L70 116 L43 79 Z"
          fill="var(--sketch-rib)"
          stroke="var(--sketch-ink)"
          strokeWidth="1.25"
        />
        <path
          d="M266 86 L238 124 L230 116 L257 79 Z"
          fill="var(--sketch-rib)"
          stroke="var(--sketch-ink)"
          strokeWidth="1.25"
        />

        <path d="M86 28 Q94 68 86 102" stroke="var(--sketch-ink)" strokeWidth="1.15" />
        <path d="M214 28 Q206 68 214 102" stroke="var(--sketch-ink)" strokeWidth="1.15" />

        {/* Flat-knit 1x1 rib collar */}
        <path
          d="M116 20 Q150 32 184 20 L176 42 L150 48 L124 42 Z"
          fill="var(--sketch-rib)"
          stroke="var(--sketch-ink)"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M116 20 L102 40 L132 54 L150 48 L168 54 L198 40 L184 20"
          fill="var(--sketch-surface)"
          stroke="var(--sketch-ink)"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M122 22 Q150 30 178 22"
          stroke="var(--sketch-muted)"
          strokeWidth="1"
          strokeDasharray="2 2"
        />

        {/* 2-button box placket */}
        <rect
          x="142"
          y="48"
          width="16"
          height="68"
          fill="var(--sketch-surface)"
          stroke="var(--sketch-ink)"
          strokeWidth="1.25"
        />
        <line
          x1="150"
          y1="48"
          x2="150"
          y2="116"
          stroke="var(--sketch-muted)"
          strokeWidth="0.9"
          strokeDasharray="2 2"
        />
        <line
          x1="142"
          y1="108"
          x2="158"
          y2="108"
          stroke="var(--sketch-ink)"
          strokeWidth="1"
        />
        {[68, 92].map((cy) => (
          <g key={cy}>
            <circle
              cx="150"
              cy={cy}
              r="3.4"
              fill="var(--sketch-surface)"
              stroke="var(--sketch-ink)"
              strokeWidth="1.15"
            />
            <circle cx="149" cy={cy - 1} r="0.6" fill="var(--sketch-ink)" />
            <circle cx="151" cy={cy - 1} r="0.6" fill="var(--sketch-ink)" />
            <circle cx="149" cy={cy + 1} r="0.6" fill="var(--sketch-ink)" />
            <circle cx="151" cy={cy + 1} r="0.6" fill="var(--sketch-ink)" />
          </g>
        ))}

        {/* Left-chest compass embroidery callout */}
        <g transform="translate(184, 88)">
          <circle
            cx="0"
            cy="0"
            r="9"
            fill="var(--sketch-accent-soft)"
            stroke="var(--sketch-accent)"
            strokeWidth="1.2"
          />
          <path d="M0 -6 L2.2 0 L0 6 L-2.2 0 Z" fill="var(--sketch-accent)" />
          <path
            d="M-6 0 L0 -2 L6 0 L0 2 Z"
            fill="var(--sketch-accent)"
            opacity="0.55"
          />
        </g>

        {/* Reinforced side vents */}
        <rect
          x="86"
          y="254"
          width="6"
          height="22"
          fill="var(--sketch-accent-soft)"
          stroke="var(--sketch-accent)"
          strokeWidth="0.9"
        />
        <rect
          x="208"
          y="254"
          width="6"
          height="22"
          fill="var(--sketch-accent-soft)"
          stroke="var(--sketch-accent)"
          strokeWidth="0.9"
        />

        {/* Double-needle bottom hem */}
        <line
          x1="86"
          y1="268"
          x2="214"
          y2="268"
          stroke="var(--sketch-muted)"
          strokeWidth="1"
          strokeDasharray="3 2"
        />
        <line
          x1="86"
          y1="271"
          x2="214"
          y2="271"
          stroke="var(--sketch-muted)"
          strokeWidth="1"
          strokeDasharray="3 2"
        />

        {/* Dimension A: Body Length */}
        <line
          x1="286"
          y1="20"
          x2="286"
          y2="276"
          stroke="var(--sketch-accent)"
          strokeWidth="1.1"
        />
        <line
          x1="281"
          y1="20"
          x2="291"
          y2="20"
          stroke="var(--sketch-accent)"
          strokeWidth="1.1"
        />
        <line
          x1="281"
          y1="276"
          x2="291"
          y2="276"
          stroke="var(--sketch-accent)"
          strokeWidth="1.1"
        />
        <rect
          x="261"
          y="138"
          width="50"
          height="18"
          rx="4"
          fill="var(--sketch-accent-soft)"
          stroke="var(--sketch-accent-border)"
          strokeWidth="1"
        />
        <text
          x="286"
          y="150"
          textAnchor="middle"
          fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
          fontSize="10"
          fontWeight="600"
          fill="var(--sketch-accent)"
        >
          A {bodyLength ?? '—'}cm
        </text>

        {/* Dimension B: 1/2 Chest */}
        <line
          x1="86"
          y1="142"
          x2="214"
          y2="142"
          stroke="var(--sketch-accent)"
          strokeWidth="1.1"
          strokeDasharray="3 2"
        />
        <rect
          x="121"
          y="133"
          width="58"
          height="18"
          rx="4"
          fill="var(--sketch-accent-soft)"
          stroke="var(--sketch-accent-border)"
          strokeWidth="1"
        />
        <text
          x="150"
          y="145"
          textAnchor="middle"
          fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
          fontSize="10"
          fontWeight="600"
          fill="var(--sketch-accent)"
        >
          B {halfChest ?? '—'}cm
        </text>

        {/* Dimension E: Sleeve Length */}
        <line
          x1="76"
          y1="18"
          x2="24"
          y2="78"
          stroke="var(--sketch-ink)"
          strokeWidth="1"
          strokeDasharray="2 2"
        />
        <rect
          x="4"
          y="34"
          width="50"
          height="17"
          rx="4"
          fill="var(--sketch-garment)"
          stroke="var(--border)"
          strokeWidth="1"
        />
        <text
          x="29"
          y="46"
          textAnchor="middle"
          fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
          fontSize="9.5"
          fontWeight="600"
          fill="var(--sketch-ink)"
        >
          E {sleeveLength ?? '—'}cm
        </text>
      </g>

      {/* BACK VIEW */}
      <g transform="translate(390, 38)">
        <path
          d="M116 20 L86 28 L34 86 L62 124 L86 102 L86 282 L214 282 L214 102 L238 124 L266 86 L214 28 L184 20"
          fill="var(--sketch-garment)"
          stroke="var(--sketch-ink)"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M34 86 L62 124 L70 116 L43 79 Z"
          fill="var(--sketch-rib)"
          stroke="var(--sketch-ink)"
          strokeWidth="1.25"
        />
        <path
          d="M266 86 L238 124 L230 116 L257 79 Z"
          fill="var(--sketch-rib)"
          stroke="var(--sketch-ink)"
          strokeWidth="1.25"
        />
        <path d="M86 28 Q94 68 86 102" stroke="var(--sketch-ink)" strokeWidth="1.15" />
        <path d="M214 28 Q206 68 214 102" stroke="var(--sketch-ink)" strokeWidth="1.15" />
        <path
          d="M116 20 Q150 26 184 20 L188 38 Q150 44 112 38 Z"
          fill="var(--sketch-rib)"
          stroke="var(--sketch-ink)"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M118 38 Q150 64 182 38"
          stroke="var(--sketch-muted)"
          strokeWidth="1.1"
          strokeDasharray="3 2"
        />
        <line
          x1="86"
          y1="274"
          x2="214"
          y2="274"
          stroke="var(--sketch-muted)"
          strokeWidth="1"
          strokeDasharray="3 2"
        />
        <line
          x1="86"
          y1="277"
          x2="214"
          y2="277"
          stroke="var(--sketch-muted)"
          strokeWidth="1"
          strokeDasharray="3 2"
        />

        {/* Dimension D: Shoulder */}
        <line
          x1="86"
          y1="10"
          x2="214"
          y2="10"
          stroke="var(--sketch-muted)"
          strokeWidth="1.1"
        />
        <line
          x1="86"
          y1="6"
          x2="86"
          y2="14"
          stroke="var(--sketch-muted)"
          strokeWidth="1.1"
        />
        <line
          x1="214"
          y1="6"
          x2="214"
          y2="14"
          stroke="var(--sketch-muted)"
          strokeWidth="1.1"
        />
        <rect
          x="122"
          y="1"
          width="56"
          height="17"
          rx="4"
          fill="var(--sketch-garment)"
          stroke="var(--border)"
          strokeWidth="1"
        />
        <text
          x="150"
          y="13"
          textAnchor="middle"
          fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
          fontSize="9.5"
          fontWeight="600"
          fill="var(--sketch-ink)"
        >
          D {shoulderWidth ?? '—'}cm
        </text>
      </g>

      <text
        x="18"
        y="356"
        fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
        fontSize="9.5"
        fill="var(--sketch-muted)"
      >
        MAIN: 240 GSM PIQUE · RIB: 260 GSM 1x1 · EMBROIDERY: LEFT CHEST COMPASS (6,000 STITCHES)
      </text>
    </svg>
  );
}
