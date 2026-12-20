'use client';

import * as React from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';
import { cn } from '@/lib/utils';

export interface AnimatedNumberProps {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  className?: string;
  showDelta?: boolean;
  deltaUnit?: string;
}

function formatNumber(n: number, decimals: number): string {
  if (!Number.isFinite(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(n);
}

export function AnimatedNumber({
  value,
  prefix = '',
  suffix = '',
  decimals = 2,
  className,
  showDelta = false,
  deltaUnit = '',
}: AnimatedNumberProps) {
  const prefersReduced = useReducedMotion();
  const spring = useSpring(value, {
    stiffness: 260,
    damping: 28,
    mass: 0.6,
  });

  const display = useTransform(spring, (latest) =>
    `${prefix}${formatNumber(latest, decimals)}${suffix}`,
  );

  const prevRef = React.useRef<number>(value);
  const [delta, setDelta] = React.useState<number | null>(null);

  React.useEffect(() => {
    if (prefersReduced) {
      spring.jump(value);
    } else {
      spring.set(value);
    }

    if (showDelta && Math.abs(value - prevRef.current) > 1e-6) {
      const diff = value - prevRef.current;
      prevRef.current = value;
      setDelta(diff);
      const timer = setTimeout(() => setDelta(null), 1800);
      return () => clearTimeout(timer);
    }
    prevRef.current = value;
    return undefined;
  }, [value, prefersReduced, showDelta, spring]);

  return (
    <span className="inline-flex items-baseline gap-2">
      {prefersReduced ? (
        <span className={cn('font-mono tabular-nums', className)}>
          {prefix}
          {formatNumber(value, decimals)}
          {suffix}
        </span>
      ) : (
        <motion.span className={cn('font-mono tabular-nums', className)}>
          {display}
        </motion.span>
      )}

      <AnimatePresence>
        {showDelta && delta !== null && (
          <motion.span
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className={cn(
              'rounded-md border px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums',
              delta < 0
                ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
                : 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]',
            )}
          >
            {delta > 0 ? '+' : '−'}
            {prefix}
            {formatNumber(Math.abs(delta), decimals)}
            {deltaUnit}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}
