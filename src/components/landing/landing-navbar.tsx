'use client';

import * as React from 'react';
import Link from 'next/link';
import { ChevronsRight, Menu, Play, X } from 'lucide-react';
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
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex h-15 sm:h-16 max-w-[1280px] items-center justify-between gap-2.5 border-x border-border px-3.5 sm:px-6 lg:px-8">
        {/* Brand Monogram */}
        <Link href="/" className="group flex items-center min-w-0">
          <BrandLogo size="md" />
        </Link>

        {/* Center Anchor Links (Desktop) */}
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
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={replayIntro}
                aria-label="Play textile loom intro animation"
                className="hidden sm:flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-all hover:border-[#4F46E5]/45 hover:text-[#4F46E5] dark:hover:border-[#6366F1]/50 dark:hover:text-[#A5B4FC] cursor-pointer"
              >
                <Play className="size-3.5 fill-current" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Play Textile Loom Intro</TooltipContent>
          </Tooltip>

          <ThemeToggle />

          <Link
            href="/dashboard"
            className="inline-flex h-8 sm:h-9 items-center gap-1 rounded-full border border-[#4F46E5]/35 bg-[#4F46E5] px-3 sm:px-4 font-mono text-[10.5px] sm:text-[11.5px] font-semibold tracking-[0.05em] text-white shadow-[0_8px_22px_-8px_rgba(79,70,229,0.65)] transition-all hover:-translate-y-0.5 hover:bg-[#4338CA] dark:bg-[#6366F1] dark:hover:bg-[#4F46E5]"
          >
            <span className="hidden sm:inline">OPEN</span>
            <span>COCKPIT</span>
            <ChevronsRight className="size-3.5" />
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="flex size-8 items-center justify-center rounded-lg border border-border bg-card text-foreground md:hidden cursor-pointer"
          >
            {mobileMenuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-border bg-background/95 px-4 py-3 backdrop-blur-xl md:hidden">
          <nav className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted/70"
              >
                {item.label}
              </Link>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                replayIntro();
              }}
              className="mt-1 flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2.5 text-left font-mono text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <Play className="size-3.5 fill-current text-[#6366F1]" />
              Play Textile Loom Intro
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
