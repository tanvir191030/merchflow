'use client';

import { format, isValid, parseISO } from 'date-fns';
import { Info, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { fmtUsd } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { CostingParamsPatch } from '@/types/api';
import type { GarmentType } from '@/types/common';
import type { CostingParams } from '@/types/costing';

function numOr(val: string, fallback: number): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

export function ParameterPanel({
  garmentType,
  sizes,
  params,
  refreshingRates,
  onUpdateParams,
  onRefreshRates,
}: {
  garmentType: GarmentType;
  sizes: string[];
  params: CostingParams;
  refreshingRates: boolean;
  onUpdateParams: (patch: CostingParamsPatch) => void;
  onRefreshRates: () => void;
}) {
  const snapshotEntries = Object.values(params.rateSnapshot.entries);
  const byCategory = (cats: string[]) =>
    snapshotEntries.filter((e) => cats.includes(e.category));

  const yarnRates = byCategory(['Yarn', 'Rib']);
  const knitRates = byCategory(['Knitting']);
  const wovenRates = byCategory(['Fabric']);
  const cmRates = byCategory(['CM']);

  const snapParsed = parseISO(params.rateSnapshot.takenAt);
  const snapLabel = isValid(snapParsed)
    ? format(snapParsed, 'dd MMM, HH:mm')
    : params.rateSnapshot.takenAt.slice(0, 10);

  const activeBaseSize =
    params.baseSize ?? sizes[Math.floor((sizes.length - 1) / 2)] ?? 'L';

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3">
        <div>
          <h2 className="text-sm font-semibold text-[#0F172A]">
            Parameters &amp; Rate Snapshot
          </h2>
          <p className="font-mono text-[11px] text-[#64748B]">
            Snapshotted {snapLabel}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={refreshingRates}
          onClick={onRefreshRates}
          className="h-8 text-xs"
        >
          {refreshingRates ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <RefreshCw className="size-3.5" />
          )}
          Refresh Rates
        </Button>
      </div>

      {/* Base Size Segmented Selector */}
      {sizes.length > 0 && (
        <div className="space-y-1.5">
          <Label>Costing Base Size</Label>
          <div className="inline-flex flex-wrap items-center rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] p-0.5">
            {sizes.map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => onUpdateParams({ baseSize: sz })}
                className={cn(
                  'h-7 rounded-md px-2.5 font-mono text-xs font-medium transition-colors cursor-pointer',
                  activeBaseSize === sz
                    ? 'bg-[#4F46E5] text-white shadow-2xs'
                    : 'text-[#475569] hover:text-[#0F172A]',
                )}
              >
                {sz}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Knit Mode Controls */}
      {garmentType === 'knit' ? (
        <div className="space-y-3.5">
          <div className="space-y-1.5">
            <Label>Seam &amp; Hem Allowances (cm)</Label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(
                [
                  ['bodyLength', 'Body +cm'],
                  ['chestWidth', '½Chest +cm'],
                  ['sleeveLength', 'Sleeve +cm'],
                  ['bicepWidth', 'Bicep +cm'],
                ] as const
              ).map(([key, lbl]) => (
                <div key={key} className="space-y-1">
                  <span className="block text-[11px] text-[#64748B]">{lbl}</span>
                  <Input
                    type="number"
                    step="0.5"
                    min="0"
                    max="20"
                    value={params.knit.allowancesCm[key]}
                    onChange={(e) =>
                      onUpdateParams({
                        knit: {
                          allowancesCm: {
                            [key]: Math.min(20, Math.max(0, numOr(e.target.value, 0))),
                          },
                        },
                      })
                    }
                    className="h-8 font-mono text-xs tabular-nums"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="knit-cut-wastage">Cutting Wastage %</Label>
              <Input
                id="knit-cut-wastage"
                type="number"
                step="0.5"
                min="0"
                max="30"
                value={params.knit.cuttingWastagePct}
                onChange={(e) =>
                  onUpdateParams({
                    knit: {
                      cuttingWastagePct: Math.min(
                        30,
                        Math.max(0, numOr(e.target.value, 8)),
                      ),
                    },
                  })
                }
                className="h-8 font-mono text-xs tabular-nums"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="knit-process-loss">Dyeing Process Loss %</Label>
              <Input
                id="knit-process-loss"
                type="number"
                step="0.5"
                min="0"
                max="40"
                value={params.knit.processLossPct}
                onChange={(e) =>
                  onUpdateParams({
                    knit: {
                      processLossPct: Math.min(
                        40,
                        Math.max(0, numOr(e.target.value, 10)),
                      ),
                    },
                  })
                }
                className="h-8 font-mono text-xs tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label>Main Yarn Rate</Label>
              <Select
                value={params.knit.mainYarnRateKey}
                onValueChange={(v) =>
                  onUpdateParams({ knit: { mainYarnRateKey: v } })
                }
              >
                <SelectTrigger size="sm" className="text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {yarnRates.map((r) => (
                    <SelectItem key={r.rateKey} value={r.rateKey}>
                      {r.itemName} ({fmtUsd(r.unitPrice)}/{r.unit})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label>Main Knitting Rate</Label>
              <Select
                value={params.knit.mainKnittingRateKey}
                onValueChange={(v) =>
                  onUpdateParams({ knit: { mainKnittingRateKey: v } })
                }
              >
                <SelectTrigger size="sm" className="text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {knitRates.map((r) => (
                    <SelectItem key={r.rateKey} value={r.rateKey}>
                      {r.itemName} ({fmtUsd(r.unitPrice)}/{r.unit})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {params.knit.ribYarnRateKey && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Rib Yarn Rate</Label>
                <Select
                  value={params.knit.ribYarnRateKey}
                  onValueChange={(v) =>
                    onUpdateParams({ knit: { ribYarnRateKey: v } })
                  }
                >
                  <SelectTrigger size="sm" className="text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {yarnRates.map((r) => (
                      <SelectItem key={r.rateKey} value={r.rateKey}>
                        {r.itemName} ({fmtUsd(r.unitPrice)}/{r.unit})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label>Rib Knitting Rate</Label>
                <Select
                  value={params.knit.ribKnittingRateKey ?? 'knitting_rib_1x1'}
                  onValueChange={(v) =>
                    onUpdateParams({ knit: { ribKnittingRateKey: v } })
                  }
                >
                  <SelectTrigger size="sm" className="text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {knitRates.map((r) => (
                      <SelectItem key={r.rateKey} value={r.rateKey}>
                        {r.itemName} ({fmtUsd(r.unitPrice)}/{r.unit})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Woven Mode Controls */
        <div className="space-y-3.5">
          <div className="space-y-1.5">
            <Label>Woven Consumption Mode</Label>
            <div className="inline-flex h-8 items-center rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] p-0.5 text-xs font-medium">
              {(
                [
                  ['estimate', 'Pre-Marker Estimate'],
                  ['marker', 'CAD Marker'],
                ] as const
              ).map(([m, lbl]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onUpdateParams({ woven: { mode: m } })}
                  className={cn(
                    'h-full rounded-md px-2.5 transition-colors cursor-pointer',
                    params.woven.mode === m
                      ? 'bg-white text-[#0F172A] shadow-2xs'
                      : 'text-[#64748B]',
                  )}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {params.woven.mode === 'estimate' ? (
            <>
              <div className="flex items-start gap-2 rounded-lg border border-[#C7D2FE] bg-[#EEF2FF]/50 px-3 py-2 text-xs text-[#334155]">
                <Info className="mt-0.5 size-3.5 shrink-0 text-[#4F46E5]" />
                <span>
                  Pre-marker rectangle estimate — switch to CAD Marker mode once CAD confirms marker length.
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="woven-eff">Marker Efficiency %</Label>
                  <Input
                    id="woven-eff"
                    type="number"
                    min="50"
                    max="95"
                    value={params.woven.markerEfficiencyPct}
                    onChange={(e) =>
                      onUpdateParams({
                        woven: {
                          markerEfficiencyPct: Math.min(
                            95,
                            Math.max(50, numOr(e.target.value, 82)),
                          ),
                        },
                      })
                    }
                    className="h-8 font-mono text-xs tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="woven-width">Usable Width Override (in)</Label>
                  <Input
                    id="woven-width"
                    type="number"
                    min="20"
                    max="120"
                    placeholder="Auto"
                    value={params.woven.usableWidthInOverride ?? ''}
                    onChange={(e) =>
                      onUpdateParams({
                        woven: {
                          usableWidthInOverride: e.target.value
                            ? Math.min(120, Math.max(20, Number(e.target.value)))
                            : null,
                        },
                      })
                    }
                    className="h-8 font-mono text-xs tabular-nums"
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="marker-len">Marker Length (in)</Label>
                <Input
                  id="marker-len"
                  type="number"
                  step="0.1"
                  placeholder="352.8"
                  value={params.woven.markerLengthIn ?? ''}
                  onChange={(e) =>
                    onUpdateParams({
                      woven: {
                        markerLengthIn: e.target.value
                          ? Math.max(1, Number(e.target.value))
                          : null,
                      },
                    })
                  }
                  className="h-8 font-mono text-xs tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="marker-gpm">Garments / Marker</Label>
                <Input
                  id="marker-gpm"
                  type="number"
                  min="1"
                  placeholder="6"
                  value={params.woven.garmentsPerMarker ?? ''}
                  onChange={(e) =>
                    onUpdateParams({
                      woven: {
                        garmentsPerMarker: e.target.value
                          ? Math.max(1, Math.round(Number(e.target.value)))
                          : null,
                      },
                    })
                  }
                  className="h-8 font-mono text-xs tabular-nums"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Woven Fabric Rate</Label>
              <Select
                value={params.woven.fabricRateKey}
                onValueChange={(v) =>
                  onUpdateParams({ woven: { fabricRateKey: v } })
                }
              >
                <SelectTrigger size="sm" className="text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {wovenRates.map((r) => (
                    <SelectItem key={r.rateKey} value={r.rateKey}>
                      {r.itemName} ({fmtUsd(r.unitPrice)}/{r.unit})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="woven-wastage">Woven Wastage %</Label>
              <Input
                id="woven-wastage"
                type="number"
                min="0"
                max="30"
                value={params.woven.wastagePct}
                onChange={(e) =>
                  onUpdateParams({
                    woven: {
                      wastagePct: Math.min(30, Math.max(0, numOr(e.target.value, 3))),
                    },
                  })
                }
                className="h-8 font-mono text-xs tabular-nums"
              />
            </div>
          </div>
        </div>
      )}

      {/* Commercial, CM & Margin Controls */}
      <div className="space-y-3 border-t border-[#F1F5F9] pt-3.5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label>CM Rate ($/dz)</Label>
            <Select
              value={params.cmRateKey}
              onValueChange={(v) => onUpdateParams({ cmRateKey: v })}
            >
              <SelectTrigger size="sm" className="text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {cmRates.map((r) => (
                  <SelectItem key={r.rateKey} value={r.rateKey}>
                    {r.itemName} ({fmtUsd(r.unitPrice)}/dz)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label htmlFor="cm-override">CM $/dz Override</Label>
            <Input
              id="cm-override"
              type="number"
              step="0.25"
              min="0"
              placeholder="Use rate card"
              value={params.cmPerDzOverride ?? ''}
              onChange={(e) =>
                onUpdateParams({
                  cmPerDzOverride: e.target.value
                    ? Math.max(0, Number(e.target.value))
                    : null,
                })
              }
              className="h-8 font-mono text-xs tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="space-y-1">
            <Label htmlFor="thread-waste" className="text-[11px] text-[#64748B]">
              Thread %
            </Label>
            <Input
              id="thread-waste"
              type="number"
              min="0"
              max="40"
              value={params.threadWastagePct}
              onChange={(e) =>
                onUpdateParams({
                  threadWastagePct: Math.min(40, Math.max(0, numOr(e.target.value, 15))),
                })
              }
              className="h-8 font-mono text-xs tabular-nums"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="trims-waste" className="text-[11px] text-[#64748B]">
              Trims %
            </Label>
            <Input
              id="trims-waste"
              type="number"
              min="0"
              max="20"
              value={params.trimsWastagePct}
              onChange={(e) =>
                onUpdateParams({
                  trimsWastagePct: Math.min(20, Math.max(0, numOr(e.target.value, 3))),
                })
              }
              className="h-8 font-mono text-xs tabular-nums"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="commercial-pct" className="text-[11px] text-[#64748B]">
              Commercial %
            </Label>
            <Input
              id="commercial-pct"
              type="number"
              step="0.5"
              min="0"
              max="20"
              value={params.commercialPct}
              onChange={(e) =>
                onUpdateParams({
                  commercialPct: Math.min(20, Math.max(0, numOr(e.target.value, 5))),
                })
              }
              className="h-8 font-mono text-xs tabular-nums"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="margin-pct" className="text-[11px] text-[#64748B]">
              Margin %
            </Label>
            <Input
              id="margin-pct"
              type="number"
              step="0.5"
              min="0"
              max="50"
              value={params.marginPct}
              onChange={(e) =>
                onUpdateParams({
                  marginPct: Math.min(50, Math.max(0, numOr(e.target.value, 8))),
                })
              }
              className="h-8 font-mono text-xs tabular-nums"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
