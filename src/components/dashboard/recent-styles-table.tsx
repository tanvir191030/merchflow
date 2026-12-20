'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  FileSpreadsheet,
  MoreHorizontal,
  Search,
  Shirt,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState } from '@/components/shared/empty-state';
import { MonoNumber } from '@/components/shared/mono-number';
import { StatusPill } from '@/components/shared/status-pill';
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
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { ApiClientError, apiFetch } from '@/lib/api-client';
import { fmtInt, fmtRelativeDate, fmtUsd } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { StyleListItem } from '@/types/db';
import { DemoTechpackButton } from './demo-techpack-button';

type GarmentFilter = 'all' | 'knit' | 'woven';

function titleCase(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

export function RecentStylesTable({
  initialStyles,
  title = 'Recent Style Orders',
  showViewAll = false,
}: {
  initialStyles: StyleListItem[];
  title?: string;
  showViewAll?: boolean;
}) {
  const router = useRouter();
  const [styles, setStyles] = React.useState<StyleListItem[]>(initialStyles);
  const [search, setSearch] = React.useState('');
  const [garmentFilter, setGarmentFilter] =
    React.useState<GarmentFilter>('all');
  const [deleteTarget, setDeleteTarget] = React.useState<StyleListItem | null>(
    null,
  );
  const [deleting, setDeleting] = React.useState(false);

  React.useEffect(() => {
    setStyles(initialStyles);
  }, [initialStyles]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return styles.filter((item) => {
      if (garmentFilter !== 'all' && item.garmentType !== garmentFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.styleNo.toLowerCase().includes(q) ||
        (item.buyer ?? '').toLowerCase().includes(q) ||
        (item.styleName ?? '').toLowerCase().includes(q)
      );
    });
  }, [styles, search, garmentFilter]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/styles/${deleteTarget.id}`, { method: 'DELETE' });
      setStyles((prev) => prev.filter((s) => s.id !== deleteTarget.id));
      toast.success(`Deleted style ${deleteTarget.styleNo}`);
      setDeleteTarget(null);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : 'Failed to delete style',
      );
    } finally {
      setDeleting(false);
    }
  };

  if (styles.length === 0) {
    return (
      <section aria-label={title} className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[#0F172A]">
            {title}
          </h2>
        </div>
        <EmptyState
          icon={<Shirt className="size-5 stroke-[1.75]" />}
          title="No styles processed yet"
          description="Upload a buyer PDF tech pack above or launch the Men's Heavyweight Piqué Polo demo to see gap detection, FOB math, and 6-department dispatch in action."
          action={<DemoTechpackButton variant="inline" />}
        />
      </section>
    );
  }

  return (
    <section
      aria-label={title}
      className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
    >
      {/* Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-[#0F172A]">{title}</h2>
          <span className="rounded-md bg-[#F1F5F9] px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[#64748B]">
            {filtered.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[#94A3B8]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search style or buyer…"
              aria-label="Search styles by style number, buyer, or description"
              className="h-8 pl-8 text-xs"
            />
          </div>

          <div
            role="group"
            aria-label="Filter by garment type"
            className="inline-flex h-8 items-center rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] p-0.5 text-xs font-medium"
          >
            {(['all', 'knit', 'woven'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setGarmentFilter(tab)}
                className={cn(
                  'h-full rounded-md px-2.5 capitalize transition-colors cursor-pointer',
                  garmentFilter === tab
                    ? 'bg-white text-[#0F172A] shadow-2xs'
                    : 'text-[#64748B] hover:text-[#0F172A]',
                )}
              >
                {tab}
              </button>
            ))}
          </div>

          {showViewAll && (
            <Link
              href="/styles"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#4F46E5] hover:text-[#4338CA]"
            >
              View all
              <ArrowRight className="size-3.5" />
            </Link>
          )}
        </div>
      </div>

      {/* Table */}
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Style No</TableHead>
            <TableHead>Buyer &amp; Style</TableHead>
            <TableHead>Garment</TableHead>
            <TableHead className="text-right">Order Qty</TableHead>
            <TableHead>Missing Info</TableHead>
            <TableHead className="text-right">FOB / pc</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Updated</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={9}
                className="py-10 text-center text-xs text-[#64748B]"
              >
                No styles match your search filter.
              </TableCell>
            </TableRow>
          ) : (
            filtered.map((item) => (
              <TableRow
                key={item.id}
                onClick={() => router.push(`/styles/${item.id}`)}
                className="h-11 cursor-pointer"
              >
                <TableCell className="whitespace-nowrap">
                  <div className="flex items-center gap-1.5">
                    <Link
                      href={`/styles/${item.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="font-mono text-[13px] font-semibold text-[#4F46E5] hover:underline"
                    >
                      {item.styleNo}
                    </Link>
                    {item.source === 'demo' && (
                      <span className="rounded bg-[#EEF2FF] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#4F46E5]">
                        DEMO
                      </span>
                    )}
                  </div>
                </TableCell>

                <TableCell className="max-w-[240px]">
                  <div className="truncate font-medium text-[#0F172A]">
                    {item.buyer ?? 'Unassigned Buyer'}
                  </div>
                  <div className="truncate text-xs text-[#64748B]">
                    {item.styleName ?? 'Untitled garment style'}
                  </div>
                </TableCell>

                <TableCell className="whitespace-nowrap">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-1.5 py-0.5 text-[11px] font-medium text-[#334155]">
                      {titleCase(item.garmentType)}
                    </span>
                    <span className="text-xs text-[#64748B]">
                      {titleCase(item.productCategory)}
                    </span>
                  </div>
                </TableCell>

                <TableCell className="text-right whitespace-nowrap">
                  <MonoNumber className="text-[12.5px] font-medium text-[#0F172A]">
                    {item.orderQty !== null ? `${fmtInt(item.orderQty)} pcs` : '—'}
                  </MonoNumber>
                </TableCell>

                <TableCell className="whitespace-nowrap">
                  {item.criticalGapCount > 0 ? (
                    <div className="flex items-center gap-1">
                      <span className="inline-flex items-center rounded-full border border-[#FECDD3] bg-[#FFF1F2] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#9F1239]">
                        {item.criticalGapCount} Critical
                      </span>
                      {item.warningGapCount > 0 && (
                        <span className="inline-flex items-center rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2 py-0.5 font-mono text-[11px] font-medium text-[#92400E]">
                          {item.warningGapCount} Warn
                        </span>
                      )}
                    </div>
                  ) : item.warningGapCount > 0 ? (
                    <span className="inline-flex items-center rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#92400E]">
                      {item.warningGapCount} Warning
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-semibold text-[#065F46]">
                      <CheckCircle2 className="size-3 text-[#059669]" />
                      Complete
                    </span>
                  )}
                </TableCell>

                <TableCell className="text-right whitespace-nowrap">
                  <div className="inline-flex items-center justify-end gap-1">
                    <MonoNumber className="text-[13px] font-semibold text-[#0F172A]">
                      {item.fobPerPc !== null ? fmtUsd(item.fobPerPc, 2) : '—'}
                    </MonoNumber>
                    {item.isProvisional && item.fobPerPc !== null && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className="rounded bg-[#FFFBEB] px-1 py-0.5 font-mono text-[10px] font-semibold text-[#D97706] border border-[#FDE68A]">
                            Prov.
                          </span>
                        </TooltipTrigger>
                        <TooltipContent>
                          Provisional FOB — open critical gap fallback in use
                        </TooltipContent>
                      </Tooltip>
                    )}
                  </div>
                </TableCell>

                <TableCell className="whitespace-nowrap">
                  <StatusPill status={item.status} />
                </TableCell>

                <TableCell className="whitespace-nowrap text-xs text-[#64748B]">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="font-mono text-[11.5px] tabular-nums">
                        {fmtRelativeDate(item.updatedAt)}
                      </span>
                    </TooltipTrigger>
                    <TooltipContent>{item.updatedAt}</TooltipContent>
                  </Tooltip>
                </TableCell>

                <TableCell
                  className="text-right whitespace-nowrap"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="inline-flex items-center gap-1">
                    <Button
                      asChild
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs text-[#4F46E5] hover:bg-[#EEF2FF] hover:text-[#4F46E5]"
                    >
                      <Link href={`/styles/${item.id}`}>Open</Link>
                    </Button>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Actions for ${item.styleNo}`}
                          className="size-7 text-[#64748B]"
                        >
                          <MoreHorizontal className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onSelect={() =>
                            router.push(`/styles/${item.id}?tab=costing`)
                          }
                        >
                          <Calculator className="size-4 text-[#64748B]" />
                          Open Costing
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onSelect={() => {
                            window.location.href = `/api/styles/${item.id}/costing-sheet`;
                          }}
                        >
                          <FileSpreadsheet className="size-4 text-[#64748B]" />
                          Download .xlsx
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          variant="destructive"
                          onSelect={() => setDeleteTarget(item)}
                        >
                          <Trash2 className="size-4" />
                          Delete Style
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete style {deleteTarget?.styleNo}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the extracted tech pack, FOB costing, and all dispatch audit logs for{' '}
              <span className="font-medium text-[#0F172A]">
                {deleteTarget?.styleNo} ({deleteTarget?.buyer ?? 'Buyer'})
              </span>
              . This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={deleting}
              className="bg-[#E11D48] text-white hover:bg-[#BE123C]"
            >
              {deleting ? 'Deleting…' : 'Delete Style'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
