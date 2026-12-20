import * as React from 'react';
import { cn } from '@/lib/utils';

export function Kbd({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLElement>) {
  return (
    <kbd
      className={cn(
        'inline-flex h-5 min-w-5 items-center justify-center rounded border border-[#E2E8F0] bg-[#F8FAFC] px-1 font-mono text-[10.5px] font-medium text-[#64748B]',
        className,
      )}
      {...props}
    >
      {children}
    </kbd>
  );
}
