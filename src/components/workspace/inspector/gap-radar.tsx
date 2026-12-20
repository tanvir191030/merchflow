'use client';

import { CheckCircle2, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { MissingField } from '@/types/gaps';
import type { ExtractedTechPack } from '@/types/techpack';
import { GapRow } from './gap-row';

export function GapRadar({
  missingFields,
  techPack,
  onApplyOverride,
  onClearOverride,
  onToggleEmail,
  onOpenBuyerEmail,
}: {
  missingFields: MissingField[];
  techPack: ExtractedTechPack;
  onApplyOverride: (fieldKey: string, value: unknown) => void;
  onClearOverride: (fieldKey: string) => void;
  onToggleEmail: (fieldKey: string, included: boolean) => void;
  onOpenBuyerEmail: () => void;
}) {
  const openCount = missingFields.filter((f) => f.status === 'open').length;

  return (
    <section
      id="gap-radar"
      aria-label="Missing-Info Radar"
      className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] px-5 py-3.5">
        <div>
          <h2 className="text-sm font-semibold text-[#0F172A]">
            Missing-Info Radar
          </h2>
          <p className="text-xs text-[#64748B]">
            Cross-checked against 12 Bangladesh RMG pre-production checklist rules
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onOpenBuyerEmail}
          className="border-[#C7D2FE] bg-[#EEF2FF]/60 text-[#4F46E5] hover:bg-[#EEF2FF] hover:text-[#4338CA]"
        >
          <Mail className="size-3.5" />
          Draft Buyer Clarification Email
          {openCount > 0 && (
            <span className="ml-0.5 rounded-full bg-[#4F46E5] px-1.5 py-0.2 font-mono text-[10.5px] text-white">
              {openCount}
            </span>
          )}
        </Button>
      </div>

      {missingFields.length === 0 ? (
        <div className="flex items-center gap-3 px-5 py-6 text-sm text-[#065F46] bg-[#ECFDF5]/40">
          <CheckCircle2 className="size-5 shrink-0 text-[#059669]" />
          <div>
            <p className="font-semibold">All 12 checklist items present</p>
            <p className="text-xs text-[#047857]">
              No missing technical specifications detected in this tech pack.
            </p>
          </div>
        </div>
      ) : (
        <div>
          {missingFields.map((field) => (
            <GapRow
              key={field.fieldKey}
              field={field}
              techPack={techPack}
              onApplyOverride={(v) => onApplyOverride(field.fieldKey, v)}
              onClearOverride={() => onClearOverride(field.fieldKey)}
              onToggleEmail={(inc) => onToggleEmail(field.fieldKey, inc)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
