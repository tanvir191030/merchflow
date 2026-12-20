'use client';

import * as React from 'react';
import { toast } from 'sonner';
import { useDebouncedCallback } from '@/hooks/use-debounced-callback';
import { ApiClientError, apiFetch } from '@/lib/api-client';
import { buildBuyerEmail } from '@/lib/buyer-email';
import { buildCostingInput } from '@/lib/costing-input-builder';
import { buildDepartmentPayloads } from '@/lib/department-splitter';
import { applyOverrides, detectGaps } from '@/lib/gap-radar';
import { computeCosting } from '@/lib/merchandising-math';
import type { CostingParamsPatch, StylePatch } from '@/types/api';
import type { Department, StyleStatus } from '@/types/common';
import type { CostingParams, CostingResult } from '@/types/costing';
import type {
  AuditLogRecord,
  BuyerEmailDraft,
  ContactRecord,
  RateCardRecord,
  StyleRecord,
} from '@/types/db';
import type { DepartmentPayload } from '@/types/department';
import type { ChecklistItem, MissingField, Overrides } from '@/types/gaps';
import type { ExtractedTechPack } from '@/types/techpack';

export type SaveState = 'idle' | 'saving' | 'saved' | 'error';

export interface StyleWorkspaceInit {
  style: StyleRecord;
  rates: RateCardRecord[];
  checklist: ChecklistItem[];
  contacts: ContactRecord[];
  factoryName: string;
  initialLogs: AuditLogRecord[];
  techpackUrl: string | null;
}

interface DerivedState {
  missingFields: MissingField[];
  effectiveTechPack: ExtractedTechPack;
  costingResult: CostingResult;
  buyerEmail: BuyerEmailDraft;
  departmentDrafts: DepartmentPayload[];
  criticalGapCount: number;
  warningGapCount: number;
}

function mergeParams(
  existing: CostingParams,
  patch: CostingParamsPatch,
): CostingParams {
  return {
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
}

function recomputeDerived(args: {
  style: StyleRecord;
  overrides: Overrides;
  costingParams: CostingParams;
  prevMissingFields: MissingField[];
  prevBuyerEmail: BuyerEmailDraft | null;
  prevDepartmentDrafts: DepartmentPayload[] | null;
  checklist: ChecklistItem[];
  contacts: ContactRecord[];
  factoryName: string;
}): DerivedState {
  const missingFields = detectGaps(
    args.style.extractedData,
    args.checklist,
    args.overrides,
    args.prevMissingFields,
  );

  const costingInput = buildCostingInput({
    techPack: args.style.extractedData,
    missingFields,
    params: args.costingParams,
  });
  const costingResult = computeCosting(costingInput);
  const [effectiveTechPack] = applyOverrides(
    args.style.extractedData,
    missingFields,
  );

  const buyerContact = args.contacts.find(
    (c) => c.department === 'buyer_clarification' && c.isActive,
  );

  let buyerEmail = args.prevBuyerEmail;
  if (!buyerEmail || !buyerEmail.edited) {
    const generated = buildBuyerEmail({
      techPack: effectiveTechPack,
      missingFields,
      factoryName: args.factoryName,
      buyerContactName: buyerContact?.contactName,
    });
    buyerEmail = {
      subject: generated.subject,
      bodyText: generated.bodyText,
      edited: false,
    };
  }

  const departmentDrafts = buildDepartmentPayloads({
    style: args.style,
    techPack: effectiveTechPack,
    missingFields,
    costing: costingResult,
    buyerEmail,
    contacts: args.contacts,
    factoryName: args.factoryName,
    previous: args.prevDepartmentDrafts,
  });

  const criticalGapCount = missingFields.filter(
    (f) => f.severity === 'critical' && f.status === 'open',
  ).length;
  const warningGapCount = missingFields.filter(
    (f) => f.severity === 'warning' && f.status === 'open',
  ).length;

  return {
    missingFields,
    effectiveTechPack,
    costingResult,
    buyerEmail,
    departmentDrafts,
    criticalGapCount,
    warningGapCount,
  };
}

export function useStyleWorkspace(init: StyleWorkspaceInit) {
  const [style, setStyle] = React.useState<StyleRecord>(init.style);
  const [logs, setLogs] = React.useState<AuditLogRecord[]>(init.initialLogs);
  const [saveState, setSaveState] = React.useState<SaveState>('saved');
  const [lastSavedAt, setLastSavedAt] = React.useState<string>(
    init.style.updatedAt,
  );
  const [refreshingRates, setRefreshingRates] = React.useState(false);

  const expectedUpdatedAtRef = React.useRef<string>(init.style.updatedAt);
  const pendingPatchRef = React.useRef<StylePatch>({});
  const inFlightRef = React.useRef<boolean>(false);
  const styleRef = React.useRef<StyleRecord>(init.style);
  styleRef.current = style;

  // Derived effective tech pack (always in sync with current style.overrides + missingFields)
  const [effectiveTechPack] = React.useMemo(
    () => applyOverrides(style.extractedData, style.missingFields),
    [style.extractedData, style.missingFields],
  );

  const reloadLogs = React.useCallback(async () => {
    try {
      const freshLogs = await apiFetch<AuditLogRecord[]>(
        `/api/styles/${style.id}/logs`,
      );
      setLogs(freshLogs);
    } catch {
      // non-fatal
    }
  }, [style.id]);

  const flushPatch = React.useCallback(async () => {
    const patch = pendingPatchRef.current;
    if (Object.keys(patch).length === 0) return;
    if (inFlightRef.current) return;

    pendingPatchRef.current = {};
    inFlightRef.current = true;
    setSaveState('saving');
    let failed = false;

    try {
      const saved = await apiFetch<StyleRecord>(`/api/styles/${style.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          ...patch,
          expectedUpdatedAt: expectedUpdatedAtRef.current,
        }),
      });
      expectedUpdatedAtRef.current = saved.updatedAt;
      setLastSavedAt(saved.updatedAt);
      setSaveState('saved');
      toast.dismiss('style-autosave-error');

      // Sync only status & server timestamps so we never clobber concurrent client typing
      if (Object.keys(pendingPatchRef.current).length === 0) {
        setStyle((prev) => ({
          ...prev,
          status: saved.status,
          updatedAt: saved.updatedAt,
          costingSheetPath: saved.costingSheetPath,
        }));
      }
      void reloadLogs();
    } catch (err) {
      failed = true;
      if (err instanceof ApiClientError && err.code === 'CONFLICT') {
        try {
          const fresh = await apiFetch<StyleRecord>(`/api/styles/${style.id}`);
          expectedUpdatedAtRef.current = fresh.updatedAt;
          setStyle(fresh);
          setLastSavedAt(fresh.updatedAt);
          setSaveState('saved');
          toast.warning(
            'This style was updated elsewhere — latest state reloaded.',
            { id: 'style-autosave-conflict' },
          );
        } catch {
          pendingPatchRef.current = { ...patch, ...pendingPatchRef.current };
          setSaveState('error');
        }
      } else {
        // Retain failed patch for manual Retry, but NEVER auto-loop in finally
        pendingPatchRef.current = { ...patch, ...pendingPatchRef.current };
        setSaveState('error');
        toast.error(
          err instanceof ApiClientError ? err.message : 'Failed to save changes',
          { id: 'style-autosave-error' },
        );
      }
    } finally {
      inFlightRef.current = false;
      if (!failed && Object.keys(pendingPatchRef.current).length > 0) {
        void flushPatch();
      }
    }
  }, [style.id, reloadLogs]);

  const debouncedFlush = useDebouncedCallback(() => {
    void flushPatch();
  }, 600);

  const enqueuePatch = React.useCallback(
    (partial: StylePatch) => {
      const cur = pendingPatchRef.current;
      pendingPatchRef.current = {
        ...cur,
        ...partial,
        ...(partial.overrides
          ? { overrides: { ...cur.overrides, ...partial.overrides } }
          : {}),
        ...(partial.missingFieldFlags
          ? {
              missingFieldFlags: {
                ...cur.missingFieldFlags,
                ...partial.missingFieldFlags,
              },
            }
          : {}),
        ...(partial.params
          ? {
              params: {
                ...cur.params,
                ...partial.params,
                ...(partial.params.knit
                  ? {
                      knit: {
                        ...cur.params?.knit,
                        ...partial.params.knit,
                        ...(partial.params.knit.allowancesCm
                          ? {
                              allowancesCm: {
                                ...cur.params?.knit?.allowancesCm,
                                ...partial.params.knit.allowancesCm,
                              },
                            }
                          : {}),
                      },
                    }
                  : {}),
                ...(partial.params.woven
                  ? {
                      woven: {
                        ...cur.params?.woven,
                        ...partial.params.woven,
                        ...(partial.params.woven.allowancesIn
                          ? {
                              allowancesIn: {
                                ...cur.params?.woven?.allowancesIn,
                                ...partial.params.woven.allowancesIn,
                              },
                            }
                          : {}),
                      },
                    }
                  : {}),
              },
            }
          : {}),
      };
      setSaveState('saving');
      debouncedFlush();
    },
    [debouncedFlush],
  );

  const applyLocalRecompute = React.useCallback(
    (
      updater: (prev: StyleRecord) => {
        overrides?: Overrides;
        costingParams?: CostingParams;
        missingFields?: MissingField[];
        buyerEmail?: BuyerEmailDraft | null;
        departmentDrafts?: DepartmentPayload[] | null;
      },
      patchToQueue?: StylePatch,
    ) => {
      setStyle((prev) => {
        const nextInputs = updater(prev);
        const overrides = nextInputs.overrides ?? prev.overrides;
        const costingParams = nextInputs.costingParams ?? prev.costingParams;
        const prevMissing = nextInputs.missingFields ?? prev.missingFields;
        const prevBuyer =
          nextInputs.buyerEmail !== undefined
            ? nextInputs.buyerEmail
            : prev.buyerEmail;
        const prevDepts =
          nextInputs.departmentDrafts !== undefined
            ? nextInputs.departmentDrafts
            : prev.departmentDrafts;

        const derived = recomputeDerived({
          style: prev,
          overrides,
          costingParams,
          prevMissingFields: prevMissing,
          prevBuyerEmail: prevBuyer,
          prevDepartmentDrafts: prevDepts,
          checklist: init.checklist,
          contacts: init.contacts,
          factoryName: init.factoryName,
        });

        const fobPerPc = derived.costingResult.blocked
          ? null
          : derived.costingResult.cost.fobPerPc;

        return {
          ...prev,
          overrides,
          costingParams,
          missingFields: derived.missingFields,
          costingResult: derived.costingResult,
          fobPerPc,
          orderQty: derived.effectiveTechPack.orderQuantities.totalQty,
          criticalGapCount: derived.criticalGapCount,
          warningGapCount: derived.warningGapCount,
          buyerEmail: derived.buyerEmail,
          departmentDrafts: derived.departmentDrafts,
          status:
            prev.status === 'extracted' &&
            (nextInputs.overrides || nextInputs.costingParams)
              ? 'reviewed'
              : prev.status,
        };
      });

      if (patchToQueue) {
        enqueuePatch(patchToQueue);
      }
    },
    [init.checklist, init.contacts, init.factoryName, enqueuePatch],
  );

  /* ---------- Actions ---------- */

  const setOverride = React.useCallback(
    (fieldKey: string, value: unknown, note: string | null = null) => {
      const now = new Date().toISOString();
      applyLocalRecompute(
        (prev) => ({
          overrides: {
            ...prev.overrides,
            [fieldKey]: { value, note, at: now },
          },
        }),
        { overrides: { [fieldKey]: { value, note } } },
      );
    },
    [applyLocalRecompute],
  );

  const clearOverride = React.useCallback(
    (fieldKey: string) => {
      applyLocalRecompute(
        (prev) => {
          const next = { ...prev.overrides };
          delete next[fieldKey];
          return { overrides: next };
        },
        { overrides: { [fieldKey]: null } },
      );
    },
    [applyLocalRecompute],
  );

  const toggleGapEmail = React.useCallback(
    (fieldKey: string, includeInBuyerEmail: boolean) => {
      applyLocalRecompute(
        (prev) => ({
          missingFields: prev.missingFields.map((f) =>
            f.fieldKey === fieldKey ? { ...f, includeInBuyerEmail } : f,
          ),
        }),
        { missingFieldFlags: { [fieldKey]: { includeInBuyerEmail } } },
      );
    },
    [applyLocalRecompute],
  );

  const updateParams = React.useCallback(
    (patch: CostingParamsPatch) => {
      applyLocalRecompute(
        (prev) => ({
          costingParams: mergeParams(prev.costingParams, patch),
        }),
        { params: patch },
      );
    },
    [applyLocalRecompute],
  );

  const updateBuyerEmail = React.useCallback(
    (draft: BuyerEmailDraft) => {
      applyLocalRecompute(
        () => ({ buyerEmail: draft }),
        { buyerEmail: draft },
      );
    },
    [applyLocalRecompute],
  );

  const resetBuyerEmail = React.useCallback(() => {
    applyLocalRecompute(
      () => ({ buyerEmail: { subject: '', bodyText: '', edited: false } }),
      { buyerEmail: { subject: '', bodyText: '', edited: false } },
    );
  }, [applyLocalRecompute]);

  const updateDepartmentDraft = React.useCallback(
    (
      department: Department,
      updater: (prev: DepartmentPayload) => DepartmentPayload,
    ) => {
      const prev = styleRef.current;
      const list = prev.departmentDrafts ?? [];
      const updated = list.map((d) =>
        d.department === department ? updater(d) : d,
      );
      const nextStyle = { ...prev, departmentDrafts: updated };
      styleRef.current = nextStyle;
      setStyle(nextStyle);
      enqueuePatch({ departmentDrafts: updated });
    },
    [enqueuePatch],
  );

  const resetDepartmentDraft = React.useCallback(
    (department: Department) => {
      const prev = styleRef.current;
      const cleared = (prev.departmentDrafts ?? []).map((d) =>
        d.department === department ? { ...d, edited: false } : d,
      );
      const derived = recomputeDerived({
        style: prev,
        overrides: prev.overrides,
        costingParams: prev.costingParams,
        prevMissingFields: prev.missingFields,
        prevBuyerEmail: prev.buyerEmail,
        prevDepartmentDrafts: cleared,
        checklist: init.checklist,
        contacts: init.contacts,
        factoryName: init.factoryName,
      });
      const nextStyle = { ...prev, departmentDrafts: derived.departmentDrafts };
      styleRef.current = nextStyle;
      setStyle(nextStyle);
      enqueuePatch({ departmentDrafts: derived.departmentDrafts });
    },
    [init.checklist, init.contacts, init.factoryName, enqueuePatch],
  );

  const resetAllDepartmentDrafts = React.useCallback(() => {
    const prev = styleRef.current;
    const derived = recomputeDerived({
      style: prev,
      overrides: prev.overrides,
      costingParams: prev.costingParams,
      prevMissingFields: prev.missingFields,
      prevBuyerEmail: prev.buyerEmail,
      prevDepartmentDrafts: null,
      checklist: init.checklist,
      contacts: init.contacts,
      factoryName: init.factoryName,
    });
    const nextStyle = { ...prev, departmentDrafts: derived.departmentDrafts };
    styleRef.current = nextStyle;
    setStyle(nextStyle);
    enqueuePatch({ departmentDrafts: derived.departmentDrafts });
  }, [init.checklist, init.contacts, init.factoryName, enqueuePatch]);

  const refreshRates = React.useCallback(async () => {
    if (refreshingRates) return;
    setRefreshingRates(true);
    setSaveState('saving');
    try {
      debouncedFlush.cancel();
      const saved = await apiFetch<StyleRecord>(`/api/styles/${style.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          refreshRates: true,
          expectedUpdatedAt: expectedUpdatedAtRef.current,
        }),
      });
      expectedUpdatedAtRef.current = saved.updatedAt;
      setStyle(saved);
      setLastSavedAt(saved.updatedAt);
      setSaveState('saved');
      toast.success('Rate snapshot refreshed from active global rate cards');
      void reloadLogs();
    } catch (err) {
      setSaveState('error');
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to refresh rate snapshot',
      );
    } finally {
      setRefreshingRates(false);
    }
  }, [refreshingRates, style.id, debouncedFlush, reloadLogs]);

  const updateStatus = React.useCallback(
    async (status: StyleStatus) => {
      setStyle((prev) => ({ ...prev, status }));
      debouncedFlush.cancel();
      if (Object.keys(pendingPatchRef.current).length > 0 && !inFlightRef.current) {
        await flushPatch();
      }
      try {
        const saved = await apiFetch<StyleRecord>(`/api/styles/${style.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            status,
            expectedUpdatedAt: expectedUpdatedAtRef.current,
          }),
        });
        expectedUpdatedAtRef.current = saved.updatedAt;
        setLastSavedAt(saved.updatedAt);
        setStyle((prev) => ({
          ...prev,
          status: saved.status,
          updatedAt: saved.updatedAt,
        }));
        void reloadLogs();
      } catch {
        // non-fatal
      }
    },
    [style.id, reloadLogs, debouncedFlush, flushPatch],
  );

  const syncAfterExternalWrite = React.useCallback(async () => {
    try {
      const fresh = await apiFetch<StyleRecord>(`/api/styles/${style.id}`);
      expectedUpdatedAtRef.current = fresh.updatedAt;
      setLastSavedAt(fresh.updatedAt);
      setStyle((prev) => ({
        ...prev,
        updatedAt: fresh.updatedAt,
        costingSheetPath: fresh.costingSheetPath,
      }));
    } catch {
      // non-fatal
    }
    await reloadLogs();
  }, [style.id, reloadLogs]);

  return {
    style,
    effectiveTechPack,
    rates: init.rates,
    checklist: init.checklist,
    contacts: init.contacts,
    factoryName: init.factoryName,
    techpackUrl: init.techpackUrl,
    logs,
    saveState,
    lastSavedAt,
    refreshingRates,
    setOverride,
    clearOverride,
    toggleGapEmail,
    updateParams,
    updateBuyerEmail,
    resetBuyerEmail,
    updateDepartmentDraft,
    resetDepartmentDraft,
    resetAllDepartmentDrafts,
    refreshRates,
    updateStatus,
    reloadLogs,
    syncAfterExternalWrite,
    retrySave: () => void flushPatch(),
  };
}
