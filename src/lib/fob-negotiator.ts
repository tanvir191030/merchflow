import type { CostingParamsPatch } from '@/types/api';
import type { CostingParams, CostingResult } from '@/types/costing';
import type { MissingField } from '@/types/gaps';
import type { ExtractedTechPack } from '@/types/techpack';
import { buildCostingInput } from './costing-input-builder';
import { computeCosting } from './merchandising-math';
import { round } from './numbers';

export interface NegotiationLever {
  id: string;
  title: string;
  category: 'fabric' | 'wastage' | 'cm' | 'margin';
  currentLabel: string;
  proposedLabel: string;
  savingsPerPc: number;
  projectedFobPerPc: number;
  tradeoff: string;
  patch: CostingParamsPatch;
}

export interface NegotiationAnalysis {
  currentFobPerPc: number;
  targetFobPerPc: number;
  gapPerPc: number;
  status: 'achieved' | 'achievable' | 'tight' | 'below_floor';
  requiredMarginPctAtCurrentCost: number;
  levers: NegotiationLever[];
  combinedSavingsPerPc: number;
  combinedProjectedFobPerPc: number;
  combinedPatch: CostingParamsPatch;
}

function applyParamsPatch(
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
    ...(patch.cmPerDzOverride !== undefined
      ? { cmPerDzOverride: patch.cmPerDzOverride }
      : {}),
    ...(patch.commercialPct !== undefined
      ? { commercialPct: patch.commercialPct }
      : {}),
    ...(patch.marginPct !== undefined ? { marginPct: patch.marginPct } : {}),
  };
}

function simulateFob(args: {
  techPack: ExtractedTechPack;
  missingFields: MissingField[];
  params: CostingParams;
  patch: CostingParamsPatch;
}): number | null {
  const nextParams = applyParamsPatch(args.params, args.patch);
  const input = buildCostingInput({
    techPack: args.techPack,
    missingFields: args.missingFields,
    params: nextParams,
  });
  const res = computeCosting(input);
  if (res.blocked) return null;
  return res.cost.fobPerPc;
}

/**
 * Deterministic Buyer Target-FOB Reverse Costing Engine.
 * Evaluates real RMG optimization levers through `computeCosting` (zero AI math).
 */
export function analyzeTargetFob(args: {
  techPack: ExtractedTechPack;
  missingFields: MissingField[];
  params: CostingParams;
  costing: CostingResult;
  targetFobPerPc: number;
}): NegotiationAnalysis {
  const { techPack, missingFields, params, costing, targetFobPerPc } = args;
  const currentFobPerPc = costing.cost.fobPerPc;
  const safeTarget = Math.max(0.1, round(targetFobPerPc, 4));
  const gapPerPc = round(currentFobPerPc - safeTarget, 4);

  // Exact implied margin % at current pre-margin cost (commercial + factory cost)
  const preMarginPerPc = costing.cost.fobPerPc / (1 + params.marginPct / 100);
  const requiredMarginPctAtCurrentCost = round(
    ((safeTarget - preMarginPerPc) / Math.max(preMarginPerPc, 0.0001)) * 100,
    2,
  );

  const levers: NegotiationLever[] = [];
  const mainFabric = techPack.fabrics.find((f) => f.role === 'main');

  // Lever 1: Fabric weight / marker optimization
  if (techPack.meta.garmentType === 'knit') {
    const activeGsm = params.knit.mainGsmOverride ?? mainFabric?.gsm ?? 180;
    if (activeGsm >= 180) {
      const targetGsm = Math.max(150, activeGsm - 20);
      const patch: CostingParamsPatch = {
        knit: { mainGsmOverride: targetGsm },
      };
      const proj = simulateFob({ techPack, missingFields, params, patch });
      if (proj !== null && currentFobPerPc - proj > 0.005) {
        levers.push({
          id: 'gsm_down',
          title: 'Optimize Main Fabric GSM',
          category: 'fabric',
          currentLabel: `${activeGsm} GSM`,
          proposedLabel: `${targetGsm} GSM`,
          savingsPerPc: round(currentFobPerPc - proj, 4),
          projectedFobPerPc: proj,
          tradeoff: 'Lighter handfeel (-20 GSM) — confirm buyer swatch approval',
          patch,
        });
      }
    }

    // Lever 2: Cutting wastage optimization
    if (params.knit.cuttingWastagePct > 5) {
      const nextWaste = round(Math.max(5, params.knit.cuttingWastagePct - 2), 1);
      const patch: CostingParamsPatch = {
        knit: { cuttingWastagePct: nextWaste },
      };
      const proj = simulateFob({ techPack, missingFields, params, patch });
      if (proj !== null && currentFobPerPc - proj > 0.003) {
        levers.push({
          id: 'knit_cut_waste',
          title: 'Tighter CAD Marker Nesting',
          category: 'wastage',
          currentLabel: `${params.knit.cuttingWastagePct}% cut waste`,
          proposedLabel: `${nextWaste}% cut waste`,
          savingsPerPc: round(currentFobPerPc - proj, 4),
          projectedFobPerPc: proj,
          tradeoff: 'Requires multi-size combined CAD marker lay plan',
          patch,
        });
      }
    }

    // Lever 3: Dyeing process loss control
    if (params.knit.processLossPct > 7) {
      const nextLoss = round(Math.max(7, params.knit.processLossPct - 2), 1);
      const patch: CostingParamsPatch = {
        knit: { processLossPct: nextLoss },
      };
      const proj = simulateFob({ techPack, missingFields, params, patch });
      if (proj !== null && currentFobPerPc - proj > 0.003) {
        levers.push({
          id: 'knit_process_loss',
          title: 'Dye House Process Loss Cap',
          category: 'wastage',
          currentLabel: `${params.knit.processLossPct}% process loss`,
          proposedLabel: `${nextLoss}% process loss`,
          savingsPerPc: round(currentFobPerPc - proj, 4),
          projectedFobPerPc: proj,
          tradeoff: 'Lock compacted finishing loss SLA with partner dye house',
          patch,
        });
      }
    }
  } else {
    // Woven marker efficiency boost
    if (params.woven.mode === 'estimate' && params.woven.markerEfficiencyPct < 90) {
      const nextEff = Math.min(90, params.woven.markerEfficiencyPct + 4);
      const patch: CostingParamsPatch = {
        woven: { markerEfficiencyPct: nextEff },
      };
      const proj = simulateFob({ techPack, missingFields, params, patch });
      if (proj !== null && currentFobPerPc - proj > 0.005) {
        levers.push({
          id: 'woven_eff',
          title: 'Boost Woven Marker Efficiency',
          category: 'fabric',
          currentLabel: `${params.woven.markerEfficiencyPct}% eff.`,
          proposedLabel: `${nextEff}% eff.`,
          savingsPerPc: round(currentFobPerPc - proj, 4),
          projectedFobPerPc: proj,
          tradeoff: 'Achievable via automated Lectra/Gerber nested markers',
          patch,
        });
      }
    }

    if (params.woven.wastagePct > 2) {
      const nextW = round(Math.max(2, params.woven.wastagePct - 1.5), 1);
      const patch: CostingParamsPatch = { woven: { wastagePct: nextW } };
      const proj = simulateFob({ techPack, missingFields, params, patch });
      if (proj !== null && currentFobPerPc - proj > 0.003) {
        levers.push({
          id: 'woven_waste',
          title: 'Reduce Woven End-Bit Wastage',
          category: 'wastage',
          currentLabel: `${params.woven.wastagePct}% wastage`,
          proposedLabel: `${nextW}% wastage`,
          savingsPerPc: round(currentFobPerPc - proj, 4),
          projectedFobPerPc: proj,
          tradeoff: 'Requires consistent roll width inspection before spreading',
          patch,
        });
      }
    }
  }

  // Lever 4: IE Line Balancing CM Optimization (-8% CM/dz)
  const currentCmDz = costing.cost.cmPerDz;
  if (currentCmDz > 2) {
    const targetCmDz = round(currentCmDz * 0.92, 2);
    const patch: CostingParamsPatch = { cmPerDzOverride: targetCmDz };
    const proj = simulateFob({ techPack, missingFields, params, patch });
    if (proj !== null && currentFobPerPc - proj > 0.005) {
      levers.push({
        id: 'ie_cm_balance',
        title: 'IE Line Balancing (CM -8%)',
        category: 'cm',
        currentLabel: `$${currentCmDz.toFixed(2)}/dz`,
        proposedLabel: `$${targetCmDz.toFixed(2)}/dz`,
        savingsPerPc: round(currentFobPerPc - proj, 4),
        projectedFobPerPc: proj,
        tradeoff: 'Requires +5% sewing line efficiency via folder/attachment setup',
        patch,
      });
    }
  }

  // Lever 5: Safe Margin Adjustment (floor 5%)
  if (params.marginPct > 5 && gapPerPc > 0) {
    const nextMargin = round(Math.max(5, params.marginPct - 2.5), 1);
    const patch: CostingParamsPatch = { marginPct: nextMargin };
    const proj = simulateFob({ techPack, missingFields, params, patch });
    if (proj !== null && currentFobPerPc - proj > 0.005) {
      levers.push({
        id: 'margin_flex',
        title: 'Strategic Margin Flex (Floor 5%)',
        category: 'margin',
        currentLabel: `${params.marginPct}% margin`,
        proposedLabel: `${nextMargin}% margin`,
        savingsPerPc: round(currentFobPerPc - proj, 4),
        projectedFobPerPc: proj,
        tradeoff: 'Protects >=5% factory floor profit while winning bulk volume',
        patch,
      });
    }
  }

  // Combine levers sequentially in order of largest operational savings
  let combinedParams = params;
  const combinedPatch: CostingParamsPatch = {};
  for (const lv of levers) {
    combinedParams = applyParamsPatch(combinedParams, lv.patch);
    if (lv.patch.knit) {
      combinedPatch.knit = { ...combinedPatch.knit, ...lv.patch.knit };
    }
    if (lv.patch.woven) {
      combinedPatch.woven = { ...combinedPatch.woven, ...lv.patch.woven };
    }
    if (lv.patch.cmPerDzOverride !== undefined) {
      combinedPatch.cmPerDzOverride = lv.patch.cmPerDzOverride;
    }
    if (lv.patch.marginPct !== undefined) {
      combinedPatch.marginPct = lv.patch.marginPct;
    }
  }

  const combinedInput = buildCostingInput({
    techPack,
    missingFields,
    params: combinedParams,
  });
  const combinedResult = computeCosting(combinedInput);
  const combinedProjectedFobPerPc = combinedResult.blocked
    ? currentFobPerPc
    : combinedResult.cost.fobPerPc;
  const combinedSavingsPerPc = round(
    Math.max(0, currentFobPerPc - combinedProjectedFobPerPc),
    4,
  );

  let status: NegotiationAnalysis['status'];
  if (gapPerPc <= 0.005) {
    status = 'achieved';
  } else if (combinedProjectedFobPerPc <= safeTarget + 0.005) {
    status = 'achievable';
  } else if (combinedProjectedFobPerPc <= safeTarget * 1.04) {
    status = 'tight';
  } else {
    status = 'below_floor';
  }

  return {
    currentFobPerPc,
    targetFobPerPc: safeTarget,
    gapPerPc,
    status,
    requiredMarginPctAtCurrentCost,
    levers,
    combinedSavingsPerPc,
    combinedProjectedFobPerPc,
    combinedPatch,
  };
}
