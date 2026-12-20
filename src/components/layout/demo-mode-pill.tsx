'use client';

import { useCapabilities } from '@/components/providers/capabilities-provider';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

export function DemoModePill() {
  const capabilities = useCapabilities();
  if (!capabilities.demoMode) return null;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          role="status"
          className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-1 text-xs font-medium text-[#92400E] cursor-default select-none whitespace-nowrap"
        >
          <span className="size-1.5 rounded-full bg-[#D97706]" />
          Local Demo · In-Memory
        </span>
      </TooltipTrigger>
      <TooltipContent side="bottom" align="end">
        Running without Supabase service-role credentials. Seeded with Bangladesh RMG rates &amp; contacts. Data resets when the Node server restarts.
      </TooltipContent>
    </Tooltip>
  );
}
