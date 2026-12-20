import { describe, expect, it } from 'vitest';
import { buildBuyerEmail } from './buyer-email';
import {
  buildCostingInput,
  createDefaultCostingParams,
} from './costing-input-builder';
import { DEMO_TECHPACK } from './demo-data';
import { buildDepartmentPayloads } from './department-splitter';
import { applyOverrides, detectGaps } from './gap-radar';
import {
  applyProcessLoss,
  computeCosting,
  computeShrinkFactor,
  wovenYdsPerDz,
} from './merchandising-math';
import { ceilSafe } from './numbers';
import { SEED_CHECKLIST, SEED_CONTACTS, SEED_RATE_CARDS } from './seed-data';
import { parseMeasurement, toCm } from './units';
import type { ExtractedTechPack } from '@/types/techpack';
import type { Overrides } from '@/types/gaps';

const FIXED_NOW = '2026-12-20T00:00:00.000Z';

describe('Seed data parity with docs/02-database-schema.sql', () => {
  it('has exact counts: 42 rate cards, 6 contacts, 12 checklists', () => {
    expect(SEED_RATE_CARDS).toHaveLength(42);
    expect(SEED_CONTACTS).toHaveLength(6);
    expect(SEED_CHECKLIST).toHaveLength(12);

    const byKey = new Map(SEED_RATE_CARDS.map((r) => [r.rateKey, r.unitPrice]));
    expect(byKey.get('yarn_cotton_combed_24s')).toBe(3.4);
    expect(byKey.get('knitting_pique')).toBe(0.18);
    expect(byKey.get('dyeing_dark')).toBe(1.45);
    expect(byKey.get('dyeing_light')).toBe(0.95);
    expect(byKey.get('button_poly_4h_18l')).toBe(1.8);
    expect(byKey.get('cm_knit_polo')).toBe(10.5);
    expect(byKey.get('fabric_woven_oxford_40s')).toBe(2.35);
  });
});

describe('§10.1 Demo Polo — Initial Fallback Vector', () => {
  it('detects exact 3 missing fields and reproduces §10.1 numbers to 5 dp', () => {
    const gaps = detectGaps(DEMO_TECHPACK, SEED_CHECKLIST, {});
    expect(gaps.map((g) => [g.fieldKey, g.severity, g.status])).toEqual([
      ['shrinkage', 'critical', 'open'],
      ['button_ligne', 'warning', 'open'],
      ['packing_ratio', 'warning', 'open'],
    ]);

    const params = createDefaultCostingParams(
      DEMO_TECHPACK,
      SEED_RATE_CARDS,
      FIXED_NOW,
    );
    const input = buildCostingInput({
      techPack: DEMO_TECHPACK,
      missingFields: gaps,
      params,
    });
    const res = computeCosting(input, () => FIXED_NOW);

    expect(res.blocked).toBe(false);
    expect(res.isProvisional).toBe(true);

    // Knit consumption & fabric cost
    expect(res.knit?.shrinkFactor).toBeCloseTo(1.1025, 5);
    const mainFab = res.knit?.fabrics.find((f) => f.role === 'main');
    const ribFab = res.knit?.fabrics.find((f) => f.role === 'rib');

    expect(mainFab?.netAreaCm2).toBeCloseTo(12806.64, 5);
    expect(ribFab?.netAreaCm2).toBeCloseTo(1252.44, 5);
    expect(mainFab?.netKgPerDz).toBeCloseTo(3.688312, 5);
    expect(mainFab?.finishedKgPerDz).toBeCloseTo(3.983377, 5);
    expect(mainFab?.greyKgPerDz).toBeCloseTo(4.425975, 5);
    expect(ribFab?.greyKgPerDz).toBeCloseTo(0.468914, 5);
    expect(res.knit?.totalGreyKgPerDz).toBeCloseTo(4.894888, 5);
    expect(res.knit?.weightedDyeingRatePerKg).toBeCloseTo(1.25, 5);

    // FOB build-up
    expect(res.cost.fabricPerDz).toBeCloseTo(23.909591, 5);
    expect(res.cost.trimsPerDz).toBeCloseTo(2.873464, 5);
    expect(res.cost.decorationPerDz).toBeCloseTo(2.04, 5);
    expect(res.cost.cmPerDz).toBeCloseTo(10.5, 5);
    expect(res.cost.subtotalPerDz).toBeCloseTo(39.323055, 5);
    expect(res.cost.commercialPerDz).toBeCloseTo(1.966153, 5);
    expect(res.cost.totalCostPerDz).toBeCloseTo(41.289208, 5);
    expect(res.cost.marginPerDz).toBeCloseTo(3.303137, 5);
    expect(res.cost.fobPerDz).toBeCloseTo(44.592344, 5);
    expect(res.cost.fobPerPc).toBeCloseTo(3.716029, 5);
    expect(res.cost.totalOrderValue).toBeCloseTo(22296.17, 2);

    // Bulk bookings
    const navyMain = res.bulkFabric.find(
      (b) => b.colorway === 'Dark Navy' && b.role === 'main',
    );
    const whiteMain = res.bulkFabric.find(
      (b) => b.colorway === 'Bright White' && b.role === 'main',
    );
    const navyRib = res.bulkFabric.find(
      (b) => b.colorway === 'Dark Navy' && b.role === 'rib',
    );
    const whiteRib = res.bulkFabric.find(
      (b) => b.colorway === 'Bright White' && b.role === 'rib',
    );
    expect(navyMain?.bookingQty).toBe(1328);
    expect(whiteMain?.bookingQty).toBe(886);
    expect(navyRib?.bookingQty).toBe(141);
    expect(whiteRib?.bookingQty).toBe(94);

    // Thread & cartons & buttons
    expect(res.thread.netMetersPerPc).toBeCloseTo(82.86, 5);
    expect(res.thread.grossMetersPerPc).toBeCloseTo(95.289, 5);
    expect(res.thread.conesByColor).toEqual([
      { colorway: 'Dark Navy', cones: 86 },
      { colorway: 'Bright White', cones: 58 },
    ]);
    expect(res.thread.totalCones).toBe(144);

    expect(res.cartons.byColor).toEqual([
      { colorway: 'Dark Navy', cartons: 150 },
      { colorway: 'Bright White', cartons: 100 },
    ]);
    expect(res.cartons.total).toBe(250);

    const buttons = res.trimsBom.find((t) => t.category === 'button');
    expect(buttons?.totalQty).toBe(18900);
    expect(buttons?.purchaseQty).toBe(132);
  });
});

describe('§10.2 Demo Polo — Post-Override Vector', () => {
  it('updates FOB to $3.641750/pc, sets isProvisional=false, and updates bookings', () => {
    const overrides: Overrides = {
      shrinkage: { value: { lengthPct: 3, widthPct: 3 }, note: 'Buyer confirmed', at: FIXED_NOW },
      button_ligne: { value: '18L', note: 'Confirmed', at: FIXED_NOW },
      packing_ratio: {
        value: { pcsPerCarton: 20, ratioType: 'assorted', assortmentRatio: '2:5:6:5:2' },
        note: 'Confirmed',
        at: FIXED_NOW,
      },
    };

    const gaps = detectGaps(DEMO_TECHPACK, SEED_CHECKLIST, overrides);
    expect(gaps.every((g) => g.status === 'overridden')).toBe(true);

    const params = createDefaultCostingParams(
      DEMO_TECHPACK,
      SEED_RATE_CARDS,
      FIXED_NOW,
    );
    const input = buildCostingInput({
      techPack: DEMO_TECHPACK,
      missingFields: gaps,
      params,
    });
    const res = computeCosting(input, () => FIXED_NOW);

    expect(res.isProvisional).toBe(false);
    expect(res.knit?.shrinkFactor).toBeCloseTo(1.0609, 5);
    expect(res.cost.fabricPerDz).toBeCloseTo(23.007424, 5);
    expect(res.cost.trimsPerDz).toBeCloseTo(2.989614, 5);
    expect(res.cost.fobPerDz).toBeCloseTo(43.701001, 5);
    expect(res.cost.fobPerPc).toBeCloseTo(3.64175, 5);

    const navyMain = res.bulkFabric.find(
      (b) => b.colorway === 'Dark Navy' && b.role === 'main',
    );
    const whiteMain = res.bulkFabric.find(
      (b) => b.colorway === 'Bright White' && b.role === 'main',
    );
    const navyRib = res.bulkFabric.find(
      (b) => b.colorway === 'Dark Navy' && b.role === 'rib',
    );
    const whiteRib = res.bulkFabric.find(
      (b) => b.colorway === 'Bright White' && b.role === 'rib',
    );
    expect(navyMain?.bookingQty).toBe(1278);
    expect(whiteMain?.bookingQty).toBe(852);
    expect(navyRib?.bookingQty).toBe(136);
    expect(whiteRib?.bookingQty).toBe(91);

    expect(res.cartons.byColor).toEqual([
      { colorway: 'Dark Navy', cartons: 180 },
      { colorway: 'Bright White', cartons: 120 },
    ]);
  });
});

describe('§10.3 Woven Oxford Shirt — Estimate & Marker Vectors', () => {
  const oxfordTp: ExtractedTechPack = {
    meta: {
      buyer: 'Test Buyer',
      brand: 'TEST',
      styleNo: 'OX-SH-101',
      styleName: 'Mens Long Sleeve Oxford Shirt',
      season: 'FW27',
      garmentType: 'woven',
      productCategory: 'shirt',
      gender: 'men',
      description: null,
      techPackDate: null,
      techPackVersion: null,
      pageCount: 10,
    },
    fabrics: [
      {
        role: 'main',
        description: '40s Oxford',
        construction: 'oxford',
        composition: '100% Cotton',
        yarnCount: '40/1',
        gsm: 145,
        usableWidth: 57,
        usableWidthUnit: 'inch',
        widthType: 'cuttable',
        finish: 'Sanforized',
        sourcePage: 1,
      },
    ],
    colorways: [
      { name: 'Sky Blue', code: 'SKY', pantone: '13-4110 TCX', shadeDepth: 'light', orderQty: 3000 },
    ],
    measurements: {
      unit: 'inch',
      baseSize: 'L',
      sizes: ['S', 'M', 'L', 'XL'],
      points: [
        { key: 'body_length', code: 'A', description: 'Body length', tolerance: 0.5, values: { S: 29, M: 30, L: 31, XL: 32 }, sourcePage: 2 },
        { key: 'half_chest', code: 'B', description: '1/2 Chest', tolerance: 0.5, values: { S: 21.5, M: 22.5, L: 23.5, XL: 24.5 }, sourcePage: 2 },
        { key: 'sleeve_length', code: 'C', description: 'Sleeve length', tolerance: 0.5, values: { S: 24, M: 24.5, L: 25, XL: 25.5 }, sourcePage: 2 },
        { key: 'half_bicep', code: 'D', description: '1/2 Bicep', tolerance: 0.25, values: { S: 8.5, M: 9, L: 9.5, XL: 10 }, sourcePage: 2 },
        { key: 'shoulder_width', code: 'E', description: 'Shoulder', tolerance: 0.25, values: { S: 17.5, M: 18.25, L: 19, XL: 19.75 }, sourcePage: 2 },
        { key: 'collar_length', code: 'F', description: 'Collar length', tolerance: 0.25, values: { S: 16, M: 16.5, L: 17, XL: 17.5 }, sourcePage: 2 },
        { key: 'collar_height', code: 'G', description: 'Collar height', tolerance: 0.1, values: { S: 3, M: 3, L: 3, XL: 3 }, sourcePage: 2 },
        { key: 'half_sleeve_opening', code: 'H', description: '1/2 Cuff', tolerance: 0.25, values: { S: 4.25, M: 4.375, L: 4.5, XL: 4.625 }, sourcePage: 2 },
        { key: 'cuff_height', code: 'I', description: 'Cuff height', tolerance: 0.1, values: { S: 2.5, M: 2.5, L: 2.5, XL: 2.5 }, sourcePage: 2 },
      ],
    },
    orderQuantities: {
      totalQty: 3000,
      sizeRatio: '1:2:2:1',
      breakdown: [
        { colorway: 'Sky Blue', size: 'S', qty: 500 },
        { colorway: 'Sky Blue', size: 'M', qty: 1000 },
        { colorway: 'Sky Blue', size: 'L', qty: 1000 },
        { colorway: 'Sky Blue', size: 'XL', qty: 500 },
      ],
      shipmentDate: '2027-05-01',
      destination: 'Rotterdam',
      incoterm: 'FOB Chattogram',
    },
    trims: [],
    seams: [],
    decorations: [],
    packing: {
      method: 'Folded',
      pcsPerPolybag: 1,
      pcsPerCarton: 24,
      ratioType: 'solid',
      assortmentRatio: null,
      cartonDimensions: '60x40x30 cm',
      cartonMarking: null,
      sourcePage: 5,
    },
    shrinkage: { lengthPct: 3, widthPct: 2, testMethod: 'ISO 6330', sourcePage: 1 },
    testing: { standard: 'OEKO-TEX', requirements: [], sourcePage: 6 },
    sampleRequirements: [],
    notes: [],
  };

  it('computes woven estimate mode accurately (§10.3)', () => {
    const params = createDefaultCostingParams(oxfordTp, SEED_RATE_CARDS, FIXED_NOW);
    const input = buildCostingInput({ techPack: oxfordTp, missingFields: [], params });
    const res = computeCosting(input, () => FIXED_NOW);

    expect(res.woven?.mode).toBe('estimate');
    expect(res.woven?.totalPieceAreaIn2).toBeCloseTo(3494.2956, 4);
    expect(res.woven?.ydsPerDzNet).toBeCloseTo(24.920094, 5);
    expect(res.woven?.ydsPerDzGross).toBeCloseTo(25.667697, 5);
    expect(res.woven?.fabricCostPerDz).toBeCloseTo(60.319088, 5);
  });

  it('computes woven CAD marker mode accurately (§10.3)', () => {
    const params = createDefaultCostingParams(oxfordTp, SEED_RATE_CARDS, FIXED_NOW);
    params.woven.mode = 'marker';
    params.woven.markerLengthIn = 352.8;
    params.woven.garmentsPerMarker = 6;

    const input = buildCostingInput({ techPack: oxfordTp, missingFields: [], params });
    const res = computeCosting(input, () => FIXED_NOW);

    expect(res.woven?.mode).toBe('marker');
    expect(res.woven?.ydsPerDzNet).toBeCloseTo(19.6, 5);
    expect(res.woven?.ydsPerDzGross).toBeCloseTo(20.188, 5);
    expect(res.woven?.fabricCostPerDz).toBeCloseTo(47.4418, 4);
    expect(res.bulkFabric[0]?.bookingQty).toBe(5047);
  });
});

describe('§10.4 Edge-Case Guards & Commercial Confidentiality', () => {
  it('handles all 11 edge-case guards deterministically', () => {
    // 1. Zero shrinkage
    expect(computeShrinkFactor(0, 0)).toBe(1);

    // 2. Inch chart -> cm
    expect(toCm(29.13386, 'inch')).toBeCloseTo(74.0, 4);

    // 3. GSM missing on pique -> 220 fallback + warning
    const tpNoGsm = structuredClone(DEMO_TECHPACK);
    tpNoGsm.fabrics[0].gsm = null;
    const paramsNoGsm = createDefaultCostingParams(tpNoGsm, SEED_RATE_CARDS, FIXED_NOW);
    const inputNoGsm = buildCostingInput({
      techPack: tpNoGsm,
      missingFields: detectGaps(tpNoGsm, SEED_CHECKLIST, {}),
      params: paramsNoGsm,
    });
    expect(inputNoGsm.knit?.main.gsm).toBe(220);
    expect(inputNoGsm.knit?.main.gsmIsFallback).toBe(true);
    expect(inputNoGsm.warnings.some((w) => w.includes('220 GSM'))).toBe(true);

    // 4. Process loss guard
    const plWarnings: string[] = [];
    expect(applyProcessLoss(1, 100, plWarnings)).toBe(1);
    expect(plWarnings).toHaveLength(1);

    // 5. Woven width zero -> uses 57" + warning
    const wWarnings: string[] = [];
    wovenYdsPerDz(
      {
        mode: 'estimate',
        pieces: [{ name: 'Body', lengthIn: 30, widthIn: 20, pieces: 2, derivation: '' }],
        usableWidthIn: 0,
        markerEfficiencyPct: 82,
        markerLengthIn: null,
        garmentsPerMarker: null,
        wastagePct: 3,
        fabricRatePerYd: 2.35,
      },
      1,
      wWarnings,
    );
    expect(wWarnings.some((w) => w.includes('57'))).toBe(true);

    // 6. Marker garments 0 -> falls back to estimate + warning
    const mWarnings: string[] = [];
    const mRes = wovenYdsPerDz(
      {
        mode: 'marker',
        pieces: [{ name: 'Body', lengthIn: 30, widthIn: 20, pieces: 2, derivation: '' }],
        usableWidthIn: 57,
        markerEfficiencyPct: 82,
        markerLengthIn: 350,
        garmentsPerMarker: 0,
        wastagePct: 3,
        fabricRatePerYd: 2.35,
      },
      1,
      mWarnings,
    );
    expect(mRes.modeUsed).toBe('estimate');
    expect(mWarnings.length).toBeGreaterThan(0);

    // 7. pcsPerCarton = 0 -> builder substitutes 24 + warning
    const tpZeroCtn = structuredClone(DEMO_TECHPACK);
    tpZeroCtn.packing.pcsPerCarton = 0;
    const inputZeroCtn = buildCostingInput({
      techPack: tpZeroCtn,
      missingFields: [],
      params: createDefaultCostingParams(tpZeroCtn, SEED_RATE_CARDS, FIXED_NOW),
    });
    expect(inputZeroCtn.packing.pcsPerCarton).toBe(24);
    expect(inputZeroCtn.warnings.some((w) => w.includes('24'))).toBe(true);

    // 8. Order qty 0 -> bulk qty 0, FOB/pc unchanged
    const tpZeroQty = structuredClone(DEMO_TECHPACK);
    tpZeroQty.colorways = [];
    tpZeroQty.orderQuantities.totalQty = 0;
    tpZeroQty.orderQuantities.breakdown = [];
    const gapsZeroQty = detectGaps(tpZeroQty, SEED_CHECKLIST, {});
    const resZeroQty = computeCosting(
      buildCostingInput({
        techPack: tpZeroQty,
        missingFields: gapsZeroQty,
        params: createDefaultCostingParams(tpZeroQty, SEED_RATE_CARDS, FIXED_NOW),
      }),
      () => FIXED_NOW,
    );
    expect(resZeroQty.blocked).toBe(false);
    expect(resZeroQty.cost.fobPerPc).toBeGreaterThan(0);
    expect(resZeroQty.cartons.total).toBe(0);
    expect(resZeroQty.thread.totalCones).toBe(0);

    // 9. Blocker when body_length missing
    const tpNoBl = structuredClone(DEMO_TECHPACK);
    tpNoBl.measurements.points = tpNoBl.measurements.points.filter(
      (p) => p.key !== 'body_length',
    );
    const resBlocked = computeCosting(
      buildCostingInput({
        techPack: tpNoBl,
        missingFields: [],
        params: createDefaultCostingParams(tpNoBl, SEED_RATE_CARDS, FIXED_NOW),
      }),
      () => FIXED_NOW,
    );
    expect(resBlocked.blocked).toBe(true);
    expect(resBlocked.cost.fobPerPc).toBe(0);

    // 10. ceilSafe kills float drift
    expect(ceilSafe(85.0000000001)).toBe(85);

    // 11. Fraction parsing
    expect(parseMeasurement('23 1/2')).toBe(23.5);
    expect(parseMeasurement('23½')).toBe(23.5);
    expect(parseMeasurement('23-1/2')).toBe(23.5);
  });

  it('never leaks FOB, unit prices, or Margin into buyer email or department payloads', () => {
    const gaps = detectGaps(DEMO_TECHPACK, SEED_CHECKLIST, {});
    const params = createDefaultCostingParams(
      DEMO_TECHPACK,
      SEED_RATE_CARDS,
      FIXED_NOW,
    );
    const costing = computeCosting(
      buildCostingInput({ techPack: DEMO_TECHPACK, missingFields: gaps, params }),
      () => FIXED_NOW,
    );
    const [effectiveTp] = applyOverrides(DEMO_TECHPACK, gaps);

    const email = buildBuyerEmail({
      techPack: effectiveTp,
      missingFields: gaps,
      factoryName: 'BUTEX Demo Apparels Ltd.',
    });

    const payloads = buildDepartmentPayloads({
      style: {
        id: 'demo-1',
        styleNo: 'NW-PL-2611',
        buyer: 'Nordwind Apparel GmbH',
        styleName: "Men's Heavyweight Piqué Polo Shirt",
        season: 'SS27',
      },
      techPack: effectiveTp,
      missingFields: gaps,
      costing,
      buyerEmail: email,
      contacts: SEED_CONTACTS,
      factoryName: 'BUTEX Demo Apparels Ltd.',
    });

    const combinedText = [
      email.subject,
      email.bodyText,
      ...payloads.flatMap((p) => [
        p.subject,
        p.bodyText,
        p.whatsappText,
        p.bodyHtml,
        ...p.summary.map((s) => `${s.label} ${s.value}`),
        ...p.tables.flatMap((t) => t.rows.flat().map(String)),
      ]),
    ].join('\n');

    expect(combinedText).not.toContain('3.72');
    expect(combinedText).not.toContain('44.59');
    expect(combinedText).not.toContain('Margin');
    expect(combinedText).not.toContain('$');
  });
});
