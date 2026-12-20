'use client';

import { format, isValid, parseISO } from 'date-fns';
import { AlertCircle, Check, Loader2 } from 'lucide-react';
import type { SaveState } from '@/hooks/use-style-workspace';

export function SaveIndicator({
  state,
  lastSavedAt,
  onRetry,
}: {
  state: SaveState;
  lastSavedAt: string;
  onRetry: () => void;
}) {
  if (state === 'saving') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-[#64748B]">
        <Loader2 className="size-3.5 animate-spin text-[#4F46E5]" />
        Saving changes…
      </span>
    );
  }

  if (state === 'error') {
    return (
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E11D48] hover:underline cursor-pointer"
      >
        <AlertCircle className="size-3.5" />
        Save failed · Retry
      </button>
    );
  }

  const parsed = parseISO(lastSavedAt);
  const timeLabel = isValid(parsed) ? format(parsed, 'HH:mm') : '';

  return (
    <span className="inline-flex items-center gap-1 text-xs text-[#64748B]">
      <Check className="size-3.5 text-[#059669]" />
      <span>Saved</span>
      {timeLabel && (
        <span className="font-mono text-[11px] tabular-nums text-[#94A3B8]">
          {timeLabel}
        </span>
      )}
    </span>
  );
}
