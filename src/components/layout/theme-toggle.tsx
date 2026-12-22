'use client';

import * as React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && resolvedTheme === 'dark';

  const handleToggle = () => {
    setTheme(isDark ? 'light' : 'dark');
  };

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={handleToggle}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-card text-muted-foreground shadow-2xs transition-colors hover:border-[#4F46E5]/40 hover:text-foreground dark:hover:border-[#6366F1]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25 cursor-pointer"
        >
          {!mounted ? (
            <span className="size-4" aria-hidden="true" />
          ) : isDark ? (
            <Sun className="size-4 stroke-[1.9] text-[#F59E0B] transition-transform duration-200 rotate-0" />
          ) : (
            <Moon className="size-4 stroke-[1.9] text-[#4F46E5] transition-transform duration-200 rotate-0" />
          )}
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom">
        {isDark ? 'Switch to Light Mode' : 'Switch to Obsidian Dark Mode'}
      </TooltipContent>
    </Tooltip>
  );
}
