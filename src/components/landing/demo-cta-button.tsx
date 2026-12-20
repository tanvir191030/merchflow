'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Loader2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { ApiClientError, apiFetch } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import type { DemoResponse } from '@/types/api';

export function DemoCtaButton({
  label = 'TRY DEMO TECH PACK',
  className,
  variant = 'solid',
}: {
  label?: string;
  className?: string;
  variant?: 'solid' | 'ghost';
}) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  const handleLaunch = async () => {
    if (loading) return;
    setLoading(true);
    try {
      const data = await apiFetch<DemoResponse>('/api/demo', {
        method: 'POST',
        body: JSON.stringify({}),
      });
      toast.success('Demo style NW-PL-2611 initialized — opening Style Workspace');
      router.push(`/styles/${data.styleId}`);
      router.refresh();
    } catch (err) {
      setLoading(false);
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to initialize demo tech pack',
      );
    }
  };

  return (
    <button
      type="button"
      onClick={handleLaunch}
      disabled={loading}
      className={cn(
        'inline-flex h-11 items-center justify-center gap-2 rounded-full px-6 font-mono text-[12px] font-semibold tracking-[0.06em] transition-all duration-200 cursor-pointer disabled:opacity-70',
        variant === 'solid'
          ? 'bg-[#0F172A] text-white shadow-[0_10px_28px_-10px_rgba(15,23,42,0.55)] hover:-translate-y-0.5 hover:bg-[#1E293B] dark:bg-white dark:text-[#05070C] dark:shadow-[0_10px_32px_-10px_rgba(255,255,255,0.35)] dark:hover:bg-[#E2E8F0]'
          : 'border border-[#CBD5E1] bg-white/80 text-[#0F172A] backdrop-blur-md hover:-translate-y-0.5 hover:border-[#4F46E5]/50 hover:text-[#4F46E5] dark:border-white/15 dark:bg-white/[0.04] dark:text-white dark:hover:border-[#818CF8]/60 dark:hover:bg-white/[0.08]',
        className,
      )}
    >
      {loading ? (
        <>
          <Loader2 className="size-3.5 animate-spin" />
          <span>INITIALIZING NW-PL-2611…</span>
        </>
      ) : (
        <>
          <Sparkles className="size-3.5 text-[#4F46E5] dark:text-[#6366F1]" />
          <span>{label}</span>
          <ArrowRight className="size-3.5" />
        </>
      )}
    </button>
  );
}
