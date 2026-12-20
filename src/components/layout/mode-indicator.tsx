'use client';

import * as React from 'react';
import { CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import { useCapabilities } from '@/components/providers/capabilities-provider';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useDispatchMode } from '@/hooks/use-dispatch-mode';
import { cn } from '@/lib/utils';

export function ModeIndicator({ className }: { className?: string }) {
  const { mode, setMode, liveAvailable } = useDispatchMode();
  const capabilities = useCapabilities();
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [popoverOpen, setPopoverOpen] = React.useState(false);

  const isSimulation = mode === 'simulation';

  const handleSelectLive = () => {
    if (mode === 'live') return;
    if (!liveAvailable) {
      setPopoverOpen(true);
      return;
    }
    setConfirmOpen(true);
  };

  return (
    <>
      <div
        role="group"
        aria-label="Dispatch mode switch"
        className={cn(
          'inline-flex h-8 items-center rounded-full border border-[#E2E8F0] bg-[#F1F5F9] p-0.5 text-xs font-medium select-none',
          className,
        )}
      >
        <button
          type="button"
          onClick={() => setMode('simulation')}
          aria-pressed={isSimulation}
          className={cn(
            'inline-flex h-full items-center gap-1.5 rounded-full px-2.5 transition-colors cursor-pointer whitespace-nowrap',
            isSimulation
              ? 'border border-[#FDE68A] bg-[#FFFBEB] text-[#92400E] shadow-2xs'
              : 'border border-transparent text-[#64748B] hover:text-[#0F172A]',
          )}
        >
          <span
            className={cn(
              'size-1.5 rounded-full',
              isSimulation ? 'bg-[#D97706]' : 'bg-[#94A3B8]',
            )}
          />
          Simulation
        </button>

        {liveAvailable ? (
          <button
            type="button"
            onClick={handleSelectLive}
            aria-pressed={!isSimulation}
            className={cn(
              'inline-flex h-full items-center gap-1.5 rounded-full px-2.5 transition-colors cursor-pointer whitespace-nowrap',
              !isSimulation
                ? 'border border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46] shadow-2xs'
                : 'border border-transparent text-[#64748B] hover:text-[#0F172A]',
            )}
          >
            <span
              className={cn(
                'size-1.5 rounded-full',
                !isSimulation
                  ? 'bg-[#059669] animate-pulse'
                  : 'bg-[#94A3B8]',
              )}
            />
            Live
          </button>
        ) : (
          <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-pressed={false}
                className="inline-flex h-full items-center gap-1.5 rounded-full border border-transparent px-2.5 text-[#94A3B8] transition-colors hover:text-[#64748B] cursor-pointer whitespace-nowrap"
              >
                <span className="size-1.5 rounded-full bg-[#CBD5E1]" />
                Live
              </button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-72 p-3.5">
              <div className="flex items-start gap-2.5">
                <Info className="mt-0.5 size-4 shrink-0 text-[#D97706]" />
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#0F172A]">
                    Live dispatch disabled
                  </p>
                  <p className="text-xs leading-relaxed text-[#64748B]">
                    Add Gmail SMTP or Meta WhatsApp credentials in{' '}
                    <code className="rounded bg-[#F1F5F9] px-1 py-0.5 font-mono text-[11px] text-[#0F172A]">
                      .env.local
                    </code>{' '}
                    to transmit real messages. Simulation Mode records full audit logs safely.
                  </p>
                </div>
              </div>
            </PopoverContent>
          </Popover>
        )}
      </div>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <ShieldAlert className="size-5 text-[#D97706]" />
              Switch to Live Dispatch Mode?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Live Mode transmits real department work orders and buyer emails when you click &ldquo;Approve &amp; Dispatch All&rdquo;. Review your configured providers below:
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-medium text-[#334155]">Gmail SMTP</span>
              <span
                className={cn(
                  'inline-flex items-center gap-1 font-mono font-medium',
                  capabilities.smtp ? 'text-[#059669]' : 'text-[#64748B]',
                )}
              >
                {capabilities.smtp && <CheckCircle2 className="size-3.5" />}
                {capabilities.smtp ? 'Configured' : 'Not configured'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-medium text-[#334155]">
                WhatsApp Cloud API
              </span>
              <span
                className={cn(
                  'inline-flex items-center gap-1 font-mono font-medium',
                  capabilities.whatsapp ? 'text-[#059669]' : 'text-[#64748B]',
                )}
              >
                {capabilities.whatsapp && <CheckCircle2 className="size-3.5" />}
                {capabilities.whatsapp
                  ? 'Configured'
                  : 'Not configured (will fail if enabled)'}
              </span>
            </div>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel>Stay in Simulation</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setMode('live');
                setConfirmOpen(false);
              }}
            >
              Enable Live Mode
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
