'use client';

import * as React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const prefersReduced = useReducedMotion();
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
          className="relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-card text-muted-foreground shadow-2xs transition-all hover:border-[#4F46E5]/40 hover:text-foreground dark:hover:border-[#6366F1]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25 cursor-pointer"
        >
          {!mounted ? (
            <span className="size-4" aria-hidden="true" />
          ) : (
            <AnimatePresence mode="wait" initial={false}>
              {isDark ? (
                <motion.span
                  key="sun"
                  initial={
                    prefersReduced
                      ? false
                      : { rotate: -90, scale: 0.5, opacity: 0 }
                  }
                  animate={{ rotate: 0, scale: 1, opacity: 1 }}
                  exit={
                    prefersReduced
                      ? { opacity: 0 }
                      : { rotate: 90, scale: 0.5, opacity: 0 }
                  }
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  className="flex items-center justify-center text-[#F59E0B]"
                >
                  <Sun className="size-4 stroke-[1.9]" />
                </motion.span>
              ) : (
                <motion.span
                  key="moon"
                  initial={
                    prefersReduced
                      ? false
                      : { rotate: 90, scale: 0.5, opacity: 0 }
                  }
                  animate={{ rotate: 0, scale: 1, opacity: 1 }}
                  exit={
                    prefersReduced
                      ? { opacity: 0 }
                      : { rotate: -90, scale: 0.5, opacity: 0 }
                  }
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  className="flex items-center justify-center text-[#4F46E5]"
                >
                  <Moon className="size-4 stroke-[1.9]" />
                </motion.span>
              )}
            </AnimatePresence>
          )}
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom">
        {isDark ? 'Switch to Light Mode' : 'Switch to Obsidian Dark Mode'}
      </TooltipContent>
    </Tooltip>
  );
}
