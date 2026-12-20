import { cn } from '@/lib/utils';
import type { StyleStatus } from '@/types/common';

const STATUS_META: Record<
  StyleStatus,
  { label: string; classes: string; dot: string }
> = {
  draft: {
    label: 'Draft',
    classes: 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]',
    dot: 'bg-[#94A3B8]',
  },
  extracted: {
    label: 'Extracted',
    classes: 'border-[#E2E8F0] bg-[#F1F5F9] text-[#334155]',
    dot: 'bg-[#64748B]',
  },
  reviewed: {
    label: 'Reviewed',
    classes: 'border-[#C7D2FE] bg-[#EEF2FF] text-[#4F46E5]',
    dot: 'bg-[#4F46E5]',
  },
  dispatched: {
    label: 'Dispatched',
    classes: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]',
    dot: 'bg-[#059669]',
  },
  partially_dispatched: {
    label: 'Partial',
    classes: 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]',
    dot: 'bg-[#D97706]',
  },
  archived: {
    label: 'Archived',
    classes: 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]',
    dot: 'bg-[#CBD5E1]',
  },
};

export function StatusPill({
  status,
  className,
}: {
  status: StyleStatus;
  className?: string;
}) {
  const meta = STATUS_META[status] ?? STATUS_META.extracted;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        meta.classes,
        className,
      )}
    >
      <span className={cn('size-1.5 rounded-full', meta.dot)} />
      {meta.label}
    </span>
  );
}
