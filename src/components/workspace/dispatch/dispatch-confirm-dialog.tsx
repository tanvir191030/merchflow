'use client';

import { AlertTriangle, Send, ShieldCheck } from 'lucide-react';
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
import type { DispatchMode } from '@/types/common';
import type { DepartmentPayload } from '@/types/department';

export function DispatchConfirmDialog({
  open,
  onOpenChange,
  mode,
  approvedPayloads,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: DispatchMode;
  approvedPayloads: DepartmentPayload[];
  onConfirm: () => void;
}) {
  const emailCount = approvedPayloads.reduce(
    (s, p) => s + (p.channels.email ? p.recipients.email.length : 0),
    0,
  );
  const waCount = approvedPayloads.reduce(
    (s, p) => s + (p.channels.whatsapp ? p.recipients.whatsapp.length : 0),
    0,
  );

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            {mode === 'live' ? (
              <AlertTriangle className="size-5 text-[#D97706]" />
            ) : (
              <ShieldCheck className="size-5 text-[#4F46E5]" />
            )}
            Confirm Multi-Department Dispatch ({approvedPayloads.length})
          </AlertDialogTitle>
          <AlertDialogDescription>
            Review the dispatch batch summary before transmitting work orders.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div
          className={`rounded-lg border p-3 text-xs font-medium ${
            mode === 'live'
              ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]'
              : 'border-[#C7D2FE] bg-[#EEF2FF] text-[#4F46E5]'
          }`}
        >
          {mode === 'live'
            ? 'LIVE MODE — Real emails and WhatsApp messages will be transmitted immediately to the listed recipients.'
            : 'SIMULATION MODE — No external messages will leave the system; full audit logs will be recorded in the timeline.'}
        </div>

        <div className="space-y-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs">
          <div className="flex items-center justify-between font-mono">
            <span className="text-[#64748B]">Approved Departments</span>
            <strong className="text-[#0F172A]">{approvedPayloads.length}</strong>
          </div>
          <div className="flex items-center justify-between font-mono">
            <span className="text-[#64748B]">Total Email Sends</span>
            <strong className="text-[#0F172A]">{emailCount}</strong>
          </div>
          <div className="flex items-center justify-between font-mono">
            <span className="text-[#64748B]">Total WhatsApp Sends</span>
            <strong className="text-[#0F172A]">{waCount}</strong>
          </div>
          <div className="border-t border-[#E2E8F0] pt-2">
            <ul className="space-y-1 text-[#334155]">
              {approvedPayloads.map((p) => (
                <li
                  key={p.department}
                  className="flex items-center justify-between"
                >
                  <span className="font-medium">{p.title}</span>
                  <span className="font-mono text-[11px] text-[#64748B]">
                    {[
                      p.channels.email ? `${p.recipients.email.length} Email` : null,
                      p.channels.whatsapp ? `${p.recipients.whatsapp.length} WA` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              onOpenChange(false);
              onConfirm();
            }}
          >
            <Send className="size-3.5" />
            Confirm &amp; Dispatch Now
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
