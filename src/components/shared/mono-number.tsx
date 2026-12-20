import * as React from 'react';
import { cn } from '@/lib/utils';

export interface MonoNumberProps extends React.HTMLAttributes<HTMLSpanElement> {
  children: React.ReactNode;
}

export function MonoNumber({ className, children, ...props }: MonoNumberProps) {
  return (
    <span
      className={cn('font-mono tabular-nums', className)}
      {...props}
    >
      {children}
    </span>
  );
}
