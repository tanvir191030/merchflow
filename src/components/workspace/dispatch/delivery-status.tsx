import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  MinusCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { DeliveryState } from '@/types/department';

export function DeliveryStatus({
  state,
  className,
}: {
  state: DeliveryState;
  className?: string;
}) {
  switch (state) {
    case 'queued':
      return (
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] font-medium text-[#475569]',
            className,
          )}
        >
          <Clock className="size-3" />
          Queued
        </span>
      );
    case 'sending':
      return (
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-full border border-[#C7D2FE] bg-[#EEF2FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#4F46E5]',
            className,
          )}
        >
          <Loader2 className="size-3 animate-spin" />
          Sending…
        </span>
      );
    case 'sent':
      return (
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#065F46]',
            className,
          )}
        >
          <CheckCircle2 className="size-3 text-[#059669]" />
          Sent ✓
        </span>
      );
    case 'simulated':
      return (
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#065F46]',
            className,
          )}
        >
          <CheckCircle2 className="size-3 text-[#059669]" />
          Simulated ✓
        </span>
      );
    case 'failed':
      return (
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-full border border-[#FECDD3] bg-[#FFF1F2] px-2.5 py-0.5 text-[11px] font-semibold text-[#9F1239]',
            className,
          )}
        >
          <AlertCircle className="size-3 text-[#E11D48]" />
          Failed ✕
        </span>
      );
    case 'skipped':
      return (
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-medium text-[#64748B]',
            className,
          )}
        >
          <MinusCircle className="size-3" />
          Skipped
        </span>
      );
    default:
      return (
        <span
          className={cn(
            'inline-flex items-center rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-medium text-[#64748B]',
            className,
          )}
        >
          Ready
        </span>
      );
  }
}
