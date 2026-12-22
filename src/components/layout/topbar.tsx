'use client';

import { usePathname, useRouter } from 'next/navigation';
import { PanelLeft, Play, Plus } from 'lucide-react';
import { useIntro } from '@/components/providers/intro-provider';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useSidebar } from './app-sidebar';
import { Breadcrumbs } from './breadcrumbs';
import { DemoModePill } from './demo-mode-pill';
import { ModeIndicator } from './mode-indicator';
import { ThemeToggle } from './theme-toggle';

export function Topbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { toggleCollapsed, setMobileOpen } = useSidebar();
  const { replayIntro } = useIntro();

  const handleToggle = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setMobileOpen(true);
    } else {
      toggleCollapsed();
    }
  };

  const handleNewTechPack = () => {
    if (pathname === '/dashboard') {
      const el = document.getElementById('upload-dropzone');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.focus({ preventScroll: true });
      }
      return;
    }
    router.push('/dashboard?upload=1');
  };

  return (
    <header className="sticky top-0 z-30 flex h-14 w-full items-center justify-between gap-3 border-b border-[#E2E8F0] bg-white/90 px-4 backdrop-blur-md lg:px-6 dark:border-white/[0.08] dark:bg-[#0D1322]/85">
      {/* Left Cluster */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={handleToggle}
          aria-label="Toggle navigation sidebar"
          className="flex size-8 shrink-0 items-center justify-center rounded-lg text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]/25 cursor-pointer"
        >
          <PanelLeft className="size-4 stroke-[1.75]" />
        </button>
        <div aria-hidden="true" className="h-4 w-px shrink-0 bg-[#E2E8F0] dark:bg-white/10" />
        <Breadcrumbs />
      </div>

      {/* Right Cluster */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <div className="hidden sm:flex">
          <DemoModePill />
        </div>
        <div className="hidden md:flex">
          <ModeIndicator />
        </div>

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={replayIntro}
              aria-label="Replay textile entrance animation"
              className="hidden sm:flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground shadow-2xs transition-all hover:border-[#4F46E5]/40 hover:text-[#4F46E5] dark:hover:border-[#6366F1]/50 dark:hover:text-[#A5B4FC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25 cursor-pointer"
            >
              <Play className="size-3.5 fill-current" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            Replay Textile Intro (Viva Demo)
          </TooltipContent>
        </Tooltip>

        <ThemeToggle />

        <Button
          type="button"
          onClick={handleNewTechPack}
          className="h-8 sm:h-9 rounded-lg bg-[#4F46E5] px-2.5 sm:px-3.5 text-xs sm:text-[13px] font-medium text-white shadow-2xs hover:bg-[#4338CA] dark:bg-[#6366F1] dark:hover:bg-[#4F46E5]"
        >
          <Plus className="size-3.5 sm:size-4 stroke-[2]" />
          <span className="hidden sm:inline">New Tech Pack</span>
          <span className="sm:hidden">New</span>
        </Button>
      </div>
    </header>
  );
}
