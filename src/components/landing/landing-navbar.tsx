'use client';

import Link from 'next/link';
import { ChevronsRight, Play } from 'lucide-react';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { useIntro } from '@/components/providers/intro-provider';
import { BrandLogo } from '@/components/shared/brand-logo';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

const NAV_LINKS = [
  { label: 'Pipeline', href: '#pipeline' },
  { label: 'Architecture', href: '#architecture' },
  { label: 'FOB Engine', href: '#costing' },
  { label: 'RMG Impact', href: '#impact' },
  { label: 'All Styles', href: '/styles' },
];

export function LandingNavbar() {
  const { replayIntro } = useIntro();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 border-x border-border px-4 sm:px-6 lg:px-8">
        {/* Brand Monogram */}
        <Link href="/" className="group flex items-center min-w-0">
          <BrandLogo size="md" />
        </Link>

        {/* Center Anchor Links */}
        <nav aria-label="Landing navigation" className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="rounded-full px-3.5 py-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={replayIntro}
                aria-label="Play textile loom intro animation"
                className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-all hover:border-[#4F46E5]/45 hover:text-[#4F46E5] dark:hover:border-[#6366F1]/50 dark:hover:text-[#A5B4FC] cursor-pointer"
              >
                <Play className="size-3.5 fill-current" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Play Textile Loom Intro</TooltipContent>
          </Tooltip>

          <ThemeToggle />

          <Link
            href="/dashboard"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#4F46E5]/35 bg-[#4F46E5] px-4 font-mono text-[11.5px] font-semibold tracking-[0.05em] text-white shadow-[0_8px_22px_-8px_rgba(79,70,229,0.65)] transition-all hover:-translate-y-0.5 hover:bg-[#4338CA] dark:bg-[#6366F1] dark:hover:bg-[#4F46E5]"
          >
            <span>OPEN COCKPIT</span>
            <ChevronsRight className="size-3.5" />
          </Link>
        </div>
      </div>
    </header>
  );
}
