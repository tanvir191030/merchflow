'use client';

import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { MonoNumber } from '@/components/shared/mono-number';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { deriveShadeDepth } from '@/lib/constants';
import { fmtDate, fmtInt } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { ExtractedTechPack } from '@/types/techpack';

function PageChip({
  page,
  onClick,
}: {
  page: number | null;
  onClick: (p: number) => void;
}) {
  if (!page) return <span className="text-[#94A3B8]">—</span>;
  return (
    <button
      type="button"
      onClick={() => onClick(page)}
      className="rounded border border-[#E2E8F0] bg-[#F8FAFC] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#4F46E5] transition-colors hover:border-[#C7D2FE] hover:bg-[#EEF2FF] cursor-pointer"
    >
      p.{page}
    </button>
  );
}

function CollapsibleSection({
  title,
  count,
  defaultOpen = true,
  children,
}: {
  title: string;
  count?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(defaultOpen);

  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
    >
      <CollapsibleTrigger asChild>
        <button
          type="button"
          className="flex w-full items-center justify-between gap-2 px-5 py-3.5 text-left transition-colors hover:bg-[#F8FAFC] cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-[#0F172A]">{title}</h3>
            {count && (
              <span className="rounded-md bg-[#F1F5F9] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#64748B]">
                {count}
              </span>
            )}
          </div>
          <ChevronDown
            className={cn(
              'size-4 text-[#64748B] transition-transform duration-150',
              open && 'rotate-180',
            )}
          />
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent className="border-t border-[#E2E8F0]">
        {children}
      </CollapsibleContent>
    </Collapsible>
  );
}

export function ExtractedBom({
  techPack,
  effectiveTechPack,
  baseSize,
  onJumpToPage,
}: {
  techPack: ExtractedTechPack;
  effectiveTechPack: ExtractedTechPack;
  baseSize: string;
  onJumpToPage: (page: number) => void;
}) {
  const sizes = techPack.measurements.sizes;
  const colorNames = Array.from(
    new Set(effectiveTechPack.orderQuantities.breakdown.map((b) => b.colorway)),
  );
  const qtyLookup = new Map<string, number>();
  for (const row of effectiveTechPack.orderQuantities.breakdown) {
    qtyLookup.set(`${row.colorway}__${row.size}`, row.qty);
  }

  return (
    <div className="space-y-4">
      {/* 1. Fabrics & Colorways */}
      <CollapsibleSection
        title="Fabrics & Colorways"
        count={`${techPack.fabrics.length} fabrics · ${techPack.colorways.length} colors`}
        defaultOpen
      >
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Role</TableHead>
              <TableHead>Construction &amp; Composition</TableHead>
              <TableHead>Yarn</TableHead>
              <TableHead className="text-right">GSM</TableHead>
              <TableHead className="text-right">Width</TableHead>
              <TableHead className="text-right">Ref</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {techPack.fabrics.map((fab, idx) => (
              <TableRow key={`${fab.role}-${idx}`} className="h-9">
                <TableCell className="font-mono text-xs font-semibold uppercase text-[#4F46E5]">
                  {fab.role}
                </TableCell>
                <TableCell>
                  <div className="font-medium text-[#0F172A]">
                    {fab.description ?? fab.construction ?? '—'}
                  </div>
                  <div className="text-xs text-[#64748B]">
                    {fab.composition ?? 'Composition missing'}
                  </div>
                </TableCell>
                <TableCell className="font-mono text-xs text-[#334155]">
                  {fab.yarnCount ?? '—'}
                </TableCell>
                <TableCell className="text-right">
                  <MonoNumber className="text-xs font-semibold text-[#0F172A]">
                    {fab.gsm !== null ? `${fab.gsm}` : 'Missing'}
                  </MonoNumber>
                </TableCell>
                <TableCell className="text-right">
                  <MonoNumber className="text-xs text-[#334155]">
                    {fab.usableWidth !== null
                      ? `${fab.usableWidth} ${fab.usableWidthUnit ?? 'cm'}`
                      : '—'}
                  </MonoNumber>
                </TableCell>
                <TableCell className="text-right">
                  <PageChip page={fab.sourcePage} onClick={onJumpToPage} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        <div className="grid grid-cols-1 gap-2.5 border-t border-[#F1F5F9] bg-[#F8FAFC]/60 p-4 sm:grid-cols-2">
          {effectiveTechPack.colorways.map((cw) => {
            const shade = deriveShadeDepth(cw);
            return (
              <div
                key={cw.name}
                className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#0F172A]">
                    {cw.name}
                  </p>
                  <p className="font-mono text-[11px] text-[#64748B]">
                    {cw.pantone ?? 'Pantone Missing'} ·{' '}
                    <span className="capitalize">{shade}</span> shade
                  </p>
                </div>
                <MonoNumber className="shrink-0 text-xs font-semibold text-[#0F172A]">
                  {cw.orderQty !== null ? `${fmtInt(cw.orderQty)} pcs` : '—'}
                </MonoNumber>
              </div>
            );
          })}
        </div>
      </CollapsibleSection>

      {/* 2. Measurement Chart (POM Matrix) */}
      <CollapsibleSection
        title={`Measurement Chart (POM · ${techPack.measurements.unit})`}
        count={`Base Size ${baseSize}`}
        defaultOpen
      >
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="sticky left-0 z-10 bg-[#F8FAFC]">
                Code &amp; Description
              </TableHead>
              <TableHead className="text-right">Tol ±</TableHead>
              {sizes.map((sz) => (
                <TableHead
                  key={sz}
                  className={cn(
                    'text-right font-mono',
                    sz === baseSize && 'bg-[#EEF2FF] text-[#4F46E5]',
                  )}
                >
                  {sz}
                </TableHead>
              ))}
              <TableHead className="text-right">Ref</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {techPack.measurements.points.map((pt, idx) => (
              <TableRow key={`${pt.key}-${idx}`} className="h-9">
                <TableCell className="sticky left-0 z-10 bg-white font-medium text-[#0F172A] whitespace-nowrap">
                  <span className="mr-2 font-mono text-xs text-[#64748B]">
                    {pt.code ?? '·'}
                  </span>
                  {pt.description}
                </TableCell>
                <TableCell className="text-right">
                  <MonoNumber className="text-xs text-[#64748B]">
                    {pt.tolerance !== null ? `±${pt.tolerance}` : '—'}
                  </MonoNumber>
                </TableCell>
                {sizes.map((sz) => (
                  <TableCell
                    key={sz}
                    className={cn(
                      'text-right',
                      sz === baseSize && 'bg-[#EEF2FF]/60',
                    )}
                  >
                    <MonoNumber
                      className={cn(
                        'text-[12.5px]',
                        sz === baseSize
                          ? 'font-semibold text-[#4F46E5]'
                          : 'text-[#0F172A]',
                      )}
                    >
                      {pt.values[sz] !== null && pt.values[sz] !== undefined
                        ? pt.values[sz]
                        : '—'}
                    </MonoNumber>
                  </TableCell>
                ))}
                <TableCell className="text-right">
                  <PageChip page={pt.sourcePage} onClick={onJumpToPage} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CollapsibleSection>

      {/* 3. Order Quantity Matrix */}
      <CollapsibleSection
        title="Order Quantity Breakdown"
        count={`${fmtInt(effectiveTechPack.orderQuantities.totalQty)} pcs`}
        defaultOpen
      >
        <div className="flex flex-wrap items-center gap-4 border-b border-[#F1F5F9] bg-[#F8FAFC]/60 px-5 py-2.5 text-xs text-[#64748B]">
          <span>
            Ratio:{' '}
            <strong className="font-mono text-[#0F172A]">
              {effectiveTechPack.orderQuantities.sizeRatio ?? '—'}
            </strong>
          </span>
          <span>
            Ship Date:{' '}
            <strong className="font-mono text-[#0F172A]">
              {fmtDate(effectiveTechPack.orderQuantities.shipmentDate)}
            </strong>
          </span>
          <span>
            Incoterm:{' '}
            <strong className="text-[#0F172A]">
              {effectiveTechPack.orderQuantities.incoterm ?? '—'}
            </strong>
          </span>
          <span>
            Destination:{' '}
            <strong className="text-[#0F172A]">
              {effectiveTechPack.orderQuantities.destination ?? '—'}
            </strong>
          </span>
        </div>

        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Colorway</TableHead>
              {sizes.map((sz) => (
                <TableHead key={sz} className="text-right font-mono">
                  {sz}
                </TableHead>
              ))}
              <TableHead className="text-right">Row Total</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {colorNames.map((color) => {
              const rowTotal = sizes.reduce(
                (s, sz) => s + (qtyLookup.get(`${color}__${sz}`) ?? 0),
                0,
              );
              return (
                <TableRow key={color} className="h-9">
                  <TableCell className="font-medium text-[#0F172A]">
                    {color}
                  </TableCell>
                  {sizes.map((sz) => (
                    <TableCell key={sz} className="text-right">
                      <MonoNumber className="text-[12.5px] text-[#334155]">
                        {fmtInt(qtyLookup.get(`${color}__${sz}`) ?? 0)}
                      </MonoNumber>
                    </TableCell>
                  ))}
                  <TableCell className="text-right">
                    <MonoNumber className="text-[12.5px] font-semibold text-[#0F172A]">
                      {fmtInt(rowTotal)}
                    </MonoNumber>
                  </TableCell>
                </TableRow>
              );
            })}
            <TableRow className="h-10 bg-[#F8FAFC] font-semibold hover:bg-[#F8FAFC]">
              <TableCell className="text-[#0F172A]">Grand Total</TableCell>
              {sizes.map((sz) => {
                const colTotal = colorNames.reduce(
                  (s, c) => s + (qtyLookup.get(`${c}__${sz}`) ?? 0),
                  0,
                );
                return (
                  <TableCell key={sz} className="text-right">
                    <MonoNumber className="text-[12.5px] font-semibold text-[#0F172A]">
                      {fmtInt(colTotal)}
                    </MonoNumber>
                  </TableCell>
                );
              })}
              <TableCell className="text-right">
                <MonoNumber className="text-[13px] font-semibold text-[#4F46E5]">
                  {fmtInt(effectiveTechPack.orderQuantities.totalQty)}
                </MonoNumber>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </CollapsibleSection>

      {/* 4. Trims, Seams, Decorations & Lab Testing */}
      <CollapsibleSection
        title="Trims, Seams, Decorations & Lab Testing"
        count={`${techPack.trims.length} trims · ${techPack.seams.length} seams`}
        defaultOpen={false}
      >
        <div className="divide-y divide-[#E2E8F0]">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Trim Item</TableHead>
                <TableHead>Size / Spec</TableHead>
                <TableHead className="text-right">Qty / pc</TableHead>
                <TableHead className="text-right">Ref</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {techPack.trims.map((trim, idx) => (
                <TableRow key={`${trim.category}-${idx}`} className="h-9">
                  <TableCell>
                    <div className="font-medium text-[#0F172A]">{trim.name}</div>
                    <div className="text-xs text-[#64748B]">
                      {trim.placement ?? trim.category}
                    </div>
                  </TableCell>
                  <TableCell>
                    {trim.size ? (
                      <span className="font-mono text-xs text-[#334155]">
                        {trim.size}
                      </span>
                    ) : trim.category === 'button' ? (
                      <span className="rounded-full border border-[#FECDD3] bg-[#FFF1F2] px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[#9F1239]">
                        Missing
                      </span>
                    ) : (
                      <span className="text-[#94A3B8]">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <MonoNumber className="text-xs text-[#0F172A]">
                      {trim.quantityPerGarment ?? '—'}
                    </MonoNumber>
                  </TableCell>
                  <TableCell className="text-right">
                    <PageChip page={trim.sourcePage} onClick={onJumpToPage} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 text-xs">
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                Embellishments ({techPack.decorations.length})
              </p>
              {techPack.decorations.length === 0 ? (
                <p className="text-[#94A3B8]">None specified</p>
              ) : (
                techPack.decorations.map((d, i) => (
                  <div
                    key={i}
                    className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5"
                  >
                    <span className="font-mono text-[10.5px] font-semibold uppercase text-[#4F46E5]">
                      {d.type}
                    </span>
                    <p className="mt-0.5 font-medium text-[#0F172A]">
                      {d.description}
                    </p>
                    <p className="text-[#64748B]">
                      {d.placement ?? '—'}
                      {d.stitchCount ? ` · ${fmtInt(d.stitchCount)} stitches` : ''}
                    </p>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                Packing &amp; Testing
              </p>
              <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 space-y-1">
                <p className="text-[#0F172A]">
                  <strong>Packing:</strong> {techPack.packing.method ?? '—'}
                </p>
                <p className="font-mono text-[11px] text-[#334155]">
                  Pcs/Carton:{' '}
                  {techPack.packing.pcsPerCarton ?? (
                    <span className="rounded bg-[#FFF1F2] px-1.5 py-0.5 font-semibold text-[#9F1239]">
                      Missing
                    </span>
                  )}
                </p>
                <p className="text-[#334155]">
                  <strong>Testing:</strong> {techPack.testing.standard ?? '—'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </CollapsibleSection>
    </div>
  );
}
