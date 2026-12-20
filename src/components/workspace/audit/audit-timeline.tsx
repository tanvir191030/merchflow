'use client';

import * as React from 'react';
import { format, isValid, parseISO } from 'date-fns';
import {
  Calculator,
  FileCheck,
  FileSpreadsheet,
  History,
  Mail,
  MessageCircle,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import { EmptyState } from '@/components/shared/empty-state';
import { Button } from '@/components/ui/button';
import { DEPARTMENTS } from '@/lib/constants';
import { cn } from '@/lib/utils';
import type { AuditLogRecord } from '@/types/db';

type LogFilter = 'all' | 'dispatch' | 'overrides' | 'extraction';

const FILTERS: Array<{ key: LogFilter; label: string }> = [
  { key: 'all', label: 'All Events' },
  { key: 'dispatch', label: 'Dispatches' },
  { key: 'overrides', label: 'Overrides & Costing' },
  { key: 'extraction', label: 'Extraction & Exports' },
];

function matchFilter(log: AuditLogRecord, filter: LogFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'dispatch') return log.eventType === 'dispatch_attempt';
  if (filter === 'overrides') {
    return (
      log.eventType === 'override_applied' ||
      log.eventType === 'override_cleared' ||
      log.eventType === 'params_updated' ||
      log.eventType === 'rates_refreshed' ||
      log.eventType === 'style_status_changed'
    );
  }
  return (
    log.eventType === 'style_created' ||
    log.eventType === 'extraction_completed' ||
    log.eventType === 'extraction_fallback' ||
    log.eventType === 'costing_exported' ||
    log.eventType === 'buyer_email_drafted'
  );
}

function EventNodeIcon({ log }: { log: AuditLogRecord }) {
  if (log.eventType === 'dispatch_attempt') {
    return log.channel === 'whatsapp' ? (
      <span className="flex size-7 items-center justify-center rounded-full border border-[#A7F3D0] bg-[#ECFDF5] text-[#059669]">
        <MessageCircle className="size-3.5" />
      </span>
    ) : (
      <span className="flex size-7 items-center justify-center rounded-full border border-[#C7D2FE] bg-[#EEF2FF] text-[#4F46E5]">
        <Mail className="size-3.5" />
      </span>
    );
  }

  if (
    log.eventType === 'override_applied' ||
    log.eventType === 'override_cleared'
  ) {
    return (
      <span className="flex size-7 items-center justify-center rounded-full border border-[#A7F3D0] bg-[#ECFDF5] text-[#059669]">
        <SlidersHorizontal className="size-3.5" />
      </span>
    );
  }

  if (
    log.eventType === 'params_updated' ||
    log.eventType === 'rates_refreshed'
  ) {
    return (
      <span className="flex size-7 items-center justify-center rounded-full border border-[#E2E8F0] bg-[#F1F5F9] text-[#475569]">
        <Calculator className="size-3.5" />
      </span>
    );
  }

  if (log.eventType === 'costing_exported') {
    return (
      <span className="flex size-7 items-center justify-center rounded-full border border-[#CBD5E1] bg-[#0F172A] text-white">
        <FileSpreadsheet className="size-3.5" />
      </span>
    );
  }

  return (
    <span className="flex size-7 items-center justify-center rounded-full border border-[#C7D2FE] bg-[#EEF2FF] text-[#4F46E5]">
      <FileCheck className="size-3.5" />
    </span>
  );
}

export function AuditTimeline({
  logs,
  onRefresh,
}: {
  logs: AuditLogRecord[];
  onRefresh: () => Promise<void>;
}) {
  const [filter, setFilter] = React.useState<LogFilter>('all');
  const [refreshing, setRefreshing] = React.useState(false);

  const filtered = React.useMemo(
    () => logs.filter((l) => matchFilter(l, filter)),
    [logs, filter],
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-4 px-4 py-5 lg:px-6 lg:py-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                filter === f.key
                  ? 'bg-[#EEF2FF] text-[#4F46E5] font-semibold'
                  : 'text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]',
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={refreshing}
          onClick={handleRefresh}
          className="h-8 text-xs"
        >
          <RefreshCw className={cn('size-3.5', refreshing && 'animate-spin')} />
          Refresh
        </Button>
      </div>

      {/* Timeline Content */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<History className="size-5" />}
          title="No matching audit events"
          description="No events match this filter — switch back to All Events or run a costing export or dispatch."
          action={
            filter !== 'all' ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setFilter('all')}
              >
                Show All Events
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <ol className="relative space-y-5 before:absolute before:top-3 before:bottom-3 before:left-[13px] before:w-px before:bg-[#E2E8F0]">
            {filtered.map((log) => {
              const parsed = parseISO(log.createdAt);
              const ts = isValid(parsed)
                ? format(parsed, 'dd MMM · HH:mm:ss')
                : log.createdAt;
              const deptTitle = log.department
                ? DEPARTMENTS.find((d) => d.key === log.department)?.title ??
                  log.department
                : null;

              return (
                <li key={log.id} className="relative flex items-start gap-3.5 pl-0">
                  <div className="relative z-10 shrink-0 bg-white">
                    <EventNodeIcon log={log} />
                  </div>

                  <div className="min-w-0 flex-1 rounded-lg border border-[#F1F5F9] bg-[#F8FAFC]/60 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-[#0F172A]">
                          {log.subject ?? log.eventType}
                        </span>

                        {deptTitle && (
                          <span className="rounded border border-[#E2E8F0] bg-white px-1.5 py-0.5 text-[11px] font-medium text-[#475569]">
                            {deptTitle}
                          </span>
                        )}

                        {log.eventType === 'dispatch_attempt' && (
                          <span
                            className={cn(
                              'rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase',
                              log.status === 'simulated' &&
                                'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]',
                              log.status === 'sent' &&
                                'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]',
                              log.status === 'failed' &&
                                'border-[#FECDD3] bg-[#FFF1F2] text-[#9F1239]',
                            )}
                          >
                            {log.status === 'sent'
                              ? 'LIVE SENT'
                              : log.status.toUpperCase()}
                          </span>
                        )}
                      </div>

                      <span className="font-mono text-[11px] tabular-nums text-[#64748B]">
                        {ts}
                      </span>
                    </div>

                    {(log.recipient || log.providerMessageId) && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-[#64748B]">
                        {log.recipient && <span>To: {log.recipient}</span>}
                        {log.providerMessageId && (
                          <span>ID: {log.providerMessageId}</span>
                        )}
                      </div>
                    )}

                    {log.errorMessage && (
                      <p className="mt-1.5 rounded border border-[#FECDD3] bg-[#FFF1F2] px-2.5 py-1.5 text-xs text-[#9F1239]">
                        {log.errorMessage}
                      </p>
                    )}

                    {log.messagePreview && (
                      <p className="mt-1.5 line-clamp-2 text-xs text-[#475569]">
                        {log.messagePreview}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </div>
  );
}
