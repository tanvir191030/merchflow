'use client';

import { MonoNumber } from '@/components/shared/mono-number';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { fmtInt, fmtNum, fmtUsd, fmtUsd4 } from '@/lib/format';
import type { CostingParamsPatch } from '@/types/api';
import type { CostingParams, CostingResult, TrimLineParam } from '@/types/costing';
import type { ExtractedTechPack } from '@/types/techpack';

const TRIM_RATE_CATEGORIES = new Set([
  'Buttons',
  'Zippers',
  'Labels',
  'Poly',
  'Packing',
  'Rib',
]);

export function BomCostTable({
  techPack,
  params,
  costing,
  onUpdateParams,
}: {
  techPack: ExtractedTechPack;
  params: CostingParams;
  costing: CostingResult;
  onUpdateParams: (patch: CostingParamsPatch) => void;
}) {
  const rateOptions = Object.values(params.rateSnapshot.entries).filter((e) =>
    TRIM_RATE_CATEGORIES.has(e.category),
  );
  const bomById = new Map(costing.trimsBom.map((b) => [b.lineId, b]));

  const updateLine = (
    lineId: string,
    patch: Partial<TrimLineParam>,
  ) => {
    const next = params.trimLines.map((l) =>
      l.lineId === lineId ? { ...l, ...patch } : l,
    );
    onUpdateParams({ trimLines: next });
  };

  return (
    <section
      aria-label="Itemized Trims, Thread & Carton BOM"
      className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
    >
      <div className="border-b border-[#E2E8F0] px-5 py-3.5">
        <h2 className="text-sm font-semibold text-[#0F172A]">
          Itemized Trims, Thread &amp; Carton BOM
        </h2>
        <p className="text-xs text-[#64748B]">
          Remap any trim to a rate card or adjust per-garment consumption &amp; wastage inline.
        </p>
      </div>

      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-10">Incl.</TableHead>
            <TableHead>Item &amp; Placement</TableHead>
            <TableHead>Matched Rate Card</TableHead>
            <TableHead className="text-right">Cons / pc</TableHead>
            <TableHead className="text-right">Wastage %</TableHead>
            <TableHead className="text-right">Cost / pc</TableHead>
            <TableHead className="text-right">Cost / dz</TableHead>
            <TableHead className="text-right">Bulk Booking</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {params.trimLines.map((line) => {
            const idxStr = line.lineId.split(':')[1];
            const origTrim = techPack.trims[Number(idxStr)];
            const computed = bomById.get(line.lineId);

            return (
              <TableRow key={line.lineId} className="h-11">
                <TableCell>
                  <Checkbox
                    checked={line.included}
                    aria-label={`Include ${origTrim?.name ?? line.lineId}`}
                    onCheckedChange={(checked) =>
                      updateLine(line.lineId, { included: Boolean(checked) })
                    }
                  />
                </TableCell>
                <TableCell className="max-w-[210px]">
                  <div className="truncate font-medium text-[#0F172A]">
                    {origTrim?.name ?? line.lineId}
                  </div>
                  <div className="truncate text-[11px] text-[#64748B]">
                    {origTrim?.placement ?? origTrim?.category ?? ''}
                    {origTrim?.size ? ` · ${origTrim.size}` : ''}
                  </div>
                </TableCell>
                <TableCell className="min-w-[200px]">
                  <Select
                    value={line.rateKey ?? '__none__'}
                    onValueChange={(v) =>
                      updateLine(line.lineId, {
                        rateKey: v === '__none__' ? null : v,
                        rateKeyLocked: true,
                      })
                    }
                  >
                    <SelectTrigger size="sm" className="h-7 text-xs">
                      <SelectValue placeholder="Unmapped" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">Unmapped ($0.00)</SelectItem>
                      {rateOptions.map((r) => (
                        <SelectItem key={r.rateKey} value={r.rateKey}>
                          {r.itemName} ({fmtUsd(r.unitPrice, 3)}/{r.unit})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell className="text-right">
                  <Input
                    type="number"
                    step="0.5"
                    min="0"
                    value={line.consumptionPerPc}
                    onChange={(e) =>
                      updateLine(line.lineId, {
                        consumptionPerPc: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    aria-label={`Consumption per piece for ${origTrim?.name ?? line.lineId}`}
                    className="ml-auto h-7 w-16 text-right font-mono text-xs tabular-nums"
                  />
                </TableCell>
                <TableCell className="text-right">
                  <Input
                    type="number"
                    step="0.5"
                    min="0"
                    max="20"
                    value={line.wastagePct}
                    onChange={(e) =>
                      updateLine(line.lineId, {
                        wastagePct: Math.min(
                          20,
                          Math.max(0, Number(e.target.value) || 0),
                        ),
                      })
                    }
                    aria-label={`Wastage percent for ${origTrim?.name ?? line.lineId}`}
                    className="ml-auto h-7 w-16 text-right font-mono text-xs tabular-nums"
                  />
                </TableCell>
                <TableCell className="text-right">
                  <MonoNumber className="text-xs font-medium text-[#0F172A]">
                    {computed ? fmtUsd4(computed.costPerPc) : '$0.0000'}
                  </MonoNumber>
                </TableCell>
                <TableCell className="text-right">
                  <MonoNumber className="text-xs text-[#64748B]">
                    {computed ? fmtUsd(computed.costPerPc * 12, 3) : '$0.000'}
                  </MonoNumber>
                </TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  {computed ? (
                    <MonoNumber className="text-xs text-[#334155]">
                      {fmtInt(computed.totalQty)} pcs
                      {computed.purchaseUnit !== 'pc' && (
                        <span className="ml-1 text-[#4F46E5]">
                          ({fmtInt(computed.purchaseQty)} {computed.purchaseUnit})
                        </span>
                      )}
                    </MonoNumber>
                  ) : (
                    <span className="text-xs text-[#94A3B8]">Excluded</span>
                  )}
                </TableCell>
              </TableRow>
            );
          })}

          {/* Locked Row: Sewing Thread */}
          <TableRow className="h-11 bg-[#F8FAFC]/70">
            <TableCell>
              <span className="font-mono text-[10px] text-[#64748B]">AUTO</span>
            </TableCell>
            <TableCell>
              <div className="font-medium text-[#0F172A]">
                Sewing Thread (40/2 Spun Poly)
              </div>
              <div className="font-mono text-[11px] text-[#64748B]">
                {fmtNum(costing.thread.netMetersPerPc, 2)} m net →{' '}
                {fmtNum(costing.thread.grossMetersPerPc, 2)} m gross
              </div>
            </TableCell>
            <TableCell className="font-mono text-xs text-[#64748B]">
              4,000 m cone · DTM
            </TableCell>
            <TableCell className="text-right font-mono text-xs text-[#64748B]">
              {fmtNum(costing.thread.grossMetersPerPc, 1)} m
            </TableCell>
            <TableCell className="text-right font-mono text-xs text-[#64748B]">
              {params.threadWastagePct}%
            </TableCell>
            <TableCell className="text-right">
              <MonoNumber className="text-xs font-medium text-[#0F172A]">
                {fmtUsd4(costing.thread.costPerPc)}
              </MonoNumber>
            </TableCell>
            <TableCell className="text-right">
              <MonoNumber className="text-xs text-[#64748B]">
                {fmtUsd(costing.thread.costPerPc * 12, 3)}
              </MonoNumber>
            </TableCell>
            <TableCell className="text-right">
              <MonoNumber className="text-xs font-semibold text-[#4F46E5]">
                {fmtInt(costing.thread.totalCones)} cones
              </MonoNumber>
            </TableCell>
          </TableRow>

          {/* Locked Row: Export Master Cartons */}
          <TableRow className="h-11 bg-[#F8FAFC]/70">
            <TableCell>
              <span className="font-mono text-[10px] text-[#64748B]">AUTO</span>
            </TableCell>
            <TableCell>
              <div className="font-medium text-[#0F172A]">
                5-Ply Export Master Cartons
              </div>
              <div className="font-mono text-[11px] text-[#64748B]">
                {techPack.packing.pcsPerCarton ?? 24} pcs/ctn ·{' '}
                {techPack.packing.ratioType ?? 'solid'}
              </div>
            </TableCell>
            <TableCell className="font-mono text-xs text-[#64748B]">
              carton_5ply_export
            </TableCell>
            <TableCell className="text-right font-mono text-xs text-[#64748B]">
              1/{techPack.packing.pcsPerCarton ?? 24}
            </TableCell>
            <TableCell className="text-right font-mono text-xs text-[#64748B]">
              1%
            </TableCell>
            <TableCell className="text-right">
              <MonoNumber className="text-xs font-medium text-[#0F172A]">
                {fmtUsd4(costing.cartons.costPerPc)}
              </MonoNumber>
            </TableCell>
            <TableCell className="text-right">
              <MonoNumber className="text-xs text-[#64748B]">
                {fmtUsd(costing.cartons.costPerPc * 12, 3)}
              </MonoNumber>
            </TableCell>
            <TableCell className="text-right">
              <MonoNumber className="text-xs font-semibold text-[#4F46E5]">
                {fmtInt(costing.cartons.total)} ctns
              </MonoNumber>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </section>
  );
}
