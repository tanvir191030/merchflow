'use client';

import { useTheme } from 'next-themes';
import { Toaster as Sonner, type ToasterProps } from 'sonner';

function Toaster({ ...props }: ToasterProps) {
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme === 'dark' ? 'dark' : 'light';

  return (
    <Sonner
      theme={theme}
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            'group toast bg-card text-foreground border border-border rounded-xl shadow-[0_16px_40px_-12px_rgba(15,23,42,0.22)] font-sans text-[13px]',
          description: 'text-muted-foreground text-xs',
          actionButton:
            'bg-primary text-primary-foreground rounded-lg text-xs font-medium',
          cancelButton:
            'bg-muted text-muted-foreground rounded-lg text-xs font-medium',
          error: 'border-[#FECDD3] dark:border-[#F43F5E]/40 bg-card text-foreground',
          success: 'border-[#A7F3D0] dark:border-[#10B981]/40 bg-card text-foreground',
          warning: 'border-[#FDE68A] dark:border-[#F59E0B]/40 bg-card text-foreground',
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
