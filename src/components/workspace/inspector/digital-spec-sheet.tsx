'use client';

import * as React from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { MonoNumber } from '@/components/shared/mono-number';
import { fmtInt } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { MissingField } from '@/types/gaps';
import type { ExtractedTechPack } from '@/types/techpack';
import { PoloFlatSketch } from './polo-flat-sketch';

type SheetPage = 'cover' | 'fabric' | 'pom' | 'trims';

const COLOR_SWATCH_MAP: Record<string, string> = {
  'dark navy': '#1B2A4A',
  navy: '#1E293B',
  'bright white': '#FFFFFF',
  white: '#FFFFFF',
  black: '#0F172A',
  charcoal: '#334155',
  'sky blue': '#7DD3FC',
};

function swatchColor(name: string): string {
  return COLOR_SWATCH_MAP[name.toLowerCase()] ?? '#CBD5E1';
}

export function DigitalSpecSheet({
  techPack,
  effectiveTechPack,
  missingFields,
  activePage,
}: {
  techPack: ExtractedTechPack;
  effectiveTechPack: ExtractedTechPack;
  missingFields: MissingField[];
  activePage: number;
}) {
  const [sheet, setSheet] = React.useState<SheetPage>('cover');

  // Sync external p.# clicks to matching sheet tab
  React.useEffect(() => {
    if (activePage <= 2) setSheet('cover');
    else if (activePage <= 5) setSheet('fabric');
    else if (activePage <= 8) setSheet('pom');
    else setSheet('trims');
  }, [activePage]);

  const baseSize = techPack.measurements.baseSize ?? 'L';
  const getPom = (key: string) =>
    techPack.measurements.points.find((p) => p.key === key)?.values[baseSize] ??
    null;

  const shrinkageGap = missingFields.find((f) => f.fieldKey === 'shrinkage');
  const buttonGap = missingFields.find((f) => f.fieldKey === 'button_ligne');
  const packingGap = missingFields.find((f) => f.fieldKey === 'packing_ratio');

  const tabs: Array<{ key: SheetPage; label: string }> = [
    { key: 'cover', label: 'p.1 Cover & Sketch' },
    { key: 'fabric', label: 'p.3 Fabric & Swatches' },
    { key: 'pom', label: 'p.6–7 POM Chart' },
    { key: 'trims', label: 'p.9–15 Trims & Pack' },
  ];

  return (
    <div className="flex h-full flex-col bg-white">
      {/* Sub-page selector */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setSheet(t.key)}
            className={cn(
              'shrink-0 rounded-md px-2.5 py-1 font-mono text-[11px] font-medium transition-colors cursor-pointer',
              sheet === t.key
                ? 'bg-white text-[#4F46E5] shadow-2xs border border-[#C7D2FE]'
                : 'text-[#64748B] hover:text-[#0F172A]',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Sheet Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {sheet === 'cover' && (
          <>
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-[#4F46E5]">
                  {techPack.meta.styleNo ?? 'STYLE'}
                </span>
                <span className="font-mono text-[11px] text-[#64748B]">
                  {techPack.meta.techPackVersion ?? 'v1.0'} ·{' '}
                  {techPack.meta.pageCount ?? 18} pages
                </span>
              </div>
              <p className="mt-1 text-sm font-semibold text-[#0F172A]">
                {techPack.meta.styleName}
              </p>
              <p className="mt-0.5 text-xs text-[#64748B]">
                {techPack.meta.buyer} · {techPack.meta.season} ·{' '}
                {techPack.orderQuantities.incoterm}
              </p>
            </div>

            <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white p-2">
              <PoloFlatSketch
                styleNo={techPack.meta.styleNo ?? 'NW-PL-2611'}
                baseSize={baseSize}
                bodyLength={getPom('body_length')}
                halfChest={getPom('half_chest')}
                sleeveLength={getPom('sleeve_length')}
                shoulderWidth={getPom('shoulder_width')}
              />
            </div>

            {/* Highlighted Missing Spec Callouts */}
            <div className="space-y-2">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                Sheet Audit Callouts
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {[
                  {
                    label: 'Shrinkage %',
                    gap: shrinkageGap,
                    confirmed:
                      effectiveTechPack.shrinkage.lengthPct !== null
                        ? `${effectiveTechPack.shrinkage.lengthPct}% × ${effectiveTechPack.shrinkage.widthPct}%`
                        : null,
                  },
                  {
                    label: 'Button Ligne',
                    gap: buttonGap,
                    confirmed:
                      effectiveTechPack.trims.find((t) => t.category === 'button')
                        ?.size ?? null,
                  },
                  {
                    label: 'Pcs / Carton',
                    gap: packingGap,
                    confirmed: effectiveTechPack.packing.pcsPerCarton
                      ? `${effectiveTechPack.packing.pcsPerCarton} (${effectiveTechPack.packing.ratioType ?? 'solid'})`
                      : null,
                  },
                ].map((c) => {
                  const isOpen = c.gap?.status === 'open';
                  return (
                    <div
                      key={c.label}
                      className={cn(
                        'rounded-lg border p-2.5 text-xs',
                        isOpen
                          ? 'border-dashed border-[#FECDD3] bg-[#FFF1F2]/70 text-[#9F1239]'
                          : 'border-[#A7F3D0] bg-[#ECFDF5]/60 text-[#065F46]',
                      )}
                    >
                      <div className="flex items-center gap-1 font-semibold">
                        {isOpen ? (
                          <AlertCircle className="size-3.5 shrink-0 text-[#E11D48]" />
                        ) : (
                          <CheckCircle2 className="size-3.5 shrink-0 text-[#059669]" />
                        )}
                        <span>{c.label}</span>
                      </div>
                      <p className="mt-1 font-mono text-[10.5px]">
                        {isOpen
                          ? 'NOT SPECIFIED ON SHEET'
                          : `Confirmed: ${c.confirmed ?? 'OK'}`}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {sheet === 'fabric' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                Colorway Swatches
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {techPack.colorways.map((cw) => (
                  <div
                    key={cw.name}
                    className="flex items-center gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3"
                  >
                    <span
                      className="size-10 shrink-0 rounded-lg border border-[#CBD5E1] shadow-2xs"
                      style={{ backgroundColor: swatchColor(cw.name) }}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#0F172A]">
                        {cw.name}
                      </p>
                      <p className="font-mono text-[11px] text-[#4F46E5]">
                        {cw.pantone ?? 'Pantone Missing'}
                      </p>
                      <p className="font-mono text-[11px] tabular-nums text-[#64748B]">
                        {cw.orderQty !== null ? `${fmtInt(cw.orderQty)} pcs` : '—'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                Fabric Quality Sheet
              </p>
              {techPack.fabrics.map((fab, i) => (
                <div
                  key={`${fab.role}-${i}`}
                  className="rounded-lg border border-[#E2E8F0] bg-white p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold uppercase text-[#4F46E5]">
                      {fab.role}
                    </span>
                    <MonoNumber className="font-semibold text-[#0F172A]">
                      {fab.gsm ?? '—'} GSM · {fab.usableWidth ?? '—'}{' '}
                      {fab.usableWidthUnit ?? 'cm'}
                    </MonoNumber>
                  </div>
                  <p className="font-medium text-[#0F172A]">{fab.description}</p>
                  <p className="text-[#64748B]">
                    {fab.composition} · Yarn {fab.yarnCount ?? '—'}
                  </p>
                </div>
              ))}
            </div>

            <div
              className={cn(
                'rounded-lg border p-3 text-xs',
                shrinkageGap?.status === 'open'
                  ? 'border-dashed border-[#FECDD3] bg-[#FFF1F2]/70'
                  : 'border-[#A7F3D0] bg-[#ECFDF5]/60',
              )}
            >
              <p className="font-semibold text-[#0F172A]">
                Shrinkage Specification
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-[#64748B]">
                {shrinkageGap?.status === 'open'
                  ? 'NOT SPECIFIED ON SHEET — Radar using provisional 5% × 5%'
                  : `Overridden: ${effectiveTechPack.shrinkage.lengthPct}% L × ${effectiveTechPack.shrinkage.widthPct}% W`}
              </p>
            </div>
          </div>
        )}

        {sheet === 'pom' && (
          <div className="overflow-x-auto rounded-lg border border-[#E2E8F0]">
            <table className="w-full text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0]">
                <tr>
                  <th className="px-2.5 py-2 text-left font-semibold text-[#64748B]">
                    POM ({techPack.measurements.unit})
                  </th>
                  {techPack.measurements.sizes.map((sz) => (
                    <th
                      key={sz}
                      className={cn(
                        'px-2 py-2 text-right font-mono font-semibold',
                        sz === baseSize
                          ? 'bg-[#EEF2FF] text-[#4F46E5]'
                          : 'text-[#64748B]',
                      )}
                    >
                      {sz}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {techPack.measurements.points.map((pt, idx) => (
                  <tr key={`${pt.key}-${idx}`}>
                    <td className="px-2.5 py-1.5 text-[#334155]">
                      <span className="mr-1.5 font-mono font-semibold text-[#64748B]">
                        {pt.code ?? '·'}
                      </span>
                      {pt.description}
                    </td>
                    {techPack.measurements.sizes.map((sz) => (
                      <td
                        key={sz}
                        className={cn(
                          'px-2 py-1.5 text-right font-mono tabular-nums',
                          sz === baseSize
                            ? 'bg-[#EEF2FF]/60 font-semibold text-[#4F46E5]'
                            : 'text-[#0F172A]',
                        )}
                      >
                        {pt.values[sz] ?? '—'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {sheet === 'trims' && (
          <div className="space-y-3 text-xs">
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                Extracted Trims &amp; Accessories
              </p>
              {techPack.trims.map((t, idx) => (
                <div
                  key={`${t.category}-${idx}`}
                  className={cn(
                    'flex items-center justify-between gap-2 rounded-lg border px-3 py-2',
                    t.category === 'button' && !t.size
                      ? 'border-dashed border-[#FECDD3] bg-[#FFF1F2]/60'
                      : 'border-[#E2E8F0] bg-white',
                  )}
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#0F172A]">{t.name}</p>
                    <p className="truncate text-[11px] text-[#64748B]">
                      {t.placement ?? t.category}
                    </p>
                  </div>
                  <span
                    className={cn(
                      'shrink-0 rounded px-1.5 py-0.5 font-mono text-[11px]',
                      t.category === 'button' && !t.size
                        ? 'bg-[#FFF1F2] font-semibold text-[#9F1239]'
                        : 'bg-[#F1F5F9] text-[#334155]',
                    )}
                  >
                    {t.size ?? 'MISSING'}
                  </span>
                </div>
              ))}
            </div>

            <div
              className={cn(
                'rounded-lg border p-3 space-y-1',
                packingGap?.status === 'open'
                  ? 'border-dashed border-[#FECDD3] bg-[#FFF1F2]/70'
                  : 'border-[#A7F3D0] bg-[#ECFDF5]/60',
              )}
            >
              <p className="font-semibold text-[#0F172A]">Carton Packing Spec</p>
              <p className="text-[#334155]">{techPack.packing.method ?? '—'}</p>
              <p className="font-mono text-[11px] text-[#64748B]">
                {packingGap?.status === 'open'
                  ? 'Pcs/Carton & Ratio: NOT SPECIFIED ON SHEET'
                  : `Confirmed: ${effectiveTechPack.packing.pcsPerCarton} pcs/ctn (${effectiveTechPack.packing.ratioType ?? 'solid'}${
                      effectiveTechPack.packing.assortmentRatio
                        ? ` · ${effectiveTechPack.packing.assortmentRatio}`
                        : ''
                    })`}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
