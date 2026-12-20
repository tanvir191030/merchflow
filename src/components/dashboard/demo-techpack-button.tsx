'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Check, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { ApiClientError, apiFetch } from '@/lib/api-client';
import type { DemoResponse } from '@/types/api';

export function DemoTechpackButton({
  variant = 'card',
}: {
  variant?: 'card' | 'inline';
}) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  const handleLaunchDemo = async () => {
    if (loading) return;
    setLoading(true);
    try {
      const data = await apiFetch<DemoResponse>('/api/demo', {
        method: 'POST',
        body: JSON.stringify({}),
      });
      toast.success('Demo style NW-PL-2611 ready — opening Style Workspace');
      router.push(`/styles/${data.styleId}`);
      router.refresh();
    } catch (err) {
      setLoading(false);
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to initialize demo style',
      );
    }
  };

  if (variant === 'inline') {
    return (
      <Button
        type="button"
        onClick={handleLaunchDemo}
        disabled={loading}
        className="h-9 bg-[#4F46E5] px-4 text-[13px] font-medium text-white hover:bg-[#4338CA]"
      >
        {loading ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            Building workspace…
          </>
        ) : (
          <>
            Try Demo Knit Tech Pack
            <ArrowRight className="size-4" />
          </>
        )}
      </Button>
    );
  }

  return (
    <div className="mf-card-interactive relative flex h-full flex-col justify-between overflow-hidden rounded-xl border border-[#C7D2FE] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-[#6366F1]/35 dark:bg-[#0C101A]/95 dark:backdrop-blur-md">
      {/* Crisp solid 3px Royal Indigo top accent bar (no gradient) */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[3px] bg-[#4F46E5] dark:bg-[#6366F1] dark:shadow-[0_0_14px_rgba(99,102,241,0.65)]"
      />

      <div>
        <span className="inline-flex items-center rounded-md bg-[#EEF2FF] px-2 py-0.5 font-mono text-[10.5px] font-semibold tracking-[0.04em] text-[#4F46E5]">
          INSTANT DEMO · ZERO SETUP
        </span>

        <h2 className="mt-3 text-[15px] font-semibold leading-5 text-[#0F172A]">
          Men&apos;s Heavyweight Piqué Polo
        </h2>
        <p className="mt-1 font-mono text-xs text-[#64748B]">
          NW-PL-2611 · Nordwind Apparel GmbH · 6,000 pcs
        </p>

        <ul className="mt-4 space-y-2 text-[12.5px] leading-5 text-[#334155]">
          <li className="flex items-start gap-2">
            <Check className="mt-0.5 size-3.5 shrink-0 text-[#4F46E5]" />
            <span>240 GSM Combed Piqué + 260 GSM 1×1 Rib (Navy &amp; White)</span>
          </li>
          <li className="flex items-start gap-2">
            <Check className="mt-0.5 size-3.5 shrink-0 text-[#4F46E5]" />
            <span>3 intentional gaps: Shrinkage %, Button Ligne, Carton Ratio</span>
          </li>
          <li className="flex items-start gap-2">
            <Check className="mt-0.5 size-3.5 shrink-0 text-[#4F46E5]" />
            <span>
              Pre-verified FOB{' '}
              <span className="font-mono font-semibold tabular-nums text-[#0F172A]">
                $3.72/pc → $3.64/pc
              </span>{' '}
              after overrides
            </span>
          </li>
        </ul>
      </div>

      <Button
        type="button"
        onClick={handleLaunchDemo}
        disabled={loading}
        className="mt-5 h-10 w-full rounded-lg bg-[#4F46E5] text-[13.5px] font-medium text-white shadow-2xs hover:bg-[#4338CA]"
      >
        {loading ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            Building workspace…
          </>
        ) : (
          <>
            Try Demo Knit Tech Pack
            <ArrowRight className="size-4" />
          </>
        )}
      </Button>
    </div>
  );
}
