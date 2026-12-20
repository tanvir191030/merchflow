'use client';

import * as React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Droplets,
  Layers,
  MessageSquareWarning,
  PackageOpen,
  RotateCcw,
  Scissors,
  Send,
  Shirt,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import type {
  ChannelResult,
  DeliveryState,
  DepartmentPayload,
} from '@/types/department';
import { ChannelToggle } from './channel-toggle';
import { DeliveryStatus } from './delivery-status';
import { MessageEditor } from './message-editor';
import { RecipientChips } from './recipient-chips';

const DEPT_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Layers,
  PackageOpen,
  Scissors,
  Shirt,
  Droplets,
  MessageSquareWarning,
};

export function DepartmentCard({
  payload,
  deliveryState,
  receipts,
  disabled,
  onUpdate,
  onReset,
  onDispatchSingle,
  onRetryFailed,
}: {
  payload: DepartmentPayload;
  deliveryState: DeliveryState;
  receipts: ChannelResult[];
  disabled: boolean;
  onUpdate: (updater: (prev: DepartmentPayload) => DepartmentPayload) => void;
  onReset: () => void;
  onDispatchSingle: () => void;
  onRetryFailed: () => void;
}) {
  const prefersReduced = useReducedMotion();
  const Icon = DEPT_ICONS[payload.icon] ?? Layers;
  const hasFailures = receipts.some((r) => r.status === 'failed');
  const isNoEmbellishments =
    payload.department === 'wash_print_emb' && payload.tables.length === 0;

  return (
    <motion.article
      animate={
        deliveryState === 'failed' && !prefersReduced
          ? { x: [0, -3, 3, -2, 0] }
          : { x: 0 }
      }
      transition={{ duration: 0.22 }}
      className={cn(
        'mf-card-interactive relative flex flex-col overflow-hidden rounded-xl border bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:bg-[#0C101A]/95 dark:backdrop-blur-md',
        deliveryState === 'sending' && 'border-[#4F46E5] dark:border-[#6366F1]',
        (deliveryState === 'sent' || deliveryState === 'simulated') &&
          'border-[#A7F3D0]',
        deliveryState === 'failed' && 'border-[#FECDD3]',
        deliveryState !== 'sending' &&
          deliveryState !== 'sent' &&
          deliveryState !== 'simulated' &&
          deliveryState !== 'failed' &&
          'border-[#E2E8F0]',
      )}
    >
      {/* Top sending shimmer bar */}
      {deliveryState === 'sending' && (
        <div
          aria-hidden="true"
          className="h-[2px] w-full animate-pulse bg-[#4F46E5]"
        />
      )}

      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[#F1F5F9] px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Checkbox
            checked={payload.approved}
            disabled={disabled || isNoEmbellishments}
            aria-label={`Approve ${payload.title} for dispatch`}
            onCheckedChange={(checked) =>
              onUpdate((prev) => ({
                ...prev,
                approved: Boolean(checked),
                edited: true,
              }))
            }
          />
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#4F46E5]">
            <Icon className="size-4 stroke-[1.75]" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="truncate text-sm font-semibold text-[#0F172A]">
                {payload.title}
              </h3>
              {payload.edited && (
                <button
                  type="button"
                  onClick={onReset}
                  className="inline-flex items-center gap-0.5 rounded bg-[#F1F5F9] px-1.5 py-0.5 text-[10.5px] font-medium text-[#475569] hover:text-[#4F46E5] cursor-pointer"
                >
                  Custom · Reset
                </button>
              )}
            </div>
          </div>
        </div>

        <DeliveryStatus
          state={isNoEmbellishments ? 'skipped' : deliveryState}
        />
      </div>

      {isNoEmbellishments ? (
        <div className="p-5 text-center text-xs text-[#64748B]">
          No embellishment operations in this tech pack — auto-skipped from dispatch.
        </div>
      ) : (
        <>
          {/* Channels & Recipients */}
          <div className="space-y-2 border-b border-[#F1F5F9] bg-[#F8FAFC] px-4 py-2.5">
            <ChannelToggle
              channels={payload.channels}
              hasEmail={payload.recipients.email.length > 0}
              hasWhatsapp={payload.recipients.whatsapp.length > 0}
              onChange={(next) =>
                onUpdate((prev) => ({ ...prev, channels: next, edited: true }))
              }
            />
            <RecipientChips
              recipients={payload.recipients}
              onChange={(next) =>
                onUpdate((prev) => {
                  const nextEmailOn =
                    next.email.length === 0
                      ? false
                      : prev.recipients.email.length === 0 && next.email.length > 0
                        ? true
                        : prev.channels.email;
                  const nextWaOn =
                    next.whatsapp.length === 0
                      ? false
                      : prev.recipients.whatsapp.length === 0 &&
                          next.whatsapp.length > 0
                        ? true
                        : prev.channels.whatsapp;
                  return {
                    ...prev,
                    recipients: next,
                    channels: { email: nextEmailOn, whatsapp: nextWaOn },
                    edited: true,
                  };
                })
              }
            />
          </div>

          {/* Summary Key Metrics */}
          <div className="grid grid-cols-2 gap-2 px-4 py-3 sm:grid-cols-3">
            {payload.summary.slice(0, 6).map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-[#F1F5F9] bg-[#F8FAFC]/70 px-2.5 py-1.5"
              >
                <p className="text-[10px] font-semibold uppercase tracking-[0.05em] text-[#64748B] truncate">
                  {item.label}
                </p>
                <p className="mt-0.5 truncate font-mono text-[11.5px] font-medium text-[#0F172A]">
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          {/* Tabbed Data Tables / Email Draft / WhatsApp */}
          <div className="flex-1 px-4 pb-3">
            <MessageEditor
              payload={payload}
              onChangeText={(patch) =>
                onUpdate((prev) => ({ ...prev, ...patch, edited: true }))
              }
            />
          </div>

          {/* Card Footer: Receipts & Single / Retry actions */}
          <div className="mt-auto border-t border-[#F1F5F9] bg-[#F8FAFC]/60 px-4 py-2.5 space-y-2">
            {receipts.length > 0 && (
              <div className="space-y-1">
                {receipts.map((r, i) => (
                  <div
                    key={`${r.channel}-${r.recipient}-${i}`}
                    className={cn(
                      'flex flex-wrap items-center justify-between gap-2 rounded-md border px-2 py-1 font-mono text-[10.5px]',
                      r.status === 'failed'
                        ? 'border-[#FECDD3] bg-[#FFF1F2] text-[#9F1239]'
                        : 'border-[#A7F3D0] bg-[#ECFDF5]/60 text-[#065F46]',
                    )}
                  >
                    <span className="truncate">
                      {r.channel.toUpperCase()} → {r.recipient}
                    </span>
                    <span>
                      {r.status === 'failed'
                        ? r.error ?? 'Failed'
                        : r.deduplicated
                          ? 'Already sent (idempotent)'
                          : r.providerMessageId?.slice(0, 18) ?? r.status}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-end gap-2">
              {hasFailures && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={disabled}
                  onClick={onRetryFailed}
                  className="h-7 border-[#FECDD3] text-xs text-[#9F1239] hover:bg-[#FFF1F2]"
                >
                  <RotateCcw className="size-3" />
                  Retry Failed
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={
                  disabled ||
                  (!payload.channels.email && !payload.channels.whatsapp)
                }
                onClick={onDispatchSingle}
                className="h-7 text-xs"
              >
                <Send className="size-3" />
                Dispatch Card
              </Button>
            </div>
          </div>
        </>
      )}
    </motion.article>
  );
}
