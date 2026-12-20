import type { Severity } from '@/types/common';
import type {
  ChecklistItem,
  MissingField,
  Overrides,
  PantoneListOverride,
  PercentPairOverride,
  RatioOverride,
  SizeBreakdownOverride,
} from '@/types/gaps';
import type { ExtractedTechPack } from '@/types/techpack';
import { deriveShadeDepth, GSM_FALLBACKS } from './constants';
import { exists, isMissing, selectAll, setAll } from './json-path';

function describeFallback(item: ChecklistItem, techPack: ExtractedTechPack): string {
  if (item.defaultValue === null || item.defaultValue === undefined) {
    return 'No fallback — not used in costing';
  }

  if (item.fieldKey === 'shrinkage') {
    const v = item.defaultValue as PercentPairOverride;
    return `Using ${v.lengthPct}% length × ${v.widthPct}% width until confirmed`;
  }

  if (item.fieldKey === 'button_ligne') {
    const v = String(item.defaultValue);
    return `Costed at ${v} (rate key button_poly_4h_${v.toLowerCase()}) until confirmed`;
  }

  if (item.fieldKey === 'packing_ratio') {
    const v = item.defaultValue as RatioOverride;
    return `Costed at ${v.pcsPerCarton} pcs/carton, ${v.ratioType} pack until confirmed`;
  }

  if (item.fieldKey === 'fabric_gsm') {
    const mainFabric = techPack.fabrics.find((f) => f.role === 'main');
    const construction = mainFabric?.construction ?? 'other';
    const g = GSM_FALLBACKS[construction] ?? Number(item.defaultValue);
    return `Using construction default ${g} GSM`;
  }

  if (typeof item.defaultValue === 'number') {
    return `Using fallback ${item.defaultValue}${item.unit ? ` ${item.unit}` : ''} until confirmed`;
  }

  return `Using fallback ${String(item.defaultValue)} until confirmed`;
}

export function detectGaps(
  techPack: ExtractedTechPack,
  checklist: ChecklistItem[],
  overrides: Overrides,
  previousMissingFields?: MissingField[],
): MissingField[] {
  const prevEmailFlags = new Map<string, boolean>(
    (previousMissingFields ?? []).map((f) => [f.fieldKey, f.includeInBuyerEmail]),
  );

  const sorted = [...checklist]
    .filter((item) => item.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const gaps: MissingField[] = [];

  for (const item of sorted) {
    // 1. Garment type filter
    if (item.garmentType !== 'both' && item.garmentType !== techPack.meta.garmentType) {
      continue;
    }

    // 2. Conditional applicability
    if (item.appliesWhen !== null && !exists(techPack, item.appliesWhen.exists)) {
      continue;
    }

    // 3. Evaluate all JSON paths
    let anyMissing = false;
    let zeroMatchesOnMissingPath = false;

    for (const path of item.jsonPaths) {
      const matches = selectAll(techPack, path);
      if (matches.length === 0) {
        anyMissing = true;
        zeroMatchesOnMissingPath = true;
      } else if (matches.some(isMissing)) {
        anyMissing = true;
      }
    }

    if (!anyMissing) continue;

    // 4. Build MissingField
    const override = overrides[item.fieldKey];
    const reason = zeroMatchesOnMissingPath
      ? `${item.label} not found in tech pack`
      : `${item.label} is blank or unreadable`;

    let fallbackValue = item.defaultValue ?? null;
    if (item.fieldKey === 'fabric_gsm') {
      const mainFabric = techPack.fabrics.find((f) => f.role === 'main');
      const construction = mainFabric?.construction ?? 'other';
      fallbackValue = GSM_FALLBACKS[construction] ?? fallbackValue;
    }

    gaps.push({
      fieldKey: item.fieldKey,
      label: item.label,
      severity: item.severity,
      department: item.department,
      jsonPaths: item.jsonPaths,
      inputType: item.inputType,
      unit: item.unit,
      reason,
      impactsCosting: item.impactsCosting,
      fallbackValue,
      fallbackLabel: describeFallback(item, techPack),
      status: override ? 'overridden' : 'open',
      overrideValue: override ? override.value : null,
      overriddenAt: override ? override.at : null,
      buyerQuestion: item.buyerQuestion,
      includeInBuyerEmail: prevEmailFlags.get(item.fieldKey) ?? true,
    });
  }

  return gaps;
}

export interface FallbackUsed {
  fieldKey: string;
  severity: Severity;
}

/**
 * Returns a deep-cloned effective ExtractedTechPack with overrides & costing fallbacks applied,
 * plus the list of open fallbacks that were applied. Never mutates input techPack.
 */
export function applyOverrides(
  techPack: ExtractedTechPack,
  missingFields: MissingField[],
): [ExtractedTechPack, FallbackUsed[]] {
  let tp = structuredClone(techPack);
  const fallbacksUsed: FallbackUsed[] = [];

  for (const field of missingFields) {
    const isOverridden = field.status === 'overridden';
    if (!isOverridden && !field.impactsCosting) {
      // Non-costing gaps do not inject fallback values into the effective tech pack
      continue;
    }

    const value = isOverridden ? field.overrideValue : field.fallbackValue;
    if (value === null || value === undefined) continue;

    if (!isOverridden) {
      fallbacksUsed.push({ fieldKey: field.fieldKey, severity: field.severity });
    }

    switch (field.inputType) {
      case 'percent_pair': {
        const pair = value as PercentPairOverride;
        tp = setAll(tp, 'shrinkage.lengthPct', pair.lengthPct);
        tp = setAll(tp, 'shrinkage.widthPct', pair.widthPct);
        break;
      }
      case 'number':
      case 'text': {
        if (field.jsonPaths[0]) {
          tp = setAll(tp, field.jsonPaths[0], value);
        }
        break;
      }
      case 'ligne': {
        tp = setAll(tp, 'trims[category=button].size', String(value), {
          onlyIfMissing: true,
        });
        break;
      }
      case 'ratio': {
        const r = value as RatioOverride;
        tp.packing.pcsPerCarton = r.pcsPerCarton;
        tp.packing.ratioType = r.ratioType;
        tp.packing.assortmentRatio = r.assortmentRatio;
        break;
      }
      case 'pantone_list': {
        const entries = value as PantoneListOverride;
        for (const item of entries) {
          const target = tp.colorways.find(
            (c) => c.name.toLowerCase() === item.colorway.toLowerCase(),
          );
          if (target) {
            target.pantone = item.pantone;
            target.shadeDepth = deriveShadeDepth({
              name: target.name,
              pantone: target.pantone,
              shadeDepth: null,
            });
          }
        }
        break;
      }
      case 'size_breakdown': {
        const rows = value as SizeBreakdownOverride;
        tp.orderQuantities.breakdown = rows.map((r) => ({
          colorway: r.colorway,
          size: r.size,
          qty: Math.max(0, Math.round(r.qty)),
        }));
        const total = tp.orderQuantities.breakdown.reduce((s, r) => s + r.qty, 0);
        tp.orderQuantities.totalQty = total;

        // Recompute colorway sums
        const byColor = new Map<string, number>();
        for (const row of tp.orderQuantities.breakdown) {
          const k = row.colorway.toLowerCase();
          byColor.set(k, (byColor.get(k) ?? 0) + row.qty);
        }
        for (const cw of tp.colorways) {
          const sum = byColor.get(cw.name.toLowerCase());
          if (sum !== undefined) cw.orderQty = sum;
        }
        break;
      }
    }
  }

  return [tp, fallbacksUsed];
}
