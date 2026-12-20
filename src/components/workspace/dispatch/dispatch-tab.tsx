'use client';

import * as React from 'react';
import { AlertTriangle, RotateCcw, Send } from 'lucide-react';
import { toast } from 'sonner';
import { ModeIndicator } from '@/components/layout/mode-indicator';
import { Button } from '@/components/ui/button';
import { useDispatchMode } from '@/hooks/use-dispatch-mode';
import { ApiClientError, apiFetch } from '@/lib/api-client';
import { DEPARTMENTS } from '@/lib/constants';
import type { Channel, Department, StyleStatus } from '@/types/common';
import type {
  ChannelResult,
  DeliveryState,
  DepartmentPayload,
  DispatchResult,
} from '@/types/department';
import { DepartmentCard } from './department-card';
import { DispatchConfirmDialog } from './dispatch-confirm-dialog';

export function DispatchTab({
  styleId,
  payloads,
  isProvisional,
  confirmSignal,
  onUpdateDraft,
  onResetDraft,
  onResetAllDrafts,
  onStatusUpdated,
  onLogsChanged,
}: {
  styleId: string;
  payloads: DepartmentPayload[];
  isProvisional: boolean;
  confirmSignal: number;
  onUpdateDraft: (
    department: Department,
    updater: (prev: DepartmentPayload) => DepartmentPayload,
  ) => void;
  onResetDraft: (department: Department) => void;
  onResetAllDrafts: () => void;
  onStatusUpdated: (status: StyleStatus) => Promise<void>;
  onLogsChanged: () => Promise<void>;
}) {
  const { mode } = useDispatchMode();
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [dispatching, setDispatching] = React.useState(false);
  const [batchId, setBatchId] = React.useState<string | null>(null);
  const [states, setStates] = React.useState<Record<string, DeliveryState>>({});
  const [receipts, setReceipts] = React.useState<Record<string, ChannelResult[]>>(
    {},
  );

  // Open confirm dialog if header CTA triggers it on Tab 3
  const lastSignalRef = React.useRef(confirmSignal);
  React.useEffect(() => {
    if (confirmSignal !== lastSignalRef.current) {
      lastSignalRef.current = confirmSignal;
      if (!dispatching) setConfirmOpen(true);
    }
  }, [confirmSignal, dispatching]);

  // Sort payloads in fixed DEPARTMENTS order
  const orderedPayloads = React.useMemo(() => {
    const map = new Map(payloads.map((p) => [p.department, p]));
    return DEPARTMENTS.map((d) => map.get(d.key)).filter(
      (p): p is DepartmentPayload => Boolean(p),
    );
  }, [payloads]);

  const approvedPayloads = React.useMemo(
    () =>
      orderedPayloads.filter(
        (p) => p.approved && (p.channels.email || p.channels.whatsapp),
      ),
    [orderedPayloads],
  );

  const anyEdited = orderedPayloads.some((p) => p.edited);
  const totalEmailRecipients = approvedPayloads.reduce(
    (s, p) => s + (p.channels.email ? p.recipients.email.length : 0),
    0,
  );
  const totalWaRecipients = approvedPayloads.reduce(
    (s, p) => s + (p.channels.whatsapp ? p.recipients.whatsapp.length : 0),
    0,
  );

  const sendOneCard = React.useCallback(
    async (
      payload: DepartmentPayload,
      activeBatchId: string,
      channelsOverride?: Channel[],
    ): Promise<DispatchResult | null> => {
      const channels: Channel[] =
        channelsOverride ??
        ([
          payload.channels.email ? 'email' : null,
          payload.channels.whatsapp ? 'whatsapp' : null,
        ].filter(Boolean) as Channel[]);

      if (channels.length === 0) return null;

      setStates((prev) => ({ ...prev, [payload.department]: 'sending' }));
      try {
        const res = await apiFetch<DispatchResult>(
          `/api/styles/${styleId}/dispatch`,
          {
            method: 'POST',
            body: JSON.stringify({
              batchId: activeBatchId,
              mode,
              department: payload.department,
              channels,
              recipients: payload.recipients,
              subject: payload.subject,
              bodyText: payload.bodyText,
              whatsappText: payload.whatsappText,
              bodyHtml: payload.bodyHtml,
            }),
          },
        );

        const nextState: DeliveryState =
          res.overall === 'simulated'
            ? 'simulated'
            : res.overall === 'sent'
              ? 'sent'
              : 'failed';

        setStates((prev) => ({ ...prev, [payload.department]: nextState }));
        setReceipts((prev) => ({ ...prev, [payload.department]: res.results }));
        return res;
      } catch (err) {
        const message =
          err instanceof ApiClientError ? err.message : 'Dispatch request failed';
        setStates((prev) => ({ ...prev, [payload.department]: 'failed' }));
        setReceipts((prev) => ({
          ...prev,
          [payload.department]: [
            {
              channel: channels[0] ?? 'email',
              recipient: '—',
              status: 'failed',
              providerMessageId: null,
              error: message,
              deduplicated: false,
            },
          ],
        }));
        toast.error(`${payload.title}: ${message}`);
        return null;
      }
    },
    [styleId, mode],
  );

  const runBatchDispatch = async () => {
    if (dispatching || approvedPayloads.length === 0) return;
    const nextBatchId = crypto.randomUUID();
    setBatchId(nextBatchId);
    setDispatching(true);

    // Queue all approved cards first
    setStates((prev) => {
      const next = { ...prev };
      for (const p of approvedPayloads) {
        next[p.department] = 'queued';
      }
      return next;
    });

    let anyFailed = false;
    let anySucceeded = false;

    for (const payload of approvedPayloads) {
      const res = await sendOneCard(payload, nextBatchId);
      if (!res || res.overall === 'failed' || res.overall === 'partial') {
        anyFailed = true;
      }
      if (res && res.overall !== 'failed') {
        anySucceeded = true;
      }
    }

    setDispatching(false);

    if (anySucceeded) {
      const nextStatus: StyleStatus = anyFailed
        ? 'partially_dispatched'
        : 'dispatched';
      await onStatusUpdated(nextStatus);
    }
    await onLogsChanged();

    if (!anyFailed) {
      toast.success(
        mode === 'simulation'
          ? `Simulated dispatch completed for ${approvedPayloads.length} departments`
          : `Live dispatch completed for ${approvedPayloads.length} departments`,
      );
    } else {
      toast.warning(
        'Dispatch wave completed with some failed recipients — use Retry Failed on affected cards.',
      );
    }
  };

  const handleSingleDispatch = async (payload: DepartmentPayload) => {
    if (dispatching) return;
    const activeBatch = crypto.randomUUID();
    setBatchId(activeBatch);
    setDispatching(true);
    const res = await sendOneCard(payload, activeBatch);
    setDispatching(false);
    await onLogsChanged();
    if (res && res.overall !== 'failed') {
      toast.success(`${payload.title} dispatched (${res.overall})`);
    }
  };

  const handleRetryFailed = async (payload: DepartmentPayload) => {
    if (dispatching) return;
    const activeBatch = batchId ?? crypto.randomUUID();
    const prevReceipts = receipts[payload.department] ?? [];
    const failedChannels = Array.from(
      new Set(
        prevReceipts
          .filter((r) => r.status === 'failed')
          .map((r) => r.channel),
      ),
    );
    setDispatching(true);
    const res = await sendOneCard(
      payload,
      activeBatch,
      failedChannels.length > 0 ? failedChannels : undefined,
    );
    setDispatching(false);
    await onLogsChanged();
    if (res && res.overall !== 'failed') {
      toast.success(`Retry succeeded for ${payload.title}`);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-5 px-4 py-5 lg:px-6 lg:py-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="space-y-1">
          <h2 className="text-sm font-semibold text-[#0F172A]">
            Multi-Channel Department Dispatch
          </h2>
          <p className="font-mono text-xs text-[#64748B]">
            {orderedPayloads.length} payloads generated ·{' '}
            <strong className="text-[#0F172A]">{approvedPayloads.length} approved</strong>{' '}
            · {totalEmailRecipients} Email + {totalWaRecipients} WhatsApp recipients
          </p>
          {isProvisional && (
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#92400E]">
              <AlertTriangle className="size-3.5 text-[#D97706]" />
              Provisional tag <code className="font-mono">[PROVISIONAL]</code> included until critical gaps are confirmed.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <ModeIndicator />

          {anyEdited && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={dispatching}
              onClick={() => {
                onResetAllDrafts();
                toast.info('Reset all department drafts to auto-generated templates');
              }}
            >
              <RotateCcw className="size-3.5" />
              Reset All Edits
            </Button>
          )}

          <Button
            type="button"
            disabled={dispatching || approvedPayloads.length === 0}
            onClick={() => setConfirmOpen(true)}
            className="h-9 bg-[#4F46E5] px-4 text-[13px] font-medium text-white hover:bg-[#4338CA]"
          >
            <Send className="size-3.5" />
            {dispatching
              ? 'Dispatching wave…'
              : `Approve & Dispatch All (${approvedPayloads.length})`}
          </Button>
        </div>
      </div>

      {/* 2-Column Grid of 6 Department Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {orderedPayloads.map((payload) => (
          <DepartmentCard
            key={payload.department}
            payload={payload}
            deliveryState={states[payload.department] ?? 'idle'}
            receipts={receipts[payload.department] ?? []}
            disabled={dispatching}
            onUpdate={(updater) => onUpdateDraft(payload.department, updater)}
            onReset={() => onResetDraft(payload.department)}
            onDispatchSingle={() => void handleSingleDispatch(payload)}
            onRetryFailed={() => void handleRetryFailed(payload)}
          />
        ))}
      </div>

      <DispatchConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        mode={mode}
        approvedPayloads={approvedPayloads}
        onConfirm={() => void runBatchDispatch()}
      />
    </div>
  );
}
