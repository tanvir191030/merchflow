import 'server-only';
import { format } from 'date-fns';
import type { CostingParamsPatch, StylePatch } from '@/types/api';
import { CostingParamsSchema, type CostingParams } from '@/types/costing';
import type { StyleRecord } from '@/types/db';
import { OverrideValueSchemas } from '@/types/gaps';
import type { ExtractedTechPack } from '@/types/techpack';
import { AppError } from './api';
import { buildBuyerEmail } from './buyer-email';
import {
  buildCostingInput,
  createDefaultCostingParams,
  snapshotRates,
} from './costing-input-builder';
import { buildDepartmentPayloads } from './department-splitter';
import { getServerEnv } from './env';
import { applyOverrides, detectGaps } from './gap-radar';
import { computeCosting } from './merchandising-math';
import { getRepo } from './repo';

function fallbackStyleNo(): string {
  const datePart = format(new Date(), 'yyyyMMdd');
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, 'X');
  return `UNSET-${datePart}-${rand}`;
}

export function deriveColumns(
  style: Pick<
    StyleRecord,
    'extractedData' | 'missingFields' | 'costingResult' | 'styleNo'
  >,
): Pick<
  StyleRecord,
  | 'fobPerPc'
  | 'orderQty'
  | 'criticalGapCount'
  | 'warningGapCount'
  | 'styleNo'
  | 'buyer'
  | 'styleName'
  | 'season'
  | 'garmentType'
  | 'productCategory'
> {
  const [effectiveTp] = applyOverrides(style.extractedData, style.missingFields);
  const openCritical = style.missingFields.filter(
    (f) => f.severity === 'critical' && f.status === 'open',
  ).length;
  const openWarning = style.missingFields.filter(
    (f) => f.severity === 'warning' && f.status === 'open',
  ).length;

  const fobPerPc =
    style.costingResult && !style.costingResult.blocked
      ? style.costingResult.cost.fobPerPc
      : null;

  return {
    fobPerPc,
    orderQty: effectiveTp.orderQuantities.totalQty,
    criticalGapCount: openCritical,
    warningGapCount: openWarning,
    styleNo: effectiveTp.meta.styleNo || style.styleNo || fallbackStyleNo(),
    buyer: effectiveTp.meta.buyer,
    styleName: effectiveTp.meta.styleName,
    season: effectiveTp.meta.season,
    garmentType: effectiveTp.meta.garmentType,
    productCategory: effectiveTp.meta.productCategory,
  };
}

function mergeCostingParams(
  existing: CostingParams,
  patch: CostingParamsPatch,
): CostingParams {
  const merged: CostingParams = {
    ...existing,
    ...(patch.baseSize !== undefined ? { baseSize: patch.baseSize } : {}),
    knit: patch.knit
      ? {
          ...existing.knit,
          ...patch.knit,
          allowancesCm: patch.knit.allowancesCm
            ? { ...existing.knit.allowancesCm, ...patch.knit.allowancesCm }
            : existing.knit.allowancesCm,
        }
      : existing.knit,
    woven: patch.woven
      ? {
          ...existing.woven,
          ...patch.woven,
          allowancesIn: patch.woven.allowancesIn
            ? { ...existing.woven.allowancesIn, ...patch.woven.allowancesIn }
            : existing.woven.allowancesIn,
        }
      : existing.woven,
    ...(patch.trimsWastagePct !== undefined
      ? { trimsWastagePct: patch.trimsWastagePct }
      : {}),
    ...(patch.threadWastagePct !== undefined
      ? { threadWastagePct: patch.threadWastagePct }
      : {}),
    ...(patch.trimLines !== undefined ? { trimLines: patch.trimLines } : {}),
    ...(patch.cmRateKey !== undefined ? { cmRateKey: patch.cmRateKey } : {}),
    ...(patch.cmPerDzOverride !== undefined
      ? { cmPerDzOverride: patch.cmPerDzOverride }
      : {}),
    ...(patch.commercialPct !== undefined
      ? { commercialPct: patch.commercialPct }
      : {}),
    ...(patch.marginPct !== undefined ? { marginPct: patch.marginPct } : {}),
  };

  return CostingParamsSchema.parse(merged);
}

export async function createStyleFromTechPack(
  tp: ExtractedTechPack,
  meta: {
    source: 'upload' | 'demo';
    techpackPath: string | null;
    techpackFileName: string | null;
    extractionModel: string | null;
    extractionMs: number | null;
  },
): Promise<StyleRecord> {
  const repo = getRepo();
  const env = getServerEnv();
  const now = new Date().toISOString();

  const [rates, checklist, contacts] = await Promise.all([
    repo.listRates({ activeOnly: true }),
    repo.listChecklist(),
    repo.listContacts({ activeOnly: true }),
  ]);

  const costingParams = createDefaultCostingParams(tp, rates, now);
  const missingFields = detectGaps(tp, checklist, {});
  const costingInput = buildCostingInput({
    techPack: tp,
    missingFields,
    params: costingParams,
  });
  const costingResult = computeCosting(costingInput, () => now);

  const buyerContact = contacts.find(
    (c) => c.department === 'buyer_clarification' && c.isActive,
  );
  const [effectiveTp] = applyOverrides(tp, missingFields);
  const emailDraft = buildBuyerEmail({
    techPack: effectiveTp,
    missingFields,
    factoryName: env.FACTORY_NAME,
    buyerContactName: buyerContact?.contactName,
  });
  const buyerEmail = {
    subject: emailDraft.subject,
    bodyText: emailDraft.bodyText,
    edited: false,
  };

  const styleNo = tp.meta.styleNo || fallbackStyleNo();

  const draftBase = {
    id: 'pending',
    styleNo,
    buyer: tp.meta.buyer,
    styleName: tp.meta.styleName,
    season: tp.meta.season,
  };

  const departmentDrafts = buildDepartmentPayloads({
    style: draftBase,
    techPack: effectiveTp,
    missingFields,
    costing: costingResult,
    buyerEmail,
    contacts,
    factoryName: env.FACTORY_NAME,
  });

  const derived = deriveColumns({
    extractedData: tp,
    missingFields,
    costingResult,
    styleNo,
  });

  const created = await repo.createStyle({
    ...derived,
    status: 'extracted',
    source: meta.source,
    techpackPath: meta.techpackPath,
    techpackFileName: meta.techpackFileName,
    extractedData: tp,
    missingFields,
    overrides: {},
    costingParams,
    costingResult,
    costingSheetPath: null,
    buyerEmail,
    departmentDrafts,
    extractionModel: meta.extractionModel,
    extractionMs: meta.extractionMs,
  });

  if (meta.techpackPath && repo.bindFileToStyle) {
    repo.bindFileToStyle(meta.techpackPath, created.id);
  }

  return created;
}

export async function recomputeAndSave(
  style: StyleRecord,
  changes: StylePatch,
): Promise<StyleRecord> {
  const repo = getRepo();
  const env = getServerEnv();
  const now = new Date().toISOString();

  const [checklist, contacts] = await Promise.all([
    repo.listChecklist(),
    repo.listContacts({ activeOnly: true }),
  ]);

  const checklistByKey = new Map(checklist.map((c) => [c.fieldKey, c]));
  const nextOverrides = structuredClone(style.overrides);
  const overrideLogs: Array<{
    eventType: 'override_applied' | 'override_cleared';
    fieldKey: string;
    value: unknown;
  }> = [];

  // 1. Validate & apply overrides
  if (changes.overrides) {
    for (const [fieldKey, entry] of Object.entries(changes.overrides)) {
      const rule = checklistByKey.get(fieldKey);
      if (!rule) {
        throw new AppError(
          'VALIDATION_ERROR',
          `Unknown checklist fieldKey "${fieldKey}"`,
        );
      }

      if (entry === null) {
        if (fieldKey in nextOverrides) {
          delete nextOverrides[fieldKey];
          overrideLogs.push({
            eventType: 'override_cleared',
            fieldKey,
            value: null,
          });
        }
      } else {
        const validator = OverrideValueSchemas[rule.inputType];
        const parsed = validator.parse(entry.value);
        nextOverrides[fieldKey] = {
          value: parsed,
          note: entry.note ?? null,
          at: now,
        };
        overrideLogs.push({
          eventType: 'override_applied',
          fieldKey,
          value: parsed,
        });
      }
    }
  }

  // 2. Refresh rates / merge params
  let nextParams = structuredClone(style.costingParams);
  let ratesRefreshed = false;
  if (changes.refreshRates) {
    const activeRates = await repo.listRates({ activeOnly: true });
    nextParams = {
      ...nextParams,
      rateSnapshot: snapshotRates(activeRates, now),
    };
    ratesRefreshed = true;
  }

  if (changes.params) {
    nextParams = mergeCostingParams(nextParams, changes.params);
  }

  // 3. Recompute gaps (+ apply includeInBuyerEmail flags)
  let nextMissingFields = detectGaps(
    style.extractedData,
    checklist,
    nextOverrides,
    style.missingFields,
  );

  if (changes.missingFieldFlags) {
    nextMissingFields = nextMissingFields.map((f) => {
      const flag = changes.missingFieldFlags?.[f.fieldKey];
      return flag ? { ...f, includeInBuyerEmail: flag.includeInBuyerEmail } : f;
    });
  }

  // 4. Recompute costing
  const costingInput = buildCostingInput({
    techPack: style.extractedData,
    missingFields: nextMissingFields,
    params: nextParams,
  });
  const nextCosting = computeCosting(costingInput, () => now);
  const [effectiveTp] = applyOverrides(style.extractedData, nextMissingFields);

  // 5. Buyer email (preserve if edited)
  const buyerContact = contacts.find(
    (c) => c.department === 'buyer_clarification' && c.isActive,
  );
  let nextBuyerEmail = changes.buyerEmail ?? style.buyerEmail;
  if (!nextBuyerEmail || !nextBuyerEmail.edited) {
    const generated = buildBuyerEmail({
      techPack: effectiveTp,
      missingFields: nextMissingFields,
      factoryName: env.FACTORY_NAME,
      buyerContactName: buyerContact?.contactName,
    });
    nextBuyerEmail = {
      subject: generated.subject,
      bodyText: generated.bodyText,
      edited: false,
    };
  }

  // 6. Department payloads (respect previous or incoming drafts where edited === true)
  const previousDrafts = changes.departmentDrafts ?? style.departmentDrafts;
  const nextDepartmentDrafts = buildDepartmentPayloads({
    style,
    techPack: effectiveTp,
    missingFields: nextMissingFields,
    costing: nextCosting,
    buyerEmail: nextBuyerEmail,
    contacts,
    factoryName: env.FACTORY_NAME,
    previous: previousDrafts,
  });

  // 7. Status transition
  let nextStatus = style.status;
  if (changes.status) {
    nextStatus = changes.status;
  } else if (
    style.status === 'extracted' &&
    (changes.overrides !== undefined || changes.params !== undefined)
  ) {
    nextStatus = 'reviewed';
  }

  const derived = deriveColumns({
    extractedData: style.extractedData,
    missingFields: nextMissingFields,
    costingResult: nextCosting,
    styleNo: style.styleNo,
  });

  const saved = await repo.updateStyle(
    style.id,
    {
      ...derived,
      status: nextStatus,
      missingFields: nextMissingFields,
      overrides: nextOverrides,
      costingParams: nextParams,
      costingResult: nextCosting,
      buyerEmail: nextBuyerEmail,
      departmentDrafts: nextDepartmentDrafts,
    },
    changes.expectedUpdatedAt,
  );

  // 8. Append audit logs
  for (const log of overrideLogs) {
    await repo.appendLog({
      styleId: saved.id,
      batchId: null,
      eventType: log.eventType,
      department: checklistByKey.get(log.fieldKey)?.department ?? null,
      channel: 'system',
      mode: null,
      recipient: null,
      subject:
        log.eventType === 'override_applied'
          ? `Override applied: ${log.fieldKey}`
          : `Override cleared: ${log.fieldKey}`,
      messagePreview: null,
      status: 'info',
      providerMessageId: null,
      errorMessage: null,
      idempotencyKey: null,
      metadata: { fieldKey: log.fieldKey, value: log.value },
    });
  }

  if (ratesRefreshed) {
    await repo.appendLog({
      styleId: saved.id,
      batchId: null,
      eventType: 'rates_refreshed',
      department: null,
      channel: 'system',
      mode: null,
      recipient: null,
      subject: 'Rate card snapshot refreshed',
      messagePreview: null,
      status: 'info',
      providerMessageId: null,
      errorMessage: null,
      idempotencyKey: null,
      metadata: { snapshotTakenAt: now },
    });
  }

  if (changes.params) {
    await repo.appendLog({
      styleId: saved.id,
      batchId: null,
      eventType: 'params_updated',
      department: null,
      channel: 'system',
      mode: null,
      recipient: null,
      subject: 'Costing parameters updated',
      messagePreview: null,
      status: 'info',
      providerMessageId: null,
      errorMessage: null,
      idempotencyKey: null,
      metadata: { changedKeys: Object.keys(changes.params) },
    });
  }

  if (nextStatus !== style.status) {
    await repo.appendLog({
      styleId: saved.id,
      batchId: null,
      eventType: 'style_status_changed',
      department: null,
      channel: 'system',
      mode: null,
      recipient: null,
      subject: `Status changed: ${style.status} → ${nextStatus}`,
      messagePreview: null,
      status: 'info',
      providerMessageId: null,
      errorMessage: null,
      idempotencyKey: null,
      metadata: { from: style.status, to: nextStatus },
    });
  }

  return saved;
}
