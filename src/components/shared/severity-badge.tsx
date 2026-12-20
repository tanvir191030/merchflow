import { AlertCircle, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Severity } from '@/types/common';

export interface SeverityBadgeProps {
  severity: Severity | 'resolved';
  label?: string;
  className?: string;
}

export function SeverityBadge({ severity, label, className }: SeverityBadgeProps) {
  if (severity === 'resolved') {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-semibold tracking-[0.02em] text-[#065F46]',
          className,
        )}
      >
        <CheckCircle2 className="size-3 text-[#059669]" />
        {label ?? 'OVERRIDDEN'}
      </span>
    );
  }

  if (severity === 'critical') {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1 rounded-full border border-[#FECDD3] bg-[#FFF1F2] px-2 py-0.5 text-[11px] font-semibold tracking-[0.02em] text-[#9F1239]',
          className,
        )}
      >
        <AlertCircle className="size-3 text-[#E11D48]" />
        {label ?? 'CRITICAL'}
      </span>
    );
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2 py-0.5 text-[11px] font-semibold tracking-[0.02em] text-[#92400E]',
        className,
      )}
    >
      <AlertTriangle className="size-3 text-[#D97706]" />
      {label ?? 'WARNING'}
    </span>
  );
}
