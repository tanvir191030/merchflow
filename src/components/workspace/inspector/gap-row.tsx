'use client';

import { format, isValid, parseISO } from 'date-fns';
import { RotateCcw } from 'lucide-react';
import { SeverityBadge } from '@/components/shared/severity-badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { DEPARTMENTS } from '@/lib/constants';
import { cn } from '@/lib/utils';
import type { MissingField, PercentPairOverride, RatioOverride } from '@/types/gaps';
import type { ExtractedTechPack } from '@/types/techpack';
import { OverrideInput } from './override-input';

function formatOverrideValue(field: MissingField): string {
  const v = field.overrideValue;
  if (v === null || v === undefined) return '—';
  if (field.inputType === 'percent_pair') {
    const p = v as PercentPairOverride;
    return `${p.lengthPct}% L × ${p.widthPct}% W`;
  }
  if (field.inputType === 'ratio') {
    const r = v as RatioOverride;
    return r.ratioType === 'assorted' && r.assortmentRatio
      ? `${r.pcsPerCarton} pcs/ctn · Assorted (${r.assortmentRatio})`
      : `${r.pcsPerCarton} pcs/ctn · Solid`;
  }
  if (typeof v === 'string' || typeof v === 'number') {
    return `${v}${field.unit && !String(v).endsWith(field.unit) ? ` ${field.unit}` : ''}`;
  }
  return JSON.stringify(v);
}

export function GapRow({
  field,
  techPack,
  onApplyOverride,
  onClearOverride,
  onToggleEmail,
}: {
  field: MissingField;
  techPack: ExtractedTechPack;
  onApplyOverride: (value: unknown) => void;
  onClearOverride: () => void;
  onToggleEmail: (included: boolean) => void;
}) {
  const isOverridden = field.status === 'overridden';
  const deptTitle =
    DEPARTMENTS.find((d) => d.key === field.department)?.title ??
    field.department;

  const accentColor = isOverridden
    ? 'bg-[#059669]'
    : field.severity === 'critical'
      ? 'bg-[#E11D48]'
      : 'bg-[#D97706]';

  const updatedTime =
    field.overriddenAt && isValid(parseISO(field.overriddenAt))
      ? format(parseISO(field.overriddenAt), 'HH:mm')
      : null;

  const checkboxId = `email-gap-${field.fieldKey}`;

  return (
    <div className="relative border-b border-[#F1F5F9] p-4 pl-5 last:border-b-0">
      {/* 3px vertical left severity bar */}
      <span
        aria-hidden="true"
        className={cn('absolute inset-y-3 left-0 w-[3px] rounded-r-full', accentColor)}
      />

      {/* Row Top */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <SeverityBadge
            severity={isOverridden ? 'resolved' : field.severity}
            label={isOverridden ? 'OVERRIDDEN ✓' : undefined}
          />
          <h3 className="text-sm font-semibold text-[#0F172A]">{field.label}</h3>
          <span className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#475569]">
            {deptTitle}
          </span>
          {field.impactsCosting && (
            <span className="rounded-md border border-[#C7D2FE] bg-[#EEF2FF] px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#4F46E5]">
              Impacts FOB
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Checkbox
            id={checkboxId}
            checked={!isOverridden && field.includeInBuyerEmail}
            disabled={isOverridden}
            onCheckedChange={(checked) => onToggleEmail(Boolean(checked))}
          />
          <Label
            htmlFor={checkboxId}
            className="text-xs font-normal text-[#64748B] cursor-pointer"
          >
            Ask in Buyer Email
          </Label>
        </div>
      </div>

      {/* Status / Fallback Callout */}
      {isOverridden ? (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5]/60 px-3 py-2">
          <div className="text-xs text-[#065F46]">
            <span className="font-semibold">Confirmed override:</span>{' '}
            <span className="font-mono font-semibold">
              {formatOverrideValue(field)}
            </span>
            {updatedTime && (
              <span className="ml-2 font-mono text-[11px] text-[#059669]">
                · Updated {updatedTime}
              </span>
            )}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClearOverride}
            className="h-7 px-2 text-xs text-[#065F46] hover:bg-[#D1FAE5]"
          >
            <RotateCcw className="size-3.5" />
            Undo
          </Button>
        </div>
      ) : (
        <div className="mt-2 space-y-2.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px]">
            <span className="text-[#64748B]">{field.reason}.</span>
            <span className="rounded bg-[#FFFBEB] px-1.5 py-0.5 text-[11.5px] font-medium text-[#92400E] border border-[#FDE68A]">
              Fallback active: {field.fallbackLabel}
            </span>
          </div>

          <OverrideInput
            field={field}
            techPack={techPack}
            onApply={onApplyOverride}
          />
        </div>
      )}
    </div>
  );
}
