'use client';

import * as React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

export interface KpiCardProps {
  label: string;
  value: string;
  caption: string;
  icon: React.ReactNode;
  valueClassName?: string;
  badge?: React.ReactNode;
  index?: number;
}

export function KpiCard({
  label,
  value,
  caption,
  icon,
  valueClassName,
  badge,
  index = 0,
}: KpiCardProps) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.32,
        delay: index * 0.055,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="mf-card-interactive flex min-h-[108px] flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-white/[0.08] dark:bg-[#0C101A]/95 dark:backdrop-blur-md"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
          {label}
        </span>
        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] dark:border-white/10 dark:bg-white/[0.04]">
          {icon}
        </span>
      </div>

      <div className="mt-2 flex items-baseline justify-between gap-2">
        <span
          className={cn(
            'font-mono text-[28px] font-semibold leading-8 tracking-[-0.02em] tabular-nums text-[#0F172A]',
            valueClassName,
          )}
        >
          {value}
        </span>
        {badge}
      </div>

      <p className="mt-1.5 text-xs text-[#64748B] truncate">{caption}</p>
    </motion.div>
  );
}
