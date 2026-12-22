import { describe, expect, it } from 'vitest';
import { buildCostingInput, createDefaultCostingParams } from './costing-input-builder';
import { DEMO_TECHPACK } from './demo-data';
import { analyzeTargetFob } from './fob-negotiator';
import { detectGaps } from './gap-radar';
import { computeIeLine, getDefaultIeLineInput } from './ie-sam-calculator';
import { computeCosting } from './merchandising-math';
import { SEED_CHECKLIST, SEED_RATE_CARDS } from './seed-data';
import { buildTnaPlan } from './tna-planner';

describe('Advanced RMG Merchandising Engines', () => {
  it('computes deterministic Target-FOB optimization levers matching computeCosting', () => {
    const params = createDefaultCostingParams(
      DEMO_TECHPACK,
      SEED_RATE_CARDS,
      '2026-01-01T00:00:00.000Z',
    );
    const missingFields = detectGaps(DEMO_TECHPACK, SEED_CHECKLIST, {});
    const costing = computeCosting(
      buildCostingInput({ techPack: DEMO_TECHPACK, missingFields, params }),
    );

    expect(costing.blocked).toBe(false);
    const analysis = analyzeTargetFob({
      techPack: DEMO_TECHPACK,
      missingFields,
      params,
      costing,
      targetFobPerPc: 3.45,
    });

    expect(analysis.levers.length).toBeGreaterThanOrEqual(4);
    expect(analysis.combinedSavingsPerPc).toBeGreaterThan(0.2);
    expect(analysis.combinedProjectedFobPerPc).toBeLessThan(analysis.currentFobPerPc);
    expect(['achievable', 'tight']).toContain(analysis.status);
  });

  it('computes exact BUTEX IE SAM -> Daily Output & CM/dz formulas', () => {
    const base = getDefaultIeLineInput('polo', 6000);
    // Force exact textbook numbers: 14.0 SAM, 24 operators, 8h shift, 60% eff, $0.05 CPM
    const res = computeIeLine({
      ...base,
      operations: [{ id: 'op1', name: 'Full Polo', machine: 'SNLS', samMin: 14 }],
      operators: 24,
      helpers: 6,
      efficiencyPct: 60,
      shiftHours: 8,
      cpmUsd: 0.05,
      linesAllocated: 1,
      orderQty: 6000,
    });

    // (24 * 8 * 60 * 0.60) / 14 = 6912 / 14 = 493.71 -> floor 493 pcs/day
    expect(res.dailyOutputPerLine).toBe(493);
    // CM/pc = (14 * 0.05) / 0.60 = 1.1667 -> CM/dz = 14.00
    expect(res.cmPerPcUsd).toBeCloseTo(1.1667, 3);
    expect(res.cmPerDzUsd).toBe(14);
    // Sewing days = ceil(6000 / 493) = 13 days
    expect(res.sewingDaysRequired).toBe(13);
  });

  it('cascades Lab Dip delay through T&A critical path and recovers with 2nd sewing line', () => {
    const basePlan = buildTnaPlan({
      shipmentDateIso: '2026-09-15',
      garmentType: 'knit',
      orderQty: 6000,
      hasEmbellishment: true,
      delayedMilestoneId: null,
      delayDays: 0,
      extraSewingLine: false,
      anchorTodayIso: '2026-06-01',
    });

    expect(basePlan.netSlipDays).toBe(0);
    expect(basePlan.riskLevel).toBe('on_track');

    const delayedPlan = buildTnaPlan({
      shipmentDateIso: '2026-09-15',
      garmentType: 'knit',
      orderQty: 6000,
      hasEmbellishment: true,
      delayedMilestoneId: 'lab_dip',
      delayDays: 5,
      extraSewingLine: false,
      anchorTodayIso: '2026-06-01',
    });

    expect(delayedPlan.netSlipDays).toBe(5);
    expect(delayedPlan.riskLevel).toBe('at_risk');

    const recoveredPlan = buildTnaPlan({
      shipmentDateIso: '2026-09-15',
      garmentType: 'knit',
      orderQty: 6000,
      hasEmbellishment: true,
      delayedMilestoneId: 'lab_dip',
      delayDays: 5,
      extraSewingLine: true,
      anchorTodayIso: '2026-06-01',
    });

    expect(recoveredPlan.netSlipDays).toBeLessThan(delayedPlan.netSlipDays);
  });
});
