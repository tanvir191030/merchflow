'use client';

import * as React from 'react';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import {
  OverrideValueSchemas,
  type MissingField,
  type PercentPairOverride,
  type RatioOverride,
} from '@/types/gaps';
import type { ExtractedTechPack } from '@/types/techpack';

const LIGNE_PRESETS = ['14L', '16L', '18L', '20L', '24L'];
const SHRINK_PRESETS: Array<{ label: string; l: number; w: number }> = [
  { label: '3×3%', l: 3, w: 3 },
  { label: '4×4%', l: 4, w: 4 },
  { label: '5×5%', l: 5, w: 5 },
];

export function OverrideInput({
  field,
  techPack,
  onApply,
}: {
  field: MissingField;
  techPack: ExtractedTechPack;
  onApply: (value: unknown) => void;
}) {
  const [error, setError] = React.useState<string | null>(null);

  // 1. percent_pair
  const initPair = (field.overrideValue ??
    field.fallbackValue ?? { lengthPct: 3, widthPct: 3 }) as PercentPairOverride;
  const [lengthPct, setLengthPct] = React.useState(String(initPair.lengthPct ?? 3));
  const [widthPct, setWidthPct] = React.useState(String(initPair.widthPct ?? 3));

  // 2. ligne
  const [ligne, setLigne] = React.useState(
    String(field.overrideValue ?? field.fallbackValue ?? '18L'),
  );

  // 3. ratio
  const initRatio = (field.overrideValue ??
    field.fallbackValue ?? {
      pcsPerCarton: 20,
      ratioType: 'solid',
      assortmentRatio: null,
    }) as RatioOverride;
  const [ratioType, setRatioType] = React.useState<'solid' | 'assorted'>(
    initRatio.ratioType ?? 'solid',
  );
  const [pcsPerCarton, setPcsPerCarton] = React.useState(
    String(initRatio.pcsPerCarton ?? 20),
  );
  const [assortmentRatio, setAssortmentRatio] = React.useState(
    initRatio.assortmentRatio ??
      techPack.orderQuantities.sizeRatio ??
      '2:5:6:5:2',
  );

  // 4. number
  const [numVal, setNumVal] = React.useState(
    String(field.overrideValue ?? field.fallbackValue ?? ''),
  );

  // 5. text
  const [textVal, setTextVal] = React.useState(
    String(field.overrideValue ?? field.fallbackValue ?? ''),
  );

  // 6. pantone_list
  const [pantones, setPantones] = React.useState<
    Array<{ colorway: string; pantone: string }>
  >(() =>
    techPack.colorways.map((c) => ({
      colorway: c.name,
      pantone: c.pantone ?? '',
    })),
  );

  // 7. size_breakdown
  const sizes =
    techPack.measurements.sizes.length > 0
      ? techPack.measurements.sizes
      : ['S', 'M', 'L', 'XL'];
  const colorNames =
    techPack.colorways.length > 0
      ? techPack.colorways.map((c) => c.name)
      : ['Main'];
  const [matrix, setMatrix] = React.useState<Record<string, number>>(() => {
    const m: Record<string, number> = {};
    for (const c of colorNames) {
      for (const s of sizes) {
        const found = techPack.orderQuantities.breakdown.find(
          (b) => b.colorway === c && b.size === s,
        );
        m[`${c}__${s}`] = found?.qty ?? 0;
      }
    }
    return m;
  });

  const validateAndSubmit = (raw: unknown) => {
    const schema = OverrideValueSchemas[field.inputType];
    const parsed = schema.safeParse(raw);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid value');
      return;
    }
    setError(null);
    onApply(parsed.data);
  };

  if (field.inputType === 'percent_pair') {
    return (
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-medium text-[#64748B]">Length %</span>
            <Input
              type="number"
              step="0.5"
              min="0"
              max="15"
              value={lengthPct}
              onChange={(e) => setLengthPct(e.target.value)}
              aria-label="Length shrinkage percent"
              className="h-[30px] w-16 font-mono text-xs tabular-nums"
            />
          </div>
          <span className="text-xs text-[#94A3B8]">×</span>
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-medium text-[#64748B]">Width %</span>
            <Input
              type="number"
              step="0.5"
              min="0"
              max="15"
              value={widthPct}
              onChange={(e) => setWidthPct(e.target.value)}
              aria-label="Width shrinkage percent"
              className="h-[30px] w-16 font-mono text-xs tabular-nums"
            />
          </div>

          <div className="flex items-center gap-1">
            {SHRINK_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setLengthPct(String(p.l));
                  setWidthPct(String(p.w));
                }}
                className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 font-mono text-[11px] text-[#334155] transition-colors hover:border-[#4F46E5] hover:bg-[#EEF2FF] hover:text-[#4F46E5] cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>

          <Button
            type="button"
            size="sm"
            className="h-[30px] px-3 text-xs"
            onClick={() =>
              validateAndSubmit({
                lengthPct: Number(lengthPct),
                widthPct: Number(widthPct),
              })
            }
          >
            <Check className="size-3.5" />
            Apply
          </Button>
        </div>
        {error && <p className="text-xs text-[#E11D48]">{error}</p>}
      </div>
    );
  }

  if (field.inputType === 'ligne') {
    return (
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            {LIGNE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setLigne(preset)}
                className={cn(
                  'rounded-md border px-2 py-1 font-mono text-[11px] font-medium transition-colors cursor-pointer',
                  ligne === preset
                    ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5]'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155] hover:border-[#CBD5E1]',
                )}
              >
                {preset}
              </button>
            ))}
          </div>
          <Input
            value={ligne}
            onChange={(e) => setLigne(e.target.value.toUpperCase())}
            placeholder="18L"
            aria-label="Button ligne size"
            className="h-[30px] w-20 font-mono text-xs uppercase"
          />
          <Button
            type="button"
            size="sm"
            className="h-[30px] px-3 text-xs"
            onClick={() => validateAndSubmit(ligne.trim().toUpperCase())}
          >
            <Check className="size-3.5" />
            Apply
          </Button>
        </div>
        {error && <p className="text-xs text-[#E11D48]">{error}</p>}
      </div>
    );
  }

  if (field.inputType === 'ratio') {
    const ppcNum = Number(pcsPerCarton);
    const ratioParts = assortmentRatio
      .split(':')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n));
    const ratioSum = ratioParts.reduce((a, b) => a + b, 0);
    const ratioMatches =
      ratioType === 'solid' ||
      (/^\d+(:\d+)*$/.test(assortmentRatio.trim()) && ratioSum === ppcNum);

    return (
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex h-[30px] items-center rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] p-0.5 text-[11.5px] font-medium">
            {(['solid', 'assorted'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setRatioType(t);
                  if (t === 'assorted' && ratioSum > 0) {
                    setPcsPerCarton(String(ratioSum));
                  }
                }}
                className={cn(
                  'h-full rounded-md px-2.5 capitalize transition-colors cursor-pointer',
                  ratioType === t
                    ? 'bg-white text-[#0F172A] shadow-2xs'
                    : 'text-[#64748B]',
                )}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-medium text-[#64748B]">
              Pcs/Ctn
            </span>
            <Input
              type="number"
              min="1"
              max="500"
              value={pcsPerCarton}
              onChange={(e) => setPcsPerCarton(e.target.value)}
              aria-label="Pieces per carton"
              className="h-[30px] w-16 font-mono text-xs tabular-nums"
            />
          </div>

          {ratioType === 'assorted' && (
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-medium text-[#64748B]">
                Ratio
              </span>
              <Input
                value={assortmentRatio}
                onChange={(e) => setAssortmentRatio(e.target.value)}
                placeholder="2:5:6:5:2"
                aria-label="Assortment ratio"
                className="h-[30px] w-28 font-mono text-xs"
              />
              <span
                className={cn(
                  'rounded px-1.5 py-0.5 font-mono text-[10.5px] font-semibold tabular-nums',
                  ratioMatches
                    ? 'bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0]'
                    : 'bg-[#FFF1F2] text-[#9F1239] border border-[#FECDD3]',
                )}
              >
                Sum = {ratioSum} {ratioMatches ? '✓' : `≠ ${ppcNum}`}
              </span>
            </div>
          )}

          <Button
            type="button"
            size="sm"
            className="h-[30px] px-3 text-xs"
            onClick={() =>
              validateAndSubmit({
                pcsPerCarton: Math.round(Number(pcsPerCarton)),
                ratioType,
                assortmentRatio:
                  ratioType === 'assorted' ? assortmentRatio.trim() : null,
              })
            }
          >
            <Check className="size-3.5" />
            Apply
          </Button>
        </div>
        {error && <p className="text-xs text-[#E11D48]">{error}</p>}
      </div>
    );
  }

  if (field.inputType === 'number') {
    return (
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex items-center">
            <Input
              type="number"
              value={numVal}
              onChange={(e) => setNumVal(e.target.value)}
              aria-label={field.label}
              className="h-[30px] w-32 pr-12 font-mono text-xs tabular-nums"
            />
            {field.unit && (
              <span className="pointer-events-none absolute right-2.5 font-mono text-[11px] text-[#64748B]">
                {field.unit}
              </span>
            )}
          </div>
          <Button
            type="button"
            size="sm"
            className="h-[30px] px-3 text-xs"
            onClick={() => validateAndSubmit(Number(numVal))}
          >
            <Check className="size-3.5" />
            Apply
          </Button>
        </div>
        {error && <p className="text-xs text-[#E11D48]">{error}</p>}
      </div>
    );
  }

  if (field.inputType === 'pantone_list') {
    return (
      <div className="space-y-2">
        <div className="space-y-1.5">
          {pantones.map((row, idx) => (
            <div key={row.colorway} className="flex items-center gap-2">
              <span className="w-28 truncate text-xs font-medium text-[#334155]">
                {row.colorway}
              </span>
              <Input
                value={row.pantone}
                placeholder="19-4013 TCX"
                onChange={(e) =>
                  setPantones((prev) =>
                    prev.map((p, i) =>
                      i === idx ? { ...p, pantone: e.target.value } : p,
                    ),
                  )
                }
                className="h-[30px] w-36 font-mono text-xs uppercase"
              />
            </div>
          ))}
        </div>
        <Button
          type="button"
          size="sm"
          className="h-[30px] px-3 text-xs"
          onClick={() => validateAndSubmit(pantones)}
        >
          <Check className="size-3.5" />
          Apply Pantones
        </Button>
        {error && <p className="text-xs text-[#E11D48]">{error}</p>}
      </div>
    );
  }

  if (field.inputType === 'size_breakdown') {
    const total = Object.values(matrix).reduce((a, b) => a + b, 0);
    return (
      <div className="space-y-2">
        <div className="overflow-x-auto rounded-lg border border-[#E2E8F0]">
          <table className="w-full text-xs">
            <thead className="bg-[#F8FAFC]">
              <tr>
                <th className="px-2 py-1.5 text-left text-[11px] font-semibold text-[#64748B]">
                  Colorway
                </th>
                {sizes.map((s) => (
                  <th
                    key={s}
                    className="px-1.5 py-1.5 text-center font-mono text-[11px] font-semibold text-[#64748B]"
                  >
                    {s}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {colorNames.map((c) => (
                <tr key={c}>
                  <td className="px-2 py-1 font-medium text-[#0F172A]">{c}</td>
                  {sizes.map((s) => {
                    const key = `${c}__${s}`;
                    return (
                      <td key={key} className="px-1 py-1">
                        <Input
                          type="number"
                          min="0"
                          value={matrix[key] ?? 0}
                          onChange={(e) =>
                            setMatrix((prev) => ({
                              ...prev,
                              [key]: Math.max(0, Math.round(Number(e.target.value) || 0)),
                            }))
                          }
                          className="h-7 w-16 px-1.5 text-right font-mono text-xs tabular-nums"
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-xs text-[#64748B]">
            Total: <strong className="text-[#0F172A]">{total.toLocaleString('en-US')} pcs</strong>
          </span>
          <Button
            type="button"
            size="sm"
            className="h-[30px] px-3 text-xs"
            onClick={() => {
              const rows: Array<{ colorway: string; size: string; qty: number }> = [];
              for (const c of colorNames) {
                for (const s of sizes) {
                  rows.push({ colorway: c, size: s, qty: matrix[`${c}__${s}`] ?? 0 });
                }
              }
              validateAndSubmit(rows);
            }}
          >
            <Check className="size-3.5" />
            Apply Breakdown
          </Button>
        </div>
        {error && <p className="text-xs text-[#E11D48]">{error}</p>}
      </div>
    );
  }

  // text default
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={textVal}
          onChange={(e) => setTextVal(e.target.value)}
          placeholder={`Enter ${field.label.toLowerCase()}…`}
          aria-label={field.label}
          className="h-[30px] min-w-[200px] flex-1 text-xs"
        />
        <Button
          type="button"
          size="sm"
          className="h-[30px] px-3 text-xs"
          onClick={() => validateAndSubmit(textVal.trim())}
        >
          <Check className="size-3.5" />
          Apply
        </Button>
      </div>
      {error && <p className="text-xs text-[#E11D48]">{error}</p>}
    </div>
  );
}
